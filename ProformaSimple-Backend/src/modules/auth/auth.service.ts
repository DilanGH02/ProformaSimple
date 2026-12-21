import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { randomInt } from 'node:crypto';
import { DataSource } from 'typeorm';
import { AuthUser } from '../../common/auth-request';
import { todayIsoDate } from '../../common/utils/money.util';
import {
  DEFAULT_PDF_TEMPLATE,
  normalizePdfTemplate,
  parseJsonRecord,
} from '../../common/utils/template.util';
import { Environment } from '../../config/environment';
import { NegocioEntity } from '../negocios/entity/negocio.entity';
import { PlantillaEntity } from '../plantillas/entity/plantilla.entity';
import { SuscripcionEntity } from '../suscripciones/entity/suscripcion.entity';
import { BETA_FULL_ACCESS_ENABLED } from '../suscripciones/suscripciones.service';
import {
  ChangePasswordDto,
  DeleteAccountDto,
  ForgotPasswordDto,
  GoogleLoginDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { RecuperacionContrasenaEntity } from './entity/recuperacion-contrasena.entity';
import { UsuarioEntity } from './entity/usuario.entity';

interface JwtPayload {
  sub: number;
  correo: string;
}

export const CURRENT_TERMS_VERSION = '2026-01';
const RESET_CODE_EXPIRY_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly googleClient = new OAuth2Client();

  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.aceptaTerminos === false) {
      throw new BadRequestException(
        'Debes aceptar los Términos de uso y la Política de privacidad para crear tu cuenta.',
      );
    }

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
    const now = new Date();

    const createdUser = await this.db.transaction(async (manager) => {
      const usuario = manager.create(UsuarioEntity, {
        correo,
        contrasenaHash,
        googleId: null,
        onboardingCompleto: 0,
        ultimoAcceso: now,
        terminosAceptadosAt: now,
        terminosVersion: dto.terminosVersion?.trim() || CURRENT_TERMS_VERSION,
        fechaEliminacion: null,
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

    return this.buildSessionResponse(createdUser.id, true);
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

    return this.buildSessionResponse(userId, true);
  }

  async loginWithGoogle(dto: GoogleLoginDto) {
    const googleClientId = this.config.get('googleClientId', { infer: true });
    if (!googleClientId) {
      throw new BadRequestException(
        'El inicio de sesión con Google aún no está configurado en el servidor (falta GOOGLE_CLIENT_ID).',
      );
    }

    let payload:
      | {
          sub?: string;
          email?: string;
          email_verified?: boolean;
          name?: string;
        }
      | undefined;

    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: dto.idToken,
        audience: googleClientId,
      });
      payload = ticket.getPayload();
    } catch (error) {
      this.logger.warn('Token de Google rechazado', error);
      throw new UnauthorizedException(
        'No se pudo verificar tu cuenta de Google. Intenta de nuevo.',
      );
    }

    const googleId = payload?.sub?.trim();
    const correo = payload?.email?.trim().toLowerCase();
    if (!googleId || !correo || payload?.email_verified === false) {
      throw new UnauthorizedException(
        'Tu cuenta de Google debe tener un correo electrónico verificado.',
      );
    }

    const userRepo = this.db.getRepository(UsuarioEntity);
    const now = new Date();

    // 1. Buscar primero por GOOGLE_ID y si no existe, por CORREO (vincula cuentas existentes)
    let usuario = await userRepo.findOne({
      where: { googleId, isActive: 1 },
    });
    if (!usuario) {
      usuario = await userRepo.findOne({
        where: { correo, isActive: 1 },
      });
    }

    if (usuario) {
      const userId = Number(usuario.id);
      await userRepo.update(userId, {
        googleId: usuario.googleId || googleId,
        ultimoAcceso: now,
        modifiedBy: userId,
      });
      return this.buildSessionResponse(userId, true);
    }

    // 2. Nuevo usuario con Google -> creamos usuario + negocio + suscripción y va al onboarding
    const createdUserId = await this.db.transaction(async (manager) => {
      const nuevoUsuario = manager.create(UsuarioEntity, {
        correo,
        contrasenaHash: null,
        googleId,
        onboardingCompleto: 0,
        ultimoAcceso: now,
        terminosAceptadosAt: now,
        terminosVersion: dto.terminosVersion?.trim() || CURRENT_TERMS_VERSION,
        fechaEliminacion: null,
        isActive: 1,
      });
      const savedUser = await manager.save(UsuarioEntity, nuevoUsuario);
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
        nombre: 'Mi Taller',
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

      return userId;
    });

    return this.buildSessionResponse(createdUserId, true);
  }

  /**
   * Renovación deslizante (sliding session de 90 días):
   * Cada vez que el usuario abre la app con una sesión válida, actualizamos
   * ULTIMO_ACCESO y devolvemos un nuevo JWT fresco. Si pasa 90 días sin
   * ingresar, el token vence de forma natural y vuelve a pedir contraseña.
   */
  async getSession(userId: number) {
    await this.db.getRepository(UsuarioEntity).update(userId, {
      ultimoAcceso: new Date(),
      modifiedBy: userId,
    });
    return this.buildSessionResponse(userId, true);
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const userRepo = this.db.getRepository(UsuarioEntity);
    const usuario = await userRepo.findOne({
      where: { id: userId, isActive: 1 },
    });

    if (!usuario || !usuario.correo) {
      throw new UnauthorizedException('Usuario no encontrado.');
    }

    if (usuario.contrasenaHash) {
      if (!dto.contrasenaActual) {
        throw new BadRequestException('Ingresa tu contraseña actual.');
      }
      const matches = await bcrypt.compare(
        dto.contrasenaActual,
        usuario.contrasenaHash,
      );
      if (!matches) {
        throw new BadRequestException('La contraseña actual es incorrecta.');
      }

      const sameAsOld = await bcrypt.compare(
        dto.nuevaContrasena,
        usuario.contrasenaHash,
      );
      if (sameAsOld) {
        throw new BadRequestException(
          'La nueva contraseña debe ser diferente a la actual.',
        );
      }
    }

    const newHash = await bcrypt.hash(dto.nuevaContrasena, 10);
    await userRepo.update(userId, {
      contrasenaHash: newHash,
      modifiedBy: userId,
    });

    const accessToken = await this.jwt.signAsync({
      sub: userId,
      correo: usuario.correo,
    });

    return {
      ok: true,
      accessToken,
      message: 'Tu contraseña se actualizó correctamente.',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const correo = dto.correo.trim().toLowerCase();
    const userRepo = this.db.getRepository(UsuarioEntity);
    const recupRepo = this.db.getRepository(RecuperacionContrasenaEntity);
    const resendApiKey = this.config.get('resendApiKey', { infer: true });

    const usuario = await userRepo.findOne({
      where: { correo, isActive: 1 },
    });

    if (usuario) {
      const userId = Number(usuario.id);
      const code = String(randomInt(100000, 1000000));
      const tokenHash = await bcrypt.hash(code, 10);
      const fechaExpira = new Date(Date.now() + RESET_CODE_EXPIRY_MS);

      await recupRepo.update(
        { usuarioId: userId, usado: 0, isActive: 1 },
        { isActive: 0, modifiedBy: userId },
      );

      const recup = recupRepo.create({
        usuarioId: userId,
        tokenHash,
        fechaExpira,
        usado: 0,
        createdBy: userId,
        modifiedBy: userId,
        isActive: 1,
      });
      await recupRepo.save(recup);

      if (resendApiKey) {
        await this.sendResetCodeEmail(correo, code);
      } else {
        this.logger.warn(
          `RESEND_API_KEY no configurada. Código de recuperación generado para usuario ${userId} (expira en 15 min).`,
        );
      }
    }

    return {
      ok: true,
      emailConfigured: Boolean(resendApiKey),
      message: resendApiKey
        ? 'Si el correo está registrado en Salcot, recibirás un código de 6 dígitos en los próximos minutos.'
        : 'El envío automático de correos aún no está activado en el servidor. Contacta a soporte de Salcot para restablecer tu acceso.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const correo = dto.correo.trim().toLowerCase();
    const userRepo = this.db.getRepository(UsuarioEntity);
    const recupRepo = this.db.getRepository(RecuperacionContrasenaEntity);

    const usuario = await userRepo.findOne({
      where: { correo, isActive: 1 },
    });
    if (!usuario) {
      throw new BadRequestException('El código es inválido o ya expiró.');
    }

    const userId = Number(usuario.id);
    const latest = await recupRepo.findOne({
      where: { usuarioId: userId, usado: 0, isActive: 1 },
      order: { id: 'DESC' },
    });

    if (
      !latest ||
      !latest.tokenHash ||
      !latest.fechaExpira ||
      latest.fechaExpira.getTime() < Date.now()
    ) {
      throw new BadRequestException('El código es inválido o ya expiró.');
    }

    const validCode = await bcrypt.compare(dto.codigo.trim(), latest.tokenHash);
    if (!validCode) {
      throw new BadRequestException('El código de verificación no coincide.');
    }

    const newHash = await bcrypt.hash(dto.nuevaContrasena, 10);

    await this.db.transaction(async (manager) => {
      await manager.update(UsuarioEntity, userId, {
        contrasenaHash: newHash,
        modifiedBy: userId,
      });
      await manager.update(RecuperacionContrasenaEntity, Number(latest.id), {
        usado: 1,
        modifiedBy: userId,
      });
    });

    return {
      ok: true,
      message:
        'Contraseña restablecida correctamente. Ya puedes iniciar sesión.',
    };
  }

  async deleteAccount(userId: number, dto: DeleteAccountDto) {
    const userRepo = this.db.getRepository(UsuarioEntity);
    const usuario = await userRepo.findOne({
      where: { id: userId, isActive: 1 },
    });

    if (!usuario) {
      throw new UnauthorizedException('Usuario no encontrado.');
    }

    if (usuario.contrasenaHash) {
      if (!dto.contrasena) {
        throw new BadRequestException(
          'Ingresa tu contraseña para confirmar la eliminación.',
        );
      }
      const valid = await bcrypt.compare(dto.contrasena, usuario.contrasenaHash);
      if (!valid) {
        throw new BadRequestException(
          'La contraseña ingresada es incorrecta. No se eliminó la cuenta.',
        );
      }
    } else if ((dto.confirmacion || '').trim().toUpperCase() !== 'ELIMINAR') {
      throw new BadRequestException(
        'Escribe ELIMINAR para confirmar el borrado definitivo de tu cuenta.',
      );
    }

    const now = new Date();
    const anonymizedEmail = `eliminado_${userId}_${Date.now()}@salcot.invalid`;

    await this.db.transaction(async (manager) => {
      await manager.query(
        `UPDATE abonos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );
      await manager.query(
        `UPDATE cotizaciones SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );
      await manager.query(
        `UPDATE clientes SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );
      await manager.query(
        `UPDATE negocios SET IS_ACTIVE = 0, LOGO_URL = NULL, MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );
      await manager.query(
        `UPDATE suscripciones SET IS_ACTIVE = 0, ESTADO = 'CANCELADA', MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );
      await manager.query(
        `UPDATE recuperaciones_contrasena SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );

      await manager.update(UsuarioEntity, userId, {
        correo: anonymizedEmail,
        contrasenaHash: null,
        googleId: null,
        fechaEliminacion: now,
        isActive: 0,
        modifiedBy: userId,
      });
    });

    return {
      ok: true,
      message: 'Tu cuenta y todos los datos asociados han sido eliminados.',
    };
  }

  async verifyToken(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const userId = Number(payload.sub);
      const tokenEmail = (payload.correo || '').trim().toLowerCase();
      const userRepo = this.db.getRepository(UsuarioEntity);

      let usuario = Number.isFinite(userId)
        ? await userRepo.findOne({
            where: { id: userId, isActive: 1 },
          })
        : null;

      // Seguridad + resiliencia ante compactación de IDs en TiDB:
      // Si el ID del token ya no existe o ahora pertenece a otro correo tras renumerar,
      // resolvemos al usuario por su correo firmado dentro del JWT.
      if (
        usuario &&
        tokenEmail &&
        (usuario.correo || '').trim().toLowerCase() !== tokenEmail
      ) {
        usuario = null;
      }

      if (!usuario && tokenEmail) {
        usuario = await userRepo.findOne({
          where: { correo: tokenEmail, isActive: 1 },
        });
      }

      if (!usuario || !usuario.correo) {
        throw new UnauthorizedException('Sesión inválida o expirada.');
      }
      return { id: Number(usuario.id), correo: usuario.correo };
    } catch {
      throw new UnauthorizedException('Sesión inválida o expirada.');
    }
  }

  private async sendResetCodeEmail(to: string, code: string) {
    const apiKey = this.config.get('resendApiKey', { infer: true });
    const from = this.config.get('mailFrom', { infer: true });
    if (!apiKey) return;

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: 'Código de recuperación de contraseña — Salcot',
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #111827;">
              <h2 style="margin: 0 0 12px; font-size: 20px;">Restablecer tu contraseña</h2>
              <p style="margin: 0 0 16px; color: #4b5563; font-size: 14px; line-height: 1.5;">
                Recibimos una solicitud para cambiar la contraseña de tu cuenta de <strong>Salcot</strong>. Ingresa el siguiente código en la app:
              </p>
              <div style="background: #f3f4f6; border-radius: 12px; padding: 18px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #7c3aed;">
                ${code}
              </div>
              <p style="margin: 16px 0 0; color: #6b7280; font-size: 12px; line-height: 1.5;">
                Este código vence en 15 minutos. Si no solicitaste este cambio, puedes ignorar este correo.
              </p>
            </div>
          `,
        }),
      });
      if (!response.ok) {
        this.logger.error(
          `Error enviando correo de recuperación vía Resend (HTTP ${response.status}).`,
        );
      }
    } catch (error) {
      this.logger.error('Fallo al contactar API de Resend', error);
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
        terminosVersion: usuario.terminosVersion ?? null,
        tieneContrasena: Boolean(usuario.contrasenaHash),
        tieneGoogle: Boolean(usuario.googleId),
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
