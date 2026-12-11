import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { AuthUser } from '../../common/auth-request';
import { todayIsoDate } from '../../common/utils/money.util';
import {
  DEFAULT_PDF_TEMPLATE,
  normalizePdfTemplate,
  parseJsonRecord,
} from '../../common/utils/template.util';
import { NegocioEntity } from '../negocios/entity/negocio.entity';
import { PlantillaEntity } from '../plantillas/entity/plantilla.entity';
import { SuscripcionEntity } from '../suscripciones/entity/suscripcion.entity';
import { BETA_FULL_ACCESS_ENABLED } from '../suscripciones/suscripciones.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { UsuarioEntity } from './entity/usuario.entity';

interface JwtPayload {
  sub: number;
  correo: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const correo = dto.correo.trim().toLowerCase();
    const userRepo = this.db.getRepository(UsuarioEntity);

    const existing = await userRepo.findOne({
      where: { correo, isActive: 1 },
    });
    if (existing) {
      throw new ConflictException(
        'Ya existe una cuenta registrada con este correo electrónico.',
      );
    }

    const contrasenaHash = await bcrypt.hash(dto.contrasena, 10);

    const createdUser = await this.db.transaction(async (manager) => {
      const usuario = manager.create(UsuarioEntity, {
        correo,
        contrasenaHash,
        googleId: null,
        onboardingCompleto: 0,
        ultimoAcceso: new Date(),
        isActive: 1,
      });
      const savedUser = await manager.save(UsuarioEntity, usuario);
      const userId = Number(savedUser.id);

      await manager.update(UsuarioEntity, userId, {
        createdBy: userId,
        modifiedBy: userId,
      });

      const plantillaDefecto = await manager.findOne(PlantillaEntity, {
        where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
        order: { id: 'ASC' },
      });

      const negocio = manager.create(NegocioEntity, {
        usuarioId: userId,
        plantillaId: plantillaDefecto ? Number(plantillaDefecto.id) : null,
        nombre: dto.nombreNegocio?.trim() || 'Mi Taller',
        telefonoWhatsapp: null,
        pais: 'CR',
        moneda: 'CRC',
        simboloMoneda: '₡',
        terminoDocumento: 'PROFORMA',
        impuestoNombre: 'IVA',
        impuestoPorcentaje: 13,
        aplicaImpuestoDefecto: 0,
        datosPago: null,
        logoUrl: null,
        garantiaDefecto:
          'Garantía de 90 días en mano de obra. Documento válido según vigencia indicada.',
        validezDiasDefecto: 15,
        siguienteConsecutivo: 1,
        createdBy: userId,
        modifiedBy: userId,
        isActive: 1,
      });
      await manager.save(NegocioEntity, negocio);

      const suscripcion = manager.create(SuscripcionEntity, {
        usuarioId: userId,
        plan: BETA_FULL_ACCESS_ENABLED ? 'PRO' : 'GRATIS',
        limiteDocumentosMes: BETA_FULL_ACCESS_ENABLED ? null : 5,
        fechaInicio: todayIsoDate(),
        fechaFin: null,
        estado: 'ACTIVA',
        referenciaPago: BETA_FULL_ACCESS_ENABLED ? 'BETA-ACCESO-TOTAL' : null,
        createdBy: userId,
        modifiedBy: userId,
        isActive: 1,
      });
      await manager.save(SuscripcionEntity, suscripcion);

      return { ...savedUser, id: userId };
    });

