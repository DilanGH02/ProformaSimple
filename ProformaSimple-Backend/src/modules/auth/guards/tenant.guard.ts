import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AuthRequest, AuthTenant, RolNegocio } from '../../../common/auth-request';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { DEFAULT_PDF_TEMPLATE } from '../../../common/utils/template.util';
import { NegocioMiembroEntity } from '../../negocios/entity/negocio-miembro.entity';
import { NegocioEntity } from '../../negocios/entity/negocio.entity';
import { PlantillaEntity } from '../../plantillas/entity/plantilla.entity';
import { UsuarioEntity } from '../entity/usuario.entity';

const VALID_ROLES: RolNegocio[] = ['DUENO', 'ADMIN', 'TECNICO', 'LECTURA'];

export function normalizeRolNegocio(raw?: string | null): RolNegocio {
  const upper = (raw || '').trim().toUpperCase() as RolNegocio;
  return VALID_ROLES.includes(upper) ? upper : 'LECTURA';
}

export async function resolveUserTenant(
  db: DataSource,
  userId: number,
  requestedNegocioId?: number | null,
): Promise<AuthTenant> {
  const userRepo = db.getRepository(UsuarioEntity);
  const miembroRepo = db.getRepository(NegocioMiembroEntity);
  const negocioRepo = db.getRepository(NegocioEntity);

  const usuario = await userRepo.findOne({ where: { id: userId, isActive: 1 } });
  if (!usuario) {
    throw new UnauthorizedException('Usuario no encontrado.');
  }

  const defaultDisplayName =
    usuario.nombre?.trim() || (usuario.correo || 'Usuario').split('@')[0];

  // 1) Si el cliente envía explícitamente X-Negocio-Id, validamos membresía estricta
  if (requestedNegocioId && Number.isInteger(requestedNegocioId) && requestedNegocioId > 0) {
    const row = await db.query<
      Array<{
        miembroId: number;
        negocioId: number;
        rol: string;
        nombreMostrado: string | null;
      }>
    >(
      `SELECT nm.ID AS miembroId,
              nm.NEGOCIO_ID AS negocioId,
              nm.ROL AS rol,
              nm.NOMBRE_MOSTRADO AS nombreMostrado
       FROM negocio_miembros nm
       INNER JOIN negocios n ON n.ID = nm.NEGOCIO_ID AND n.IS_ACTIVE = 1
       WHERE nm.NEGOCIO_ID = ?
         AND nm.USUARIO_ID = ?
         AND nm.ESTADO = 'ACTIVO'
         AND nm.IS_ACTIVE = 1
       LIMIT 1`,
      [requestedNegocioId, userId],
    );

    if (row.length === 0) {
      throw new ForbiddenException(
        'No tienes acceso activo al negocio seleccionado.',
      );
    }

    return {
      negocioId: Number(row[0].negocioId),
      rol: normalizeRolNegocio(row[0].rol),
      miembroId: Number(row[0].miembroId),
      nombreMostrado: row[0].nombreMostrado?.trim() || defaultDisplayName,
    };
  }

  // 2) Sin header X-Negocio-Id (compatibilidad Android v1.0.2 o carga inicial):
  //    Priorizamos ULTIMO_NEGOCIO_ID -> rol DUENO -> primera membresía activa.
  const memberships = await db.query<
    Array<{
      miembroId: number;
      negocioId: number;
      rol: string;
      nombreMostrado: string | null;
    }>
  >(
    `SELECT nm.ID AS miembroId,
            nm.NEGOCIO_ID AS negocioId,
            nm.ROL AS rol,
            nm.NOMBRE_MOSTRADO AS nombreMostrado
     FROM negocio_miembros nm
     INNER JOIN negocios n ON n.ID = nm.NEGOCIO_ID AND n.IS_ACTIVE = 1
     WHERE nm.USUARIO_ID = ?
       AND nm.ESTADO = 'ACTIVO'
       AND nm.IS_ACTIVE = 1
     ORDER BY
       CASE WHEN nm.NEGOCIO_ID = ? THEN 0 ELSE 1 END ASC,
       CASE WHEN nm.ROL = 'DUENO' THEN 0 ELSE 1 END ASC,
       nm.ID ASC`,
    [userId, Number(usuario.ultimoNegocioId ?? 0)],
  );

  if (memberships.length > 0) {
    const chosen = memberships[0];
    const chosenNegocioId = Number(chosen.negocioId);
    if (Number(usuario.ultimoNegocioId ?? 0) !== chosenNegocioId) {
      await userRepo.update(userId, {
        ultimoNegocioId: chosenNegocioId,
      });
    }
    return {
      negocioId: chosenNegocioId,
      rol: normalizeRolNegocio(chosen.rol),
      miembroId: Number(chosen.miembroId),
      nombreMostrado: chosen.nombreMostrado?.trim() || defaultDisplayName,
    };
  }

  // 3) Auto-reparación por si un negocio legado existe con USUARIO_ID pero sin fila en negocio_miembros
  let ownNegocio = await negocioRepo.findOne({
    where: { usuarioId: userId, isActive: 1 },
    order: { id: 'ASC' },
  });

  if (!ownNegocio) {
    const plantillaDef = await db.getRepository(PlantillaEntity).findOne({
      where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
      order: { id: 'ASC' },
    });
    ownNegocio = await negocioRepo.save(
      negocioRepo.create({
        usuarioId: userId,
        plantillaId: plantillaDef ? Number(plantillaDef.id) : null,
        nombre: 'Mi Taller',
        pais: 'CR',
        moneda: 'CRC',
        simboloMoneda: '₡',
        terminoDocumento: 'PROFORMA',
        impuestoNombre: 'IVA',
        impuestoPorcentaje: 13,
        aplicaImpuestoDefecto: 0,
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
  }

  const savedMember = await miembroRepo.save(
    miembroRepo.create({
      negocioId: Number(ownNegocio.id),
      usuarioId: userId,
      rol: 'DUENO',
      nombreMostrado: defaultDisplayName,
      estado: 'ACTIVO',
      invitadoPor: null,
      fechaUnion: new Date(),
      createdBy: userId,
      modifiedBy: userId,
      isActive: 1,
    }),
  );

  await userRepo.update(userId, {
    ultimoNegocioId: Number(ownNegocio.id),
  });

  return {
    negocioId: Number(ownNegocio.id),
    rol: 'DUENO',
    miembroId: Number(savedMember.id),
    nombreMostrado: defaultDisplayName,
  };
}

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    if (!req.user?.id) {
      throw new UnauthorizedException('Debes iniciar sesión para continuar.');
    }

    const rawHeader = req.headers['x-negocio-id'];
    const headerVal = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const requestedNegocioId =
      headerVal && /^\d+$/.test(String(headerVal).trim())
        ? Number(String(headerVal).trim())
        : null;

    const tenant = await resolveUserTenant(
      this.db,
      req.user.id,
      requestedNegocioId,
    );
    req.tenant = tenant;

    const allowedRoles = this.reflector.getAllAndOverride<RolNegocio[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(tenant.rol)) {
      throw new ForbiddenException(
        'Tu rol actual en este negocio no tiene permisos para realizar esta acción.',
      );
    }

    return true;
  }
}
