import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes, randomInt } from 'node:crypto';
import { DataSource } from 'typeorm';
import { RolNegocio } from '../../common/auth-request';
import { todayIsoDate } from '../../common/utils/money.util';
import {
  DEFAULT_PDF_TEMPLATE,
  normalizePdfTemplate,
  parseJsonRecord,
  serializeJsonRecord,
} from '../../common/utils/template.util';
import { AuthService } from '../auth/auth.service';
import { UsuarioEntity } from '../auth/entity/usuario.entity';
import { normalizeRolNegocio, resolveUserTenant } from '../auth/guards/tenant.guard';
import {
  findValidInvitation,
  hashInvitationToken,
  redeemInvitationInTransaction,
} from '../auth/invitation.helper';
import { PlantillasService } from '../plantillas/plantillas.service';
import {
  StorageService,
  UploadedImageFile,
} from '../storage/storage.service';
import { SuscripcionEntity } from '../suscripciones/entity/suscripcion.entity';
import { BETA_FULL_ACCESS_ENABLED } from '../suscripciones/suscripciones.service';
import {
  CreateInvitacionDto,
  CrearNegocioPropioDto,
  EliminarNegocioDto,
  UpdateMiembroDto,
  UpdateNegocioDto,
} from './dto/negocio.dto';
import { NegocioInvitacionEntity } from './entity/negocio-invitacion.entity';
import { NegocioMiembroEntity } from './entity/negocio-miembro.entity';
import { NegocioEntity } from './entity/negocio.entity';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateShortInviteCode(): string {
  let chars = '';
  for (let i = 0; i < 6; i++) {
    chars += INVITE_ALPHABET[randomInt(0, INVITE_ALPHABET.length)];
  }
  return `${chars.slice(0, 3)}-${chars.slice(3)}`;
}

