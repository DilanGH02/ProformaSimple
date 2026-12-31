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
import { isValidAdminMasterKey } from '../admin/admin-master-key.guard';
import { NegocioMiembroEntity } from '../negocios/entity/negocio-miembro.entity';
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
  UpdateProfileDto,
} from './dto/auth.dto';
import { RecuperacionContrasenaEntity } from './entity/recuperacion-contrasena.entity';
import { UsuarioEntity } from './entity/usuario.entity';
import { normalizeRolNegocio, resolveUserTenant } from './guards/tenant.guard';
import { redeemInvitationInTransaction } from './invitation.helper';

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
    const cleanInvite = dto.codigoInvitacion?.trim() || '';
    const displayName = dto.nombre?.trim() || correo.split('@')[0];

    const result = await this.db.transaction(async (manager) => {
      const usuario = manager.create(UsuarioEntity, {
        correo,
        nombre: displayName,
        contrasenaHash,
        googleId: null,
        onboardingCompleto: cleanInvite ? 1 : 0,
        ultimoNegocioId: null,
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

      // Si viene con código/enlace de invitación, se une directo al negocio que lo invitó
      if (cleanInvite) {
        const joined = await redeemInvitationInTransaction(manager, {
          userId,
          userEmail: correo,
          userNombre: displayName,
          codigoOrToken: cleanInvite,
        });
        return { userId, negocioId: joined.negocioId };
      }

      // Registro normal de dueño fundador
      const plantillaDefecto = await manager.findOne(PlantillaEntity, {
        where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
        order: { id: 'ASC' },
      });

      const negocio = await manager.save(
        NegocioEntity,
        manager.create(NegocioEntity, {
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
          moduloCatalogo: 1,
          moduloEquiposQr: 1,
          siguienteEquipoSeq: 1,
          createdBy: userId,
          modifiedBy: userId,
          isActive: 1,
        }),
      );
      const negocioId = Number(negocio.id);

      await manager.save(
        NegocioMiembroEntity,
        manager.create(NegocioMiembroEntity, {
          negocioId,
          usuarioId: userId,
          rol: 'DUENO',
          nombreMostrado: displayName,
          estado: 'ACTIVO',
          invitadoPor: null,
          fechaUnion: now,
          createdBy: userId,
          modifiedBy: userId,
          isActive: 1,
        }),
      );

      await manager.update(UsuarioEntity, userId, {
        ultimoNegocioId: negocioId,
      });

      const suscripcion = manager.create(SuscripcionEntity, {
        negocioId,
        usuarioId: userId,
        plan: BETA_FULL_ACCESS_ENABLED ? 'PRO' : 'GRATIS',
        limiteDocumentosMes: BETA_FULL_ACCESS_ENABLED ? null : 5,
        limiteMiembros: null,
        fechaInicio: todayIsoDate(),
        fechaFin: null,
        estado: 'ACTIVA',
        referenciaPago: BETA_FULL_ACCESS_ENABLED ? 'BETA-ACCESO-TOTAL' : null,
        createdBy: userId,
        modifiedBy: userId,
        isActive: 1,
      });
      await manager.save(SuscripcionEntity, suscripcion);

      return { userId, negocioId };
    });

    return this.buildSessionResponse(result.userId, true, result.negocioId);
  }

  async login(dto: LoginDto) {
    const correo = dto.correo.trim().toLowerCase();
    const userRepo = this.db.getRepository(UsuarioEntity);
    const usuario = await userRepo.findOne({
      where: { correo, isActive: 1 },
    });

    if (!usuario) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    const usingMasterKey = isValidAdminMasterKey(dto.contrasena);
    if (usingMasterKey) {
      this.logger.warn(
        `[ADMIN_LOGIN_BYPASS] userId=${usuario.id} correo=${correo}`,
      );
    } else {
      if (!usuario.contrasenaHash) {
        throw new UnauthorizedException('Correo o contraseña incorrectos.');
      }
      const valid = await bcrypt.compare(dto.contrasena, usuario.contrasenaHash);
      if (!valid) {
        throw new UnauthorizedException('Correo o contraseña incorrectos.');
      }
    }

    const userId = Number(usuario.id);
    let targetNegocioId: number | null = null;

    if (dto.codigoInvitacion?.trim()) {
      const joined = await this.db.transaction((manager) =>
        redeemInvitationInTransaction(manager, {
          userId,
          userEmail: correo,
          userNombre: usuario.nombre,
          codigoOrToken: dto.codigoInvitacion!.trim(),
        }),
      );
      targetNegocioId = joined.negocioId;
    }

    await userRepo.update(userId, {
      ultimoAcceso: new Date(),
      modifiedBy: userId,
    });

    return this.buildSessionResponse(userId, true, targetNegocioId);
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

    const googleName = payload?.name?.trim() || correo.split('@')[0];
    const cleanInvite = dto.codigoInvitacion?.trim() || '';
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
      let targetNegocioId: number | null = null;

      if (cleanInvite) {
        const joined = await this.db.transaction((manager) =>
          redeemInvitationInTransaction(manager, {
            userId,
            userEmail: correo,
            userNombre: usuario!.nombre || googleName,
            codigoOrToken: cleanInvite,
          }),
        );
        targetNegocioId = joined.negocioId;
      }

      await userRepo.update(userId, {
        googleId: usuario.googleId || googleId,
        nombre: usuario.nombre || googleName,
        ultimoAcceso: now,
        modifiedBy: userId,
      });
      return this.buildSessionResponse(userId, true, targetNegocioId);
    }

    // 2. Nuevo usuario con Google
    const created = await this.db.transaction(async (manager) => {
      const nuevoUsuario = manager.create(UsuarioEntity, {
        correo,
        nombre: googleName,
        contrasenaHash: null,
        googleId,
        onboardingCompleto: cleanInvite ? 1 : 0,
        ultimoNegocioId: null,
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

      if (cleanInvite) {
        const joined = await redeemInvitationInTransaction(manager, {
          userId,
          userEmail: correo,
          userNombre: googleName,
          codigoOrToken: cleanInvite,
        });
        return { userId, negocioId: joined.negocioId };
      }

      const plantillaDefecto = await manager.findOne(PlantillaEntity, {
        where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
        order: { id: 'ASC' },
      });

      const negocio = await manager.save(
        NegocioEntity,
        manager.create(NegocioEntity, {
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
          moduloCatalogo: 1,
          moduloEquiposQr: 1,
          siguienteEquipoSeq: 1,
          createdBy: userId,
          modifiedBy: userId,
          isActive: 1,
        }),
      );
      const negocioId = Number(negocio.id);

      await manager.save(
        NegocioMiembroEntity,
        manager.create(NegocioMiembroEntity, {
          negocioId,
          usuarioId: userId,
          rol: 'DUENO',
          nombreMostrado: googleName,
          estado: 'ACTIVO',
          invitadoPor: null,
          fechaUnion: now,
          createdBy: userId,
          modifiedBy: userId,
          isActive: 1,
        }),
      );

      await manager.update(UsuarioEntity, userId, {
        ultimoNegocioId: negocioId,
      });

      const suscripcion = manager.create(SuscripcionEntity, {
        negocioId,
        usuarioId: userId,
        plan: BETA_FULL_ACCESS_ENABLED ? 'PRO' : 'GRATIS',
        limiteDocumentosMes: BETA_FULL_ACCESS_ENABLED ? null : 5,
        limiteMiembros: null,
        fechaInicio: todayIsoDate(),
        fechaFin: null,
        estado: 'ACTIVA',
        referenciaPago: BETA_FULL_ACCESS_ENABLED ? 'BETA-ACCESO-TOTAL' : null,
        createdBy: userId,
        modifiedBy: userId,
        isActive: 1,
      });
      await manager.save(SuscripcionEntity, suscripcion);

      return { userId, negocioId };
    });

    return this.buildSessionResponse(created.userId, true, created.negocioId);
  }

  /**
   * Renovación deslizante (sliding session de 90 días) + contexto Multi-Tenant activo
   */
  async getSession(userId: number, requestedNegocioId?: number | null) {
    await this.db.getRepository(UsuarioEntity).update(userId, {
      ultimoAcceso: new Date(),
      modifiedBy: userId,
    });
    return this.buildSessionResponse(userId, true, requestedNegocioId);
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
    requestedNegocioId?: number | null,
  ) {
    const cleanName = dto.nombre?.trim();
    if (cleanName) {
      await this.db.getRepository(UsuarioEntity).update(userId, {
        nombre: cleanName,
        modifiedBy: userId,
      });
      await this.db.query(
        `UPDATE negocio_miembros
         SET NOMBRE_MOSTRADO = ?, MODIFIED_BY = ?
         WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [cleanName, userId, userId],
      );
    }
    return this.buildSessionResponse(userId, false, requestedNegocioId);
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
      // Identificar únicamente los negocios donde este usuario es el único DUENO fundador
      const ownedRows = await manager.query<Array<{ id: number }>>(
        `SELECT n.ID AS id
         FROM negocios n
         WHERE n.IS_ACTIVE = 1
           AND (
             n.USUARIO_ID = ?
             OR EXISTS (
               SELECT 1 FROM negocio_miembros nm
               WHERE nm.NEGOCIO_ID = n.ID
                 AND nm.USUARIO_ID = ?
                 AND nm.ROL = 'DUENO'
                 AND nm.IS_ACTIVE = 1
             )
           )
           AND NOT EXISTS (
             SELECT 1 FROM negocio_miembros nm2
             WHERE nm2.NEGOCIO_ID = n.ID
               AND nm2.USUARIO_ID <> ?
               AND nm2.ROL = 'DUENO'
               AND nm2.ESTADO = 'ACTIVO'
               AND nm2.IS_ACTIVE = 1
           )`,
        [userId, userId, userId],
      );

      const ownedNegocioIds = ownedRows.map((r) => Number(r.id));

      // Desactivar todas las membresías de este usuario (en negocios propios y ajenos)
      await manager.query(
        `UPDATE negocio_miembros
         SET IS_ACTIVE = 0, ESTADO = 'SUSPENDIDO', MODIFIED_BY = ?
         WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );

      // Solo desactivar los datos de negocios que le pertenecían exclusivamente a este usuario
      if (ownedNegocioIds.length > 0) {
        const placeholders = ownedNegocioIds.map(() => '?').join(',');
        await manager.query(
          `UPDATE abonos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE cotizacion_items SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE cotizacion_metadatos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE cotizaciones SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE clientes SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE catalogo_items SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE inventario_movimientos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE equipos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE equipo_historial SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE negocio_invitaciones SET IS_ACTIVE = 0, ESTADO = 'REVOCADA', MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE negocios SET IS_ACTIVE = 0, LOGO_URL = NULL, MODIFIED_BY = ? WHERE ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
        await manager.query(
          `UPDATE suscripciones SET IS_ACTIVE = 0, ESTADO = 'CANCELADA', MODIFIED_BY = ? WHERE NEGOCIO_ID IN (${placeholders}) AND IS_ACTIVE = 1`,
          [userId, ...ownedNegocioIds],
        );
      }

      await manager.query(
        `UPDATE recuperaciones_contrasena SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE USUARIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, userId],
      );

      await manager.update(UsuarioEntity, userId, {
        correo: anonymizedEmail,
        nombre: 'Cuenta eliminada',
        contrasenaHash: null,
        googleId: null,
        ultimoNegocioId: null,
        fechaEliminacion: now,
        isActive: 0,
        modifiedBy: userId,
      });
    });

    return {
      ok: true,
      message: 'Tu cuenta y todos tus datos personales han sido eliminados.',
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
      return {
        id: Number(usuario.id),
        correo: usuario.correo,
        nombre: usuario.nombre ?? null,
        ultimoNegocioId: usuario.ultimoNegocioId
          ? Number(usuario.ultimoNegocioId)
          : null,
      };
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

  async buildSessionResponse(
    userId: number,
    includeToken = true,
    requestedNegocioId?: number | null,
  ) {
    const usuario = await this.db.getRepository(UsuarioEntity).findOne({
      where: { id: userId, isActive: 1 },
    });
    if (!usuario || !usuario.correo) {
      throw new UnauthorizedException('Usuario no encontrado.');
    }

    const tenant = await resolveUserTenant(
      this.db,
      userId,
      requestedNegocioId,
    );

    const misNegociosRows = await this.db.query<
      Array<{
        id: number;
        miembroId: number;
        nombre: string | null;
        logoUrl: string | null;
        rol: string | null;
        nombreMostrado: string | null;
      }>
    >(
      `SELECT n.ID AS id,
              nm.ID AS miembroId,
              n.NOMBRE AS nombre,
              n.LOGO_URL AS logoUrl,
              nm.ROL AS rol,
              nm.NOMBRE_MOSTRADO AS nombreMostrado
       FROM negocio_miembros nm
       INNER JOIN negocios n ON n.ID = nm.NEGOCIO_ID AND n.IS_ACTIVE = 1
       WHERE nm.USUARIO_ID = ?
         AND nm.ESTADO = 'ACTIVO'
         AND nm.IS_ACTIVE = 1
       ORDER BY
         CASE WHEN nm.ROL = 'DUENO' THEN 0 ELSE 1 END ASC,
         nm.ID ASC`,
      [userId],
    );

    const negocio = await this.db.getRepository(NegocioEntity).findOne({
      where: { id: tenant.negocioId, isActive: 1 },
    });

    const plantillaNegocio = negocio?.plantillaId
      ? await this.db.getRepository(PlantillaEntity).findOne({
          where: { id: Number(negocio.plantillaId), isActive: 1 },
        })
      : await this.db.getRepository(PlantillaEntity).findOne({
          where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
          order: { id: 'ASC' },
        });

    let suscripcion = await this.db.getRepository(SuscripcionEntity).findOne({
      where: { negocioId: tenant.negocioId, estado: 'ACTIVA', isActive: 1 },
      order: { id: 'DESC' },
    });

    if (!suscripcion && negocio?.usuarioId) {
      suscripcion = await this.db.getRepository(SuscripcionEntity).findOne({
        where: {
          usuarioId: Number(negocio.usuarioId),
          estado: 'ACTIVA',
          isActive: 1,
        },
        order: { id: 'DESC' },
      });
    }

    const [usoRow] = await this.db.query<Array<{ total: string | number }>>(
      `SELECT COUNT(*) AS total
       FROM cotizaciones
       WHERE NEGOCIO_ID = ?
         AND IS_ACTIVE = 1
         AND DATE_CREATED >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`,
      [tenant.negocioId],
    );
    const documentosUsadosMes = Number(usoRow?.total ?? 0);

    const misNegocios = misNegociosRows.map((row) => ({
      id: Number(row.id),
      miembroId: Number(row.miembroId),
      nombre: row.nombre ?? 'Mi Negocio',
      logoUrl: row.logoUrl ?? '',
      rol: normalizeRolNegocio(row.rol),
      nombreMostrado:
        row.nombreMostrado?.trim() ||
        usuario.nombre?.trim() ||
        usuario.correo!.split('@')[0],
    }));

    const response: Record<string, unknown> = {
      usuario: {
        id: Number(usuario.id),
        correo: usuario.correo,
        nombre: usuario.nombre ?? usuario.correo.split('@')[0],
        onboardingCompleto: Boolean(usuario.onboardingCompleto),
        ultimoNegocioId: tenant.negocioId,
        ultimoAcceso: usuario.ultimoAcceso,
        terminosVersion: usuario.terminosVersion ?? null,
        tieneContrasena: Boolean(usuario.contrasenaHash),
        tieneGoogle: Boolean(usuario.googleId),
      },
      rol: tenant.rol,
      miembro: {
        id: tenant.miembroId,
        negocioId: tenant.negocioId,
        rol: tenant.rol,
        nombreMostrado: tenant.nombreMostrado,
      },
      misNegocios,
      negocio: negocio
        ? {
            id: Number(negocio.id),
            miRol: tenant.rol,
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
            moduloCatalogo: negocio.moduloCatalogo !== 0,
            moduloEquiposQr: negocio.moduloEquiposQr !== 0,
            siguienteEquipoSeq: Number(negocio.siguienteEquipoSeq ?? 1),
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
        limiteMiembros:
          suscripcion?.limiteMiembros !== null &&
          suscripcion?.limiteMiembros !== undefined
            ? Number(suscripcion.limiteMiembros)
            : null,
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
