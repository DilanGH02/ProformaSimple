import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { todayIsoDate } from '../../common/utils/money.util';
import { CambiarPlanDto } from './dto/suscripcion.dto';
import { SuscripcionEntity } from './entity/suscripcion.entity';

/**
 * Modo pruebas / acceso abierto temporal:
 * Cuando está en `true`, todas las cuentas (nuevas y existentes) disfrutan de
 * acceso completo tipo PRO sin tope mensual. Al pasar a `false` vuelven las
 * reglas normales de Plan GRATIS (5 docs/mes) vs PRO.
 */
export const BETA_FULL_ACCESS_ENABLED = true;

export interface EstadoSuscripcion {
  id: number | null;
  plan: 'GRATIS' | 'PRO';
  limiteDocumentosMes: number | null;
  limiteMiembros: number | null;
  documentosUsadosMes: number;
  documentosDisponibles: number | null;
  puedeCrearDocumento: boolean;
  estado: string;
  fechaInicio: string | null;
  fechaFin: string | null;
  referenciaPago: string | null;
}

@Injectable()
export class SuscripcionesService {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  async obtenerEstado(
    negocioId: number,
    actorUserId: number,
  ): Promise<EstadoSuscripcion> {
    const repo = this.db.getRepository(SuscripcionEntity);
    let suscripcion = await repo.findOne({
      where: { negocioId, estado: 'ACTIVA', isActive: 1 },
      order: { id: 'DESC' },
    });

    if (!suscripcion) {
      suscripcion = await repo.save(
        repo.create({
          negocioId,
          usuarioId: actorUserId,
          plan: BETA_FULL_ACCESS_ENABLED ? 'PRO' : 'GRATIS',
          limiteDocumentosMes: BETA_FULL_ACCESS_ENABLED ? null : 5,
          limiteMiembros: null,
          fechaInicio: todayIsoDate(),
          fechaFin: null,
          estado: 'ACTIVA',
          referenciaPago: BETA_FULL_ACCESS_ENABLED ? 'BETA-ACCESO-TOTAL' : null,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );
    }

    const [usoRow] = await this.db.query<Array<{ total: string | number }>>(
      `SELECT COUNT(*) AS total
       FROM cotizaciones
       WHERE NEGOCIO_ID = ?
         AND IS_ACTIVE = 1
         AND DATE_CREATED >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`,
      [negocioId],
    );
    const documentosUsadosMes = Number(usoRow?.total ?? 0);

    const plan =
      BETA_FULL_ACCESS_ENABLED || suscripcion.plan === 'PRO' ? 'PRO' : 'GRATIS';
    const limite =
      plan === 'PRO'
        ? null
        : Number(suscripcion.limiteDocumentosMes ?? 5);
    const disponibles =
      limite === null ? null : Math.max(0, limite - documentosUsadosMes);

    return {
      id: Number(suscripcion.id),
      plan,
      limiteDocumentosMes: limite,
      limiteMiembros:
        suscripcion.limiteMiembros !== null &&
        suscripcion.limiteMiembros !== undefined
          ? Number(suscripcion.limiteMiembros)
          : null,
      documentosUsadosMes,
      documentosDisponibles: disponibles,
      puedeCrearDocumento: limite === null || documentosUsadosMes < limite,
      estado: suscripcion.estado ?? 'ACTIVA',
      fechaInicio: suscripcion.fechaInicio ?? null,
      fechaFin: suscripcion.fechaFin ?? null,
      referenciaPago: suscripcion.referenciaPago ?? null,
    };
  }

  async cambiarPlan(
    negocioId: number,
    actorUserId: number,
    dto: CambiarPlanDto,
  ) {
    await this.db.transaction(async (manager) => {
      await manager.update(
        SuscripcionEntity,
        { negocioId, estado: 'ACTIVA', isActive: 1 },
        {
          estado: 'CANCELADA',
          modifiedBy: actorUserId,
        },
      );

      const nueva = manager.create(SuscripcionEntity, {
        negocioId,
        usuarioId: actorUserId,
        plan: dto.plan,
        limiteDocumentosMes: dto.plan === 'PRO' ? null : 5,
        limiteMiembros: null,
        fechaInicio: todayIsoDate(),
        fechaFin: null,
        estado: 'ACTIVA',
        referenciaPago:
          dto.referenciaPago?.trim() ||
          (dto.plan === 'PRO' ? 'MVP-ACTIVACION-PRO' : null),
        createdBy: actorUserId,
        modifiedBy: actorUserId,
        isActive: 1,
      });
      await manager.save(SuscripcionEntity, nueva);
    });

    return this.obtenerEstado(negocioId, actorUserId);
  }
}