@Injectable()
export class NegociosService {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly plantillas: PlantillasService,
    private readonly storage: StorageService,
    private readonly auth: AuthService,
  ) {}

  private async getNegocioOrFail(negocioId: number): Promise<NegocioEntity> {
    const negocio = await this.db.getRepository(NegocioEntity).findOne({
      where: { id: negocioId, isActive: 1 },
    });
    if (!negocio) {
      throw new NotFoundException('Negocio no encontrado.');
    }
    return negocio;
  }

  async obtenerPorNegocio(negocioId: number, miRol: RolNegocio = 'DUENO') {
    const negocio = await this.getNegocioOrFail(negocioId);
    return this.serializeWithPlantilla(negocio, miRol);
  }

  async subirLogo(
    negocioId: number,
    actorUserId: number,
    miRol: RolNegocio,
    file?: UploadedImageFile,
  ) {
    const negocio = await this.getNegocioOrFail(negocioId);
    const previousLogoUrl = negocio.logoUrl;
    const previousKey = this.storage.extractKey(previousLogoUrl);

    const { url, key } = await this.storage.uploadBusinessLogo(
      { id: Number(negocio.id), nombre: negocio.nombre },
      file,
      1,
    );
    negocio.logoUrl = url;
    negocio.modifiedBy = actorUserId;

    const saved = await this.db.getRepository(NegocioEntity).save(negocio);
    if (previousLogoUrl && previousKey && previousKey !== key) {
      await this.storage.deleteByPublicUrl(previousLogoUrl);
    }

    return this.serializeWithPlantilla(saved, miRol);
  }

  async eliminarLogo(
    negocioId: number,
    actorUserId: number,
    miRol: RolNegocio,
  ) {
    const negocio = await this.getNegocioOrFail(negocioId);
    const previousLogoUrl = negocio.logoUrl;

    negocio.logoUrl = null;
    negocio.modifiedBy = actorUserId;
    const saved = await this.db.getRepository(NegocioEntity).save(negocio);

    if (previousLogoUrl) {
      await this.storage.deleteByPublicUrl(previousLogoUrl);
    }

    return this.serializeWithPlantilla(saved, miRol);
  }

  async obtenerLogoInline(negocioId: number) {
    const negocio = await this.getNegocioOrFail(negocioId);
    const dataUrl = await this.storage.getManagedImageAsDataUrl(negocio.logoUrl);
    return { dataUrl: dataUrl || null };
  }

  async actualizar(
    negocioId: number,
    actorUserId: number,
    miRol: RolNegocio,
    dto: UpdateNegocioDto,
    marcarOnboardingCompleto = false,
  ) {
    if (marcarOnboardingCompleto && !dto.nombre?.trim()) {
      throw new BadRequestException(
        'Ingresa el nombre de tu negocio o nombre profesional.',
      );
    }

    const repo = this.db.getRepository(NegocioEntity);
    const negocio = await this.getNegocioOrFail(negocioId);
    const previousLogoUrl = negocio.logoUrl;

    if (dto.plantillaId !== undefined || dto.plantillaPdf !== undefined) {
      const resolved = await this.plantillas.resolverParaNegocio(
        negocioId,
        actorUserId,
        { plantillaId: dto.plantillaId, codigo: dto.plantillaPdf },
        true,
      );
      negocio.plantillaId = resolved.id;
    }

    if (dto.nombre !== undefined) negocio.nombre = dto.nombre.trim();
    if (dto.razonSocial !== undefined)
      negocio.razonSocial = dto.razonSocial.trim() || null;
    if (dto.cedulaJuridica !== undefined)
      negocio.cedulaJuridica = dto.cedulaJuridica.trim() || null;
    if (dto.telefonoWhatsapp !== undefined)
      negocio.telefonoWhatsapp = dto.telefonoWhatsapp.trim() || null;
    if (dto.correo !== undefined) negocio.correo = dto.correo?.trim() || null;
    if (dto.direccion !== undefined)
      negocio.direccion = dto.direccion?.trim() || null;
    if (dto.pais !== undefined) negocio.pais = dto.pais.trim().toUpperCase();
    if (dto.moneda !== undefined)
      negocio.moneda = dto.moneda.trim().toUpperCase();
    if (dto.simboloMoneda !== undefined)
      negocio.simboloMoneda = dto.simboloMoneda.trim() || '₡';
    if (dto.terminoDocumento !== undefined)
      negocio.terminoDocumento = dto.terminoDocumento;
    if (dto.impuestoNombre !== undefined)
      negocio.impuestoNombre = dto.impuestoNombre.trim() || null;
    if (dto.impuestoPorcentaje !== undefined)
      negocio.impuestoPorcentaje = Number(dto.impuestoPorcentaje);
    if (dto.aplicaImpuestoDefecto !== undefined)
      negocio.aplicaImpuestoDefecto = dto.aplicaImpuestoDefecto ? 1 : 0;
    if (dto.datosPago !== undefined)
      negocio.datosPago = dto.datosPago.trim() || null;
    if (dto.logoUrl !== undefined)
      negocio.logoUrl = dto.logoUrl.trim() || null;
    if (dto.garantiaDefecto !== undefined)
      negocio.garantiaDefecto = dto.garantiaDefecto.trim() || null;
    if (dto.vendedorDefecto !== undefined)
      negocio.vendedorDefecto = dto.vendedorDefecto.trim() || null;
    if (dto.notaLegalDefecto !== undefined)
      negocio.notaLegalDefecto = dto.notaLegalDefecto.trim() || null;
    if (dto.colorPrimario !== undefined)
      negocio.colorPrimario = dto.colorPrimario?.trim() || null;
    if (dto.plantillaConfig !== undefined)
      negocio.plantillaConfig = serializeJsonRecord(dto.plantillaConfig);
    if (dto.validezDiasDefecto !== undefined)
      negocio.validezDiasDefecto = Number(dto.validezDiasDefecto);
    if (dto.moduloCatalogo !== undefined)
      negocio.moduloCatalogo = dto.moduloCatalogo ? 1 : 0;
    if (dto.moduloEquiposQr !== undefined)
      negocio.moduloEquiposQr = dto.moduloEquiposQr ? 1 : 0;

    negocio.modifiedBy = actorUserId;
    const saved = await repo.save(negocio);

    if (
      dto.logoUrl !== undefined &&
      previousLogoUrl &&
      previousLogoUrl !== saved.logoUrl
    ) {
      await this.storage.deleteByPublicUrl(previousLogoUrl);
    }

    if (marcarOnboardingCompleto) {
      await this.db.getRepository(UsuarioEntity).update(actorUserId, {
        onboardingCompleto: 1,
        ultimoNegocioId: negocioId,
        modifiedBy: actorUserId,
      });
    }

    return this.serializeWithPlantilla(saved, miRol);
  }

  // ===========================================================================
  // CAMBIO Y CREACIÓN DE NEGOCIOS (MULTI-NEGOCIO POR USUARIO)
  // ===========================================================================

  async cambiarNegocioActivo(userId: number, targetNegocioId: number) {
    await resolveUserTenant(this.db, userId, targetNegocioId);
    await this.db.getRepository(UsuarioEntity).update(userId, {
      ultimoNegocioId: targetNegocioId,
      modifiedBy: userId,
    });
    return this.auth.buildSessionResponse(userId, false, targetNegocioId);
  }

  async crearNegocioPropio(userId: number, dto: CrearNegocioPropioDto) {
    const usuario = await this.db.getRepository(UsuarioEntity).findOne({
      where: { id: userId, isActive: 1 },
    });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const displayName =
      usuario.nombre?.trim() || (usuario.correo || 'Usuario').split('@')[0];

    const createdNegocioId = await this.db.transaction(async (manager) => {
      const plantillaDefecto = await this.plantillas.obtenerDefecto();
      const negocio = await manager.save(
        NegocioEntity,
        manager.create(NegocioEntity, {
          usuarioId: userId,
          plantillaId: plantillaDefecto ? Number(plantillaDefecto.id) : null,
          nombre: dto.nombre.trim(),
          pais: 'CR',
          moneda: 'CRC',
          simboloMoneda: '₡',
          terminoDocumento: 'PROFORMA',
          impuestoNombre: 'IVA',
          impuestoPorcentaje: 13,
          aplicaImpuestoDefecto: 0,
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
          fechaUnion: new Date(),
          createdBy: userId,
          modifiedBy: userId,
          isActive: 1,
        }),
      );

      await manager.save(
        SuscripcionEntity,
        manager.create(SuscripcionEntity, {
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
        }),
      );

      await manager.update(UsuarioEntity, userId, {
        onboardingCompleto: 1,
        ultimoNegocioId: negocioId,
        modifiedBy: userId,
      });

      return negocioId;
    });

    return this.auth.buildSessionResponse(userId, false, createdNegocioId);
  }

  // ===========================================================================
  // EQUIPO DE TRABAJO (negocio_miembros)
  // ===========================================================================

  async listarMiembros(negocioId: number) {
    const rows = await this.db.query<
      Array<{
        id: number;
        usuarioId: number;
        correo: string | null;
        usuarioNombre: string | null;
        nombreMostrado: string | null;
        rol: string | null;
        estado: string | null;
        fechaUnion: Date | null;
      }>
    >(
      `SELECT nm.ID AS id,
              nm.USUARIO_ID AS usuarioId,
              u.CORREO AS correo,
              u.NOMBRE AS usuarioNombre,
              nm.NOMBRE_MOSTRADO AS nombreMostrado,
              nm.ROL AS rol,
              nm.ESTADO AS estado,
              nm.FECHA_UNION AS fechaUnion
       FROM negocio_miembros nm
       LEFT JOIN usuarios u ON u.ID = nm.USUARIO_ID
       WHERE nm.NEGOCIO_ID = ?
         AND nm.IS_ACTIVE = 1
       ORDER BY
         CASE nm.ROL
           WHEN 'DUENO' THEN 0
           WHEN 'ADMIN' THEN 1
           WHEN 'TECNICO' THEN 2
           ELSE 3
         END ASC,
         nm.ID ASC`,
      [negocioId],
    );

    return rows.map((row) => ({
      id: Number(row.id),
      usuarioId: Number(row.usuarioId),
      correo: row.correo ?? '',
      nombreMostrado:
        row.nombreMostrado?.trim() ||
        row.usuarioNombre?.trim() ||
        (row.correo || 'Miembro').split('@')[0],
      rol: normalizeRolNegocio(row.rol),
      estado: row.estado ?? 'ACTIVO',
      fechaUnion: row.fechaUnion,
    }));
  }

  async actualizarMiembro(
    negocioId: number,
    actorUserId: number,
    actorRol: RolNegocio,
    miembroId: number,
    dto: UpdateMiembroDto,
  ) {
    const repo = this.db.getRepository(NegocioMiembroEntity);
    const miembro = await repo.findOne({
      where: { id: miembroId, negocioId, isActive: 1 },
    });
    if (!miembro) {
      throw new NotFoundException('Miembro no encontrado en este negocio.');
    }

    if (miembro.rol === 'DUENO') {
      if (dto.rol || dto.estado === 'SUSPENDIDO') {
        throw new ForbiddenException(
          'El rol o acceso del dueño fundador no puede ser modificado.',
        );
      }
    }

    if (actorRol === 'ADMIN' && miembro.rol === 'ADMIN' && Number(miembro.usuarioId) !== actorUserId) {
      if (dto.rol || dto.estado) {
        throw new ForbiddenException(
          'Solo el dueño del negocio puede cambiar permisos de otros administradores.',
        );
      }
    }

    if (dto.rol !== undefined) miembro.rol = dto.rol;
    if (dto.estado !== undefined) miembro.estado = dto.estado;
    if (dto.nombreMostrado !== undefined) {
      miembro.nombreMostrado = dto.nombreMostrado.trim() || miembro.nombreMostrado;
    }
    miembro.modifiedBy = actorUserId;

    await repo.save(miembro);
    return this.listarMiembros(negocioId);
  }

  async removerMiembro(
    negocioId: number,
    actorUserId: number,
    actorRol: RolNegocio,
    miembroId: number,
  ) {
    const repo = this.db.getRepository(NegocioMiembroEntity);
    const miembro = await repo.findOne({
      where: { id: miembroId, negocioId, isActive: 1 },
    });
    if (!miembro) {
      throw new NotFoundException('Miembro no encontrado en este negocio.');
    }

    if (miembro.rol === 'DUENO') {
      throw new ForbiddenException(
        'No se puede remover al dueño fundador del negocio.',
      );
    }

    if (actorRol === 'ADMIN' && miembro.rol === 'ADMIN' && Number(miembro.usuarioId) !== actorUserId) {
      throw new ForbiddenException(
        'Solo el dueño del negocio puede remover a un administrador.',
      );
    }

    miembro.isActive = 0;
    miembro.estado = 'SUSPENDIDO';
    miembro.modifiedBy = actorUserId;
    await repo.save(miembro);

    return { ok: true };
  }

  // ===========================================================================
  // INVITACIONES POR CÓDIGO CORTO + LINK DE WHATSAPP (negocio_invitaciones)
  // ===========================================================================

  async listarInvitaciones(negocioId: number) {
    const repo = this.db.getRepository(NegocioInvitacionEntity);
    const rows = await repo.find({
      where: { negocioId, isActive: 1 },
      order: { id: 'DESC' },
      take: 30,
    });

    const nowMs = Date.now();
    return rows.map((inv) => {
      const expired =
        inv.estado === 'PENDIENTE' &&
        inv.fechaExpira !== null &&
        inv.fechaExpira.getTime() < nowMs;
      return {
        id: Number(inv.id),
        correo: inv.correo ?? '',
        rol: normalizeRolNegocio(inv.rol),
        codigo: inv.codigo ?? '',
        estado: expired ? 'VENCIDA' : inv.estado ?? 'PENDIENTE',
        fechaExpira: inv.fechaExpira,
        fechaAceptacion: inv.fechaAceptacion,
        dateCreated: inv.dateCreated,
      };
    });
  }

  async crearInvitacion(
    negocioId: number,
    actorUserId: number,
    dto: CreateInvitacionDto,
  ) {
    const negocio = await this.getNegocioOrFail(negocioId);

    // Respetar LIMITE_MIEMBROS si en el futuro se activa tope por suscripción
    const suscripcion = await this.db.getRepository(SuscripcionEntity).findOne({
      where: { negocioId, estado: 'ACTIVA', isActive: 1 },
      order: { id: 'DESC' },
    });
    if (
      !BETA_FULL_ACCESS_ENABLED &&
      suscripcion?.limiteMiembros !== null &&
      suscripcion?.limiteMiembros !== undefined
    ) {
      const [countRow] = await this.db.query<Array<{ total: number | string }>>(
        `SELECT COUNT(*) AS total
         FROM negocio_miembros
         WHERE NEGOCIO_ID = ? AND ESTADO = 'ACTIVO' AND IS_ACTIVE = 1`,
        [negocioId],
      );
      if (Number(countRow?.total ?? 0) >= Number(suscripcion.limiteMiembros)) {
        throw new ForbiddenException(
          `Alcanzaste el límite de ${suscripcion.limiteMiembros} miembros activos en tu plan actual.`,
        );
      }
    }

    const invRepo = this.db.getRepository(NegocioInvitacionEntity);
    let codigo = generateShortInviteCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const clash = await invRepo.findOne({
        where: { codigo, estado: 'PENDIENTE', isActive: 1 },
      });
      if (!clash) break;
      codigo = generateShortInviteCode();
    }

    const rawToken = randomBytes(18).toString('base64url');
    const tokenHash = hashInvitationToken(rawToken);
    const dias = dto.diasValidez ?? 7;
    const fechaExpira = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
    const correoLimpio = dto.correo?.trim().toLowerCase() || null;

    const saved = await invRepo.save(
      invRepo.create({
        negocioId,
        correo: correoLimpio,
        rol: dto.rol,
        codigo,
        tokenHash,
        fechaExpira,
        estado: 'PENDIENTE',
        invitadoPor: actorUserId,
        aceptadoPor: null,
        fechaAceptacion: null,
        createdBy: actorUserId,
        modifiedBy: actorUserId,
        isActive: 1,
      }),
    );

    return {
      id: Number(saved.id),
      negocioId,
      negocioNombre: negocio.nombre ?? 'Mi Negocio',
      correo: correoLimpio ?? '',
      rol: dto.rol,
      codigo,
      token: rawToken,
      fechaExpira,
      estado: 'PENDIENTE',
    };
  }

  async revocarInvitacion(
    negocioId: number,
    actorUserId: number,
    invitacionId: number,
  ) {
    const invRepo = this.db.getRepository(NegocioInvitacionEntity);
    const inv = await invRepo.findOne({
      where: { id: invitacionId, negocioId, isActive: 1 },
    });
    if (!inv) {
      throw new NotFoundException('Invitación no encontrada.');
    }

    inv.estado = 'REVOCADA';
    inv.isActive = 0;
    inv.modifiedBy = actorUserId;
    await invRepo.save(inv);

    return { ok: true };
  }

  async obtenerPreviewInvitacion(codigoOrToken: string) {
    const { invitacion, negocio } = await findValidInvitation(
      this.db.manager,
      codigoOrToken,
    );

    return {
      valida: true,
      codigo: invitacion.codigo ?? '',
      rol: normalizeRolNegocio(invitacion.rol),
      correoRestringido: invitacion.correo ?? null,
      fechaExpira: invitacion.fechaExpira,
      negocio: {
        id: Number(negocio.id),
        nombre: negocio.nombre ?? 'Negocio en Salcot',
        logoUrl: negocio.logoUrl ?? '',
      },
    };
  }

  async aceptarInvitacionAutenticado(userId: number, codigoOrToken: string) {
    const usuario = await this.db.getRepository(UsuarioEntity).findOne({
      where: { id: userId, isActive: 1 },
    });
    if (!usuario || !usuario.correo) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const joined = await this.db.transaction((manager) =>
      redeemInvitationInTransaction(manager, {
        userId,
        userEmail: usuario.correo!,
        userNombre: usuario.nombre,
        codigoOrToken,
      }),
    );

    const session = await this.auth.buildSessionResponse(
      userId,
      false,
      joined.negocioId,
    );

    return {
      ok: true,
      joined,
      session,
    };
  }

  private async serializeWithPlantilla(
    negocio: NegocioEntity,
    miRol: RolNegocio = 'DUENO',
  ) {
    const plantilla = negocio.plantillaId
      ? await this.plantillas.obtenerPorId(Number(negocio.plantillaId))
      : await this.plantillas.obtenerDefecto();

    const plantillaCodigo = plantilla?.codigo
      ? normalizePdfTemplate(plantilla.codigo)
      : DEFAULT_PDF_TEMPLATE;

    return {
      id: Number(negocio.id),
      miRol,
      usuarioId: Number(negocio.usuarioId),
      plantillaId: plantilla
        ? Number(plantilla.id)
        : negocio.plantillaId
          ? Number(negocio.plantillaId)
          : null,
      plantillaPdf: plantillaCodigo,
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
    };
  }

  async eliminarNegocioPropio(
    negocioId: number,
    userId: number,
    dto: EliminarNegocioDto,
  ) {
    const usuario = await this.db.getRepository(UsuarioEntity).findOne({
      where: { id: userId, isActive: 1 },
    });
    if (!usuario) {
      throw new UnauthorizedException('Usuario no encontrado.');
    }

    if (usuario.contrasenaHash) {
      if (!dto.contrasena) {
        throw new BadRequestException(
          'Ingresa tu contraseña para confirmar la eliminación del negocio.',
        );
      }
      const valid = await bcrypt.compare(dto.contrasena, usuario.contrasenaHash);
      if (!valid) {
        throw new BadRequestException(
          'La contraseña ingresada es incorrecta. No se eliminó el negocio.',
        );
      }
    } else if ((dto.confirmacion || '').trim().toUpperCase() !== 'ELIMINAR') {
      throw new BadRequestException(
        'Escribe ELIMINAR para confirmar el borrado definitivo del negocio.',
      );
    }

    const negocio = await this.getNegocioOrFail(negocioId);

    const ownerMembership = await this.db
      .getRepository(NegocioMiembroEntity)
      .findOne({
        where: {
          negocioId,
          usuarioId: userId,
          rol: 'DUENO',
          estado: 'ACTIVO',
          isActive: 1,
        },
      });
    if (Number(negocio.usuarioId) !== userId && !ownerMembership) {
      throw new ForbiddenException(
        'Solo el dueño fundador puede eliminar este negocio.',
      );
    }

    const otherRows = await this.db.query<Array<{ negocioId: number }>>(
      `SELECT nm.NEGOCIO_ID AS negocioId
       FROM negocio_miembros nm
       INNER JOIN negocios n ON n.ID = nm.NEGOCIO_ID AND n.IS_ACTIVE = 1
       WHERE nm.USUARIO_ID = ?
         AND nm.ESTADO = 'ACTIVO'
         AND nm.IS_ACTIVE = 1
         AND nm.NEGOCIO_ID <> ?
       ORDER BY CASE nm.ROL WHEN 'DUENO' THEN 1 WHEN 'ADMIN' THEN 2 ELSE 3 END, nm.ID ASC
       LIMIT 1`,
      [userId, negocioId],
    );

    if (otherRows.length === 0) {
      throw new BadRequestException(
        'No puedes eliminar tu único negocio activo. Crea otro negocio primero si deseas borrar este.',
      );
    }

    const nextNegocioId = Number(otherRows[0].negocioId);

    await this.db.transaction(async (manager) => {
      await manager.query(
        `UPDATE abonos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE cotizacion_items SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE cotizacion_metadatos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE cotizaciones SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE clientes SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE catalogo_items SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE inventario_movimientos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE equipos SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE equipo_historial SET IS_ACTIVE = 0, MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE negocio_invitaciones SET IS_ACTIVE = 0, ESTADO = 'REVOCADA', MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE negocio_miembros SET IS_ACTIVE = 0, ESTADO = 'SUSPENDIDO', MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE suscripciones SET IS_ACTIVE = 0, ESTADO = 'CANCELADA', MODIFIED_BY = ? WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE negocios SET IS_ACTIVE = 0, LOGO_URL = NULL, MODIFIED_BY = ? WHERE ID = ? AND IS_ACTIVE = 1`,
        [userId, negocioId],
      );
      await manager.query(
        `UPDATE usuarios SET ULTIMO_NEGOCIO_ID = NULL, MODIFIED_BY = ? WHERE ULTIMO_NEGOCIO_ID = ? AND ID <> ?`,
        [userId, negocioId, userId],
      );
      await manager.update(UsuarioEntity, userId, {
        ultimoNegocioId: nextNegocioId,
        modifiedBy: userId,
      });
    });

    if (negocio.logoUrl) {
      await this.storage.deleteByPublicUrl(negocio.logoUrl).catch(() => {});
    }

    return this.auth.buildSessionResponse(userId, false, nextNegocioId);
  }
}