    return this.buildSessionResponse(createdUser.id);
  }

  async login(dto: LoginDto) {
    const correo = dto.correo.trim().toLowerCase();
    const userRepo = this.db.getRepository(UsuarioEntity);
    const usuario = await userRepo.findOne({
      where: { correo, isActive: 1 },
    });

    if (!usuario || !usuario.contrasenaHash) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    const valid = await bcrypt.compare(dto.contrasena, usuario.contrasenaHash);
    if (!valid) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    const userId = Number(usuario.id);
    await userRepo.update(userId, {
      ultimoAcceso: new Date(),
      modifiedBy: userId,
    });

    return this.buildSessionResponse(userId);
  }

  async getSession(userId: number) {
    return this.buildSessionResponse(userId, false);
  }

  async verifyToken(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const userId = Number(payload.sub);
      const usuario = await this.db.getRepository(UsuarioEntity).findOne({
        where: { id: userId, isActive: 1 },
      });
      if (!usuario || !usuario.correo) {
        throw new UnauthorizedException('Sesión inválida o expirada.');
      }
      return { id: Number(usuario.id), correo: usuario.correo };
    } catch {
      throw new UnauthorizedException('Sesión inválida o expirada.');
    }
  }

  private async buildSessionResponse(userId: number, includeToken = true) {
    const usuario = await this.db.getRepository(UsuarioEntity).findOne({
      where: { id: userId, isActive: 1 },
    });
    if (!usuario || !usuario.correo) {
      throw new UnauthorizedException('Usuario no encontrado.');
    }

    const negocio = await this.db.getRepository(NegocioEntity).findOne({
      where: { usuarioId: userId, isActive: 1 },
    });

    const plantillaNegocio = negocio?.plantillaId
      ? await this.db.getRepository(PlantillaEntity).findOne({
          where: { id: Number(negocio.plantillaId), isActive: 1 },
        })
      : await this.db.getRepository(PlantillaEntity).findOne({
          where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
          order: { id: 'ASC' },
        });

    const suscripcion = await this.db.getRepository(SuscripcionEntity).findOne({
      where: { usuarioId: userId, estado: 'ACTIVA', isActive: 1 },
      order: { id: 'DESC' },
    });

    const [usoRow] = await this.db.query<Array<{ total: string | number }>>(
      `SELECT COUNT(*) AS total
       FROM cotizaciones
       WHERE USUARIO_ID = ?
         AND IS_ACTIVE = 1
         AND DATE_CREATED >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`,
      [userId],
    );
    const documentosUsadosMes = Number(usoRow?.total ?? 0);

    const response: Record<string, unknown> = {
      usuario: {
        id: Number(usuario.id),
        correo: usuario.correo,
        onboardingCompleto: Boolean(usuario.onboardingCompleto),
        ultimoAcceso: usuario.ultimoAcceso,
      },
      negocio: negocio
        ? {
            id: Number(negocio.id),
            plantillaId: plantillaNegocio
              ? Number(plantillaNegocio.id)
              : negocio.plantillaId
                ? Number(negocio.plantillaId)
                : null,
            plantillaPdf: normalizePdfTemplate(plantillaNegocio?.codigo),
            nombre: negocio.nombre ?? '',
            razonSocial: negocio.razonSocial ?? '',
            cedulaJuridica: negocio.cedulaJuridica ?? '',
            telefonoWhatsapp: negocio.telefonoWhatsapp ?? '',
            correo: negocio.correo ?? '',
            direccion: negocio.direccion ?? '',
            pais: negocio.pais ?? 'CR',
            moneda: negocio.moneda ?? 'CRC',
            simboloMoneda: negocio.simboloMoneda ?? '₡',
            terminoDocumento: negocio.terminoDocumento ?? 'PROFORMA',
            impuestoNombre: negocio.impuestoNombre ?? 'IVA',
            impuestoPorcentaje: Number(negocio.impuestoPorcentaje ?? 13),
            aplicaImpuestoDefecto: Boolean(negocio.aplicaImpuestoDefecto),
            datosPago: negocio.datosPago ?? '',
            logoUrl: negocio.logoUrl ?? '',
            garantiaDefecto: negocio.garantiaDefecto ?? '',
            vendedorDefecto: negocio.vendedorDefecto ?? '',
            notaLegalDefecto: negocio.notaLegalDefecto ?? '',
            colorPrimario: negocio.colorPrimario ?? '',
            plantillaConfig: parseJsonRecord(negocio.plantillaConfig),
            validezDiasDefecto: Number(negocio.validezDiasDefecto ?? 15),
            siguienteConsecutivo: Number(negocio.siguienteConsecutivo ?? 1),
          }
        : null,
      suscripcion: {
        id: suscripcion ? Number(suscripcion.id) : null,
        plan:
          BETA_FULL_ACCESS_ENABLED || suscripcion?.plan === 'PRO'
            ? 'PRO'
            : suscripcion?.plan ?? 'GRATIS',
        limiteDocumentosMes:
          BETA_FULL_ACCESS_ENABLED || suscripcion?.plan === 'PRO'
            ? null
            : Number(suscripcion?.limiteDocumentosMes ?? 5),
        estado: suscripcion?.estado ?? 'ACTIVA',
        fechaInicio: suscripcion?.fechaInicio ?? todayIsoDate(),
        fechaFin: suscripcion?.fechaFin ?? null,
        documentosUsadosMes,
      },
    };

    if (includeToken) {
      response.accessToken = await this.jwt.signAsync({
        sub: Number(usuario.id),
        correo: usuario.correo,
      });
    }

    return response;
  }
}
