import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  DEFAULT_PDF_TEMPLATE,
  normalizePdfTemplate,
  parseJsonRecord,
} from '../../common/utils/template.util';
import { SuscripcionesService } from '../suscripciones/suscripciones.service';
import { PlantillaEntity } from './entity/plantilla.entity';

export interface PlantillaView {
  id: number;
  codigo: string;
  nombre: string;
  subtitulo: string;
  descripcion: string;
  tier: 'GRATIS' | 'PRO';
  colorDefecto: string;
  etiquetas: string[];
  configDefecto: Record<string, unknown>;
  orden: number;
  esPrivada: boolean;
  disponible: boolean;
}

function parseTags(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

@Injectable()
export class PlantillasService {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly suscripciones: SuscripcionesService,
  ) {}

  async listarDisponibles(
    negocioId: number,
    usuarioId: number,
  ): Promise<PlantillaView[]> {
    const estadoPlan = await this.suscripciones.obtenerEstado(
      negocioId,
      usuarioId,
    );
    const esPro = estadoPlan.plan === 'PRO';

    const rows = await this.db
      .getRepository(PlantillaEntity)
      .createQueryBuilder('p')
      .where('p.isActive = 1')
      .andWhere(
        '((p.negocioId IS NULL AND p.usuarioId IS NULL) OR p.negocioId = :negocioId OR p.usuarioId = :usuarioId)',
        { negocioId, usuarioId },
      )
      .orderBy('p.negocioId', 'DESC')
      .addOrderBy('p.usuarioId', 'DESC')
      .addOrderBy('p.orden', 'ASC')
      .addOrderBy('p.id', 'ASC')
      .getMany();

    return rows.map((row) => this.serialize(row, esPro));
  }

  async obtenerPorId(plantillaId?: number | null): Promise<PlantillaEntity | null> {
    if (!plantillaId) return null;
    return this.db.getRepository(PlantillaEntity).findOne({
      where: { id: plantillaId, isActive: 1 },
    });
  }

  async obtenerPorCodigo(
    negocioId: number,
    usuarioId: number,
    codigo?: string | null,
  ): Promise<PlantillaEntity | null> {
    const clean = codigo?.trim();
    if (!clean) return null;
    return this.db
      .getRepository(PlantillaEntity)
      .createQueryBuilder('p')
      .where('p.isActive = 1')
      .andWhere('p.codigo = :codigo', { codigo: clean })
      .andWhere(
        '((p.negocioId IS NULL AND p.usuarioId IS NULL) OR p.negocioId = :negocioId OR p.usuarioId = :usuarioId)',
        { negocioId, usuarioId },
      )
      .orderBy('p.negocioId', 'DESC')
      .addOrderBy('p.usuarioId', 'DESC')
      .getOne();
  }

  async obtenerDefecto(): Promise<PlantillaEntity | null> {
    const repo = this.db.getRepository(PlantillaEntity);
    const byCode = await repo.findOne({
      where: { codigo: DEFAULT_PDF_TEMPLATE, isActive: 1 },
      order: { id: 'ASC' },
    });
    if (byCode) return byCode;
    return repo.findOne({
      where: { isActive: 1 },
      order: { orden: 'ASC', id: 'ASC' },
    });
  }

  async resolverParaNegocio(
    negocioId: number,
    usuarioId: number,
    ref: { plantillaId?: number | null; codigo?: string | null },
    validarPlan = false,
  ): Promise<{ id: number | null; codigo: string; entity: PlantillaEntity | null }> {
    let found: PlantillaEntity | null = null;

    if (ref.plantillaId) {
      found = await this.db
        .getRepository(PlantillaEntity)
        .createQueryBuilder('p')
        .where('p.id = :id', { id: ref.plantillaId })
        .andWhere('p.isActive = 1')
        .andWhere(
          '((p.negocioId IS NULL AND p.usuarioId IS NULL) OR p.negocioId = :negocioId OR p.usuarioId = :usuarioId)',
          { negocioId, usuarioId },
        )
        .getOne();
    }

    if (!found && ref.codigo) {
      found = await this.obtenerPorCodigo(negocioId, usuarioId, ref.codigo);
    }

    if (!found) {
      found = await this.obtenerDefecto();
    }

    if (validarPlan && found && found.tier === 'PRO') {
      const estadoPlan = await this.suscripciones.obtenerEstado(
        negocioId,
        usuarioId,
      );
      if (estadoPlan.plan !== 'PRO') {
        throw new ForbiddenException(
          `La plantilla "${found.nombre || found.codigo}" es exclusiva del Plan Pro.`,
        );
      }
    }

    return {
      id: found ? Number(found.id) : null,
      codigo: found?.codigo
        ? normalizePdfTemplate(found.codigo)
        : normalizePdfTemplate(ref.codigo),
      entity: found,
    };
  }

  async obtenerMapaPorIds(ids: number[]): Promise<Map<number, PlantillaEntity>> {
    const unique = [
      ...new Set(ids.filter((id) => Number.isFinite(id) && id > 0)),
    ];
    if (unique.length === 0) return new Map();

    const rows = await this.db
      .getRepository(PlantillaEntity)
      .createQueryBuilder('p')
      .where('p.id IN (:...ids)', { ids: unique })
      .getMany();

    return new Map(rows.map((row) => [Number(row.id), row]));
  }

  private serialize(row: PlantillaEntity, esPro: boolean): PlantillaView {
    const tier = row.tier === 'PRO' ? 'PRO' : 'GRATIS';
    return {
      id: Number(row.id),
      codigo: row.codigo ?? DEFAULT_PDF_TEMPLATE,
      nombre: row.nombre ?? 'Plantilla',
      subtitulo: row.subtitulo ?? '',
      descripcion: row.descripcion ?? '',
      tier,
      colorDefecto: row.colorDefecto ?? '#1f2937',
      etiquetas: parseTags(row.etiquetas),
      configDefecto: parseJsonRecord(row.configDefecto),
      orden: Number(row.orden ?? 1),
      esPrivada:
        (row.negocioId !== null && row.negocioId !== undefined) ||
        (row.usuarioId !== null && row.usuarioId !== undefined),
      disponible: tier !== 'PRO' || esPro,
    };
  }
}
