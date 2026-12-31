import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import { AuthTenant } from '../../common/auth-request';
import { roundMoney, todayIsoDate } from '../../common/utils/money.util';
import {
  parseJsonRecord,
  serializeJsonRecord,
} from '../../common/utils/template.util';
import { ClienteEntity } from '../clientes/entity/cliente.entity';
import { NegocioEntity } from '../negocios/entity/negocio.entity';
import {
  CreateCatalogoItemDto,
  CreateEquipoDto,
  CreateEquipoEventoDto,
  CreateMovimientoStockDto,
  UpdateCatalogoItemDto,
  UpdateEquipoDto,
  UpdateEquipoEventoDto,
} from './dto/inventario.dto';
import { CatalogoItemEntity } from './entity/catalogo-item.entity';
import { EquipoHistorialEntity } from './entity/equipo-historial.entity';
import { EquipoEntity } from './entity/equipo.entity';
import { InventarioMovimientoEntity } from './entity/inventario-movimiento.entity';

const CATEGORY_PREFIX: Record<string, string> = {
  EXTINTOR: 'EXT',
  AIRE: 'AC',
  AUDIO: 'AUD',
  MAQUINARIA: 'MAQ',
  EQUIPO: 'EQP',
};

function resolveCategoryPrefix(categoria: string): string {
  const upper = (categoria || '').trim().toUpperCase();
  if (CATEGORY_PREFIX[upper]) return CATEGORY_PREFIX[upper];
  const letters = upper
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '');
  if (letters.length >= 3) return letters.slice(0, 3);
  if (letters.length > 0) return letters;
  return 'EQP';
}

function roundQty(val: number): number {
  return Math.round((val + Number.EPSILON) * 1000) / 1000;
}

@Injectable()
export class InventarioService {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  // ===========================================================================
  // 1. CATÁLOGO UNIFICADO (PRODUCTOS Y SERVICIOS) + KARDEX DE STOCK
  // ===========================================================================

  async listarCatalogo(negocioId: number, tipo?: string, q?: string) {
    const qb = this.db
      .getRepository(CatalogoItemEntity)
      .createQueryBuilder('ci')
      .where('ci.negocioId = :negocioId', { negocioId })
      .andWhere('ci.isActive = 1');

    if (tipo === 'PRODUCTO' || tipo === 'SERVICIO') {
      qb.andWhere('ci.tipo = :tipo', { tipo });
    }

    if (q?.trim()) {
      const term = `%${q.trim()}%`;
      qb.andWhere(
        '(ci.nombre LIKE :term OR ci.sku LIKE :term OR ci.categoria LIKE :term OR ci.ubicacion LIKE :term)',
        { term },
      );
    }

    const items = await qb
      .orderBy('ci.id', 'DESC')
      .getMany();

    if (items.length === 0) return [];

    const itemIds = items.map((it) => Number(it.id));
    const movRows = await this.db
      .getRepository(InventarioMovimientoEntity)
      .createQueryBuilder('m')
      .where('m.negocioId = :negocioId', { negocioId })
      .andWhere('m.isActive = 1')
      .andWhere('m.catalogoItemId IN (:...itemIds)', { itemIds })
      .orderBy('m.fechaMovimiento', 'DESC')
      .addOrderBy('m.id', 'DESC')
      .getMany();

    const movMap = new Map<number, InventarioMovimientoEntity[]>();
    for (const mov of movRows) {
      const key = Number(mov.catalogoItemId);
      const list = movMap.get(key) || [];
      if (list.length < 25) {
        list.push(mov);
      }
      movMap.set(key, list);
    }

    return items.map((item) =>
      this.serializeCatalogoItem(item, movMap.get(Number(item.id)) || []),
    );
  }

  async obtenerCatalogoItem(negocioId: number, itemId: number) {
    const item = await this.db.getRepository(CatalogoItemEntity).findOne({
      where: { id: itemId, negocioId, isActive: 1 },
    });
    if (!item) {
      throw new NotFoundException('Ítem de catálogo no encontrado.');
    }

    const movs = await this.db.getRepository(InventarioMovimientoEntity).find({
      where: { negocioId, catalogoItemId: itemId, isActive: 1 },
      order: { fechaMovimiento: 'DESC', id: 'DESC' },
      take: 40,
    });

    return this.serializeCatalogoItem(item, movs);
  }

  async crearCatalogoItem(
    tenant: AuthTenant,
    actorUserId: number,
    dto: CreateCatalogoItemDto,
  ) {
    const negocioId = tenant.negocioId;
    const esServicio = dto.tipo === 'SERVICIO';
    const controlaStock = esServicio
      ? false
      : dto.controlaStock !== undefined
        ? dto.controlaStock
        : true;

    const createdId = await this.db.transaction(async (manager) => {
      let sku = dto.sku?.trim() || '';
      if (!sku) {
        const [countRow] = await manager.query<Array<{ total: number | string }>>(
          `SELECT COUNT(*) AS total FROM catalogo_items WHERE NEGOCIO_ID = ?`,
          [negocioId],
        );
        const nextNum = Number(countRow?.total ?? 0) + 1;
        const prefix = esServicio ? 'SERV' : 'PRD';
        sku = `${prefix}-${String(nextNum).padStart(3, '0')}`;
      }

      const stockInicial = controlaStock
        ? roundQty(Math.max(0, Number(dto.stockActual ?? 0)))
        : null;
      const stockMinimo = controlaStock
        ? roundQty(Math.max(0, Number(dto.stockMinimo ?? 0)))
        : null;

      const saved = await manager.save(
        CatalogoItemEntity,
        manager.create(CatalogoItemEntity, {
          negocioId,
          tipo: dto.tipo,
          sku,
          categoria:
            dto.categoria?.trim() || (esServicio ? 'Servicios' : 'General'),
          nombre: dto.nombre.trim(),
          descripcion: dto.descripcion?.trim() || null,
          unidad:
            dto.unidad?.trim() || (esServicio ? 'servicio' : 'unidad'),
          precioVenta: roundMoney(Number(dto.precioVenta ?? 0)),
          costo:
            dto.costo !== undefined ? roundMoney(Number(dto.costo)) : 0,
          controlaStock: controlaStock ? 1 : 0,
          stockActual: stockInicial,
          stockMinimo,
          ubicacion: dto.ubicacion?.trim() || null,
          notas: dto.notas?.trim() || null,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );

      const itemId = Number(saved.id);

      if (controlaStock && stockInicial && stockInicial > 0) {
        await manager.save(
          InventarioMovimientoEntity,
          manager.create(InventarioMovimientoEntity, {
            negocioId,
            catalogoItemId: itemId,
            cotizacionId: null,
            tipo: 'ENTRADA',
            cantidad: stockInicial,
            stockAnterior: 0,
            stockResultante: stockInicial,
            motivo: 'Inventario inicial',
            nota: `Registro inicial por ${tenant.nombreMostrado}`,
            fechaMovimiento: todayIsoDate(),
            createdBy: actorUserId,
            modifiedBy: actorUserId,
            isActive: 1,
          }),
        );
      }

      return itemId;
    });

    return this.obtenerCatalogoItem(negocioId, createdId);
  }

  async actualizarCatalogoItem(
    tenant: AuthTenant,
    actorUserId: number,
    itemId: number,
    dto: UpdateCatalogoItemDto,
  ) {
    const repo = this.db.getRepository(CatalogoItemEntity);
    const item = await repo.findOne({
      where: { id: itemId, negocioId: tenant.negocioId, isActive: 1 },
    });
    if (!item) {
      throw new NotFoundException('Ítem de catálogo no encontrado.');
    }

    if (dto.tipo !== undefined) {
      item.tipo = dto.tipo;
      if (dto.tipo === 'SERVICIO') {
        item.controlaStock = 0;
        item.stockActual = null;
        item.stockMinimo = null;
      }
    }
    if (dto.sku !== undefined && dto.sku.trim()) item.sku = dto.sku.trim();
    if (dto.categoria !== undefined)
      item.categoria = dto.categoria.trim() || 'General';
    if (dto.nombre !== undefined && dto.nombre.trim())
      item.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined)
      item.descripcion = dto.descripcion.trim() || null;
    if (dto.unidad !== undefined && dto.unidad.trim())
      item.unidad = dto.unidad.trim();
    if (dto.precioVenta !== undefined)
      item.precioVenta = roundMoney(Number(dto.precioVenta));
    if (dto.costo !== undefined) item.costo = roundMoney(Number(dto.costo));
    if (dto.controlaStock !== undefined && item.tipo !== 'SERVICIO') {
      item.controlaStock = dto.controlaStock ? 1 : 0;
      if (dto.controlaStock && item.stockActual === null) {
        item.stockActual = 0;
      }
    }
    if (dto.stockMinimo !== undefined && item.controlaStock) {
      item.stockMinimo = roundQty(Math.max(0, Number(dto.stockMinimo)));
    }
    if (dto.ubicacion !== undefined)
      item.ubicacion = dto.ubicacion.trim() || null;
    if (dto.notas !== undefined) item.notas = dto.notas.trim() || null;

    item.modifiedBy = actorUserId;
    await repo.save(item);

    return this.obtenerCatalogoItem(tenant.negocioId, itemId);
  }

  async registrarMovimientoStock(
    tenant: AuthTenant,
    actorUserId: number,
    itemId: number,
    dto: CreateMovimientoStockDto,
  ) {
    const negocioId = tenant.negocioId;

    await this.db.transaction(async (manager) => {
      const [row] = await manager.query<
        Array<{
          id: number;
          tipo: string | null;
          controlaStock: number | null;
          stockActual: string | number | null;
        }>
      >(
        `SELECT ID AS id,
                TIPO AS tipo,
                CONTROLA_STOCK AS controlaStock,
                STOCK_ACTUAL AS stockActual
         FROM catalogo_items
         WHERE ID = ? AND NEGOCIO_ID = ? AND IS_ACTIVE = 1
         LIMIT 1
         FOR UPDATE`,
        [itemId, negocioId],
      );

      if (!row) {
        throw new NotFoundException('Producto no encontrado en el catálogo.');
      }

      if (row.tipo === 'SERVICIO' || Number(row.controlaStock ?? 0) === 0) {
        throw new BadRequestException(
          'Este ítem está configurado como Servicio (sin control de stock).',
        );
      }

      const cantidad = roundQty(Number(dto.cantidad ?? 0));
      if (dto.tipo !== 'AJUSTE' && cantidad <= 0) {
        throw new BadRequestException('La cantidad debe ser mayor a 0.');
      }

      const stockAnterior = roundQty(Number(row.stockActual ?? 0));
      let stockResultante = stockAnterior;

      if (dto.tipo === 'ENTRADA') {
        stockResultante = roundQty(stockAnterior + cantidad);
      } else if (dto.tipo === 'SALIDA') {
        stockResultante = roundQty(Math.max(0, stockAnterior - cantidad));
      } else {
        // AJUSTE fija la existencia real contada en físico
        stockResultante = roundQty(Math.max(0, cantidad));
      }

      await manager.update(CatalogoItemEntity, itemId, {
        stockActual: stockResultante,
        modifiedBy: actorUserId,
      });

      await manager.save(
        InventarioMovimientoEntity,
        manager.create(InventarioMovimientoEntity, {
          negocioId,
          catalogoItemId: itemId,
          cotizacionId: dto.cotizacionId ?? null,
          tipo: dto.tipo,
          cantidad:
            dto.tipo === 'AJUSTE'
              ? roundQty(Math.abs(stockResultante - stockAnterior))
              : cantidad,
          stockAnterior,
          stockResultante,
          motivo: dto.motivo?.trim() || 'Ajuste de inventario',
          nota:
            dto.nota?.trim() ||
            `${dto.tipo === 'ENTRADA' ? 'Entrada' : dto.tipo === 'SALIDA' ? 'Salida' : 'Ajuste'} por ${tenant.nombreMostrado}`,
          fechaMovimiento: dto.fecha || todayIsoDate(),
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );
    });

    return this.obtenerCatalogoItem(negocioId, itemId);
  }

  async eliminarCatalogoItem(
    negocioId: number,
    actorUserId: number,
    itemId: number,
  ) {
    const repo = this.db.getRepository(CatalogoItemEntity);
    const item = await repo.findOne({
      where: { id: itemId, negocioId, isActive: 1 },
    });
    if (!item) {
      throw new NotFoundException('Ítem no encontrado.');
    }
    item.isActive = 0;
    item.modifiedBy = actorUserId;
    await repo.save(item);
    return { ok: true };
  }

  // ===========================================================================
  // 2. CONTROL DE EQUIPOS CON QR (1 A 1) Y BITÁCORA
  // ===========================================================================

  async listarEquipos(negocioId: number, estado?: string, q?: string) {
    const qb = this.db
      .getRepository(EquipoEntity)
      .createQueryBuilder('e')
      .where('e.negocioId = :negocioId', { negocioId })
      .andWhere('e.isActive = 1');

    if (estado && estado !== 'TODOS') {
      qb.andWhere('e.estadoOperativo = :estado', { estado });
    }

    if (q?.trim()) {
      const term = `%${q.trim()}%`;
      qb.andWhere(
        '(e.codigoQr LIKE :term OR e.nombre LIKE :term OR e.clienteNombre LIKE :term OR e.ubicacion LIKE :term OR e.serie LIKE :term OR e.marca LIKE :term)',
        { term },
      );
    }

    const equipos = await qb.orderBy('e.id', 'DESC').getMany();
    if (equipos.length === 0) return [];

    const equipoIds = equipos.map((e) => Number(e.id));
    const histRows = await this.db
      .getRepository(EquipoHistorialEntity)
      .createQueryBuilder('h')
      .where('h.negocioId = :negocioId', { negocioId })
      .andWhere('h.isActive = 1')
      .andWhere('h.equipoId IN (:...equipoIds)', { equipoIds })
      .orderBy('h.fechaEvento', 'DESC')
      .addOrderBy('h.id', 'DESC')
      .getMany();

    const histMap = new Map<number, EquipoHistorialEntity[]>();
    for (const h of histRows) {
      const key = Number(h.equipoId);
      const list = histMap.get(key) || [];
      if (list.length < 25) {
        list.push(h);
      }
      histMap.set(key, list);
    }

    return equipos.map((eq) =>
      this.serializeEquipo(eq, histMap.get(Number(eq.id)) || []),
    );
  }

  async obtenerEquipo(negocioId: number, equipoId: number) {
    const eq = await this.db.getRepository(EquipoEntity).findOne({
      where: { id: equipoId, negocioId, isActive: 1 },
    });
    if (!eq) {
      throw new NotFoundException('Unidad QR no encontrada.');
    }

    const historial = await this.db
      .getRepository(EquipoHistorialEntity)
      .find({
        where: { negocioId, equipoId, isActive: 1 },
        order: { fechaEvento: 'DESC', id: 'DESC' },
        take: 50,
      });

    return this.serializeEquipo(eq, historial);
  }

  async crearEquipo(
    tenant: AuthTenant,
    actorUserId: number,
    dto: CreateEquipoDto,
  ) {
    const negocioId = tenant.negocioId;
    const categoria = dto.categoria?.trim() || 'EQUIPO';
    const estadoOperativo = dto.estadoOperativo || 'EN_BODEGA';
    const controlaVenc =
      dto.controlaVencimiento !== undefined ? dto.controlaVencimiento : true;

    const createdId = await this.db.transaction(async (manager) => {
      // Bloqueo FOR UPDATE sobre `negocios.SIGUIENTE_EQUIPO_SEQ` para código QR limpio sin colisión
      const [negocioRow] = await manager.query<
        Array<{ siguienteEquipoSeq: number | null }>
      >(
        `SELECT SIGUIENTE_EQUIPO_SEQ AS siguienteEquipoSeq
         FROM negocios
         WHERE ID = ? AND IS_ACTIVE = 1
         LIMIT 1
         FOR UPDATE`,
        [negocioId],
      );

      if (!negocioRow) {
        throw new NotFoundException('Negocio no encontrado.');
      }

      const seq = Number(negocioRow.siguienteEquipoSeq ?? 1);
      const prefix = resolveCategoryPrefix(categoria);
      let codigoQr = dto.codigoQr?.trim().toUpperCase() || '';

      if (!codigoQr) {
        codigoQr = `${prefix}-${String(seq).padStart(3, '0')}`;
        await manager.query(
          `UPDATE negocios
           SET SIGUIENTE_EQUIPO_SEQ = ?, MODIFIED_BY = ?
           WHERE ID = ?`,
          [seq + 1, actorUserId, negocioId],
        );
      } else {
        const dup = await manager.findOne(EquipoEntity, {
          where: { negocioId, codigoQr, isActive: 1 },
        });
        if (dup) {
          throw new ConflictException(
            `Ya existe una unidad activa con el código QR "${codigoQr}".`,
          );
        }
        // Si vino código manual y era mayor o igual al correlativo, avanzamos SIGUIENTE_EQUIPO_SEQ
        await manager.query(
          `UPDATE negocios
           SET SIGUIENTE_EQUIPO_SEQ = GREATEST(COALESCE(SIGUIENTE_EQUIPO_SEQ, 1), ?),
               MODIFIED_BY = ?
           WHERE ID = ?`,
          [seq + 1, actorUserId, negocioId],
        );
      }

      // Token público URL-safe único e impredecible para la ficha /q/:token
      let publicToken = randomBytes(9).toString('base64url');
      for (let i = 0; i < 4; i++) {
        const exists = await manager.findOne(EquipoEntity, {
          where: { publicToken },
        });
        if (!exists) break;
        publicToken = randomBytes(9).toString('base64url');
      }

      const clienteNombre =
        estadoOperativo === 'EN_BODEGA'
          ? null
          : dto.clienteNombre?.trim() || null;
      const clienteTelefono =
        estadoOperativo === 'EN_BODEGA'
          ? null
          : dto.clienteTelefono?.trim() || null;

      let clienteId: number | null = dto.clienteId ?? null;
      if (!clienteId && clienteNombre) {
        const foundClient = await manager.findOne(ClienteEntity, {
          where: { negocioId, nombre: clienteNombre, isActive: 1 },
        });
        if (foundClient) {
          clienteId = Number(foundClient.id);
        }
      }

      const fechaHoy = dto.ultimaRevision || todayIsoDate();
      const proximoVenc =
        controlaVenc && dto.proximoVencimiento ? dto.proximoVencimiento : null;
      const ubicacion =
        dto.ubicacion?.trim() ||
        (estadoOperativo === 'EN_BODEGA' ? 'Bodega principal' : null);

      const savedEquipo = await manager.save(
        EquipoEntity,
        manager.create(EquipoEntity, {
          negocioId,
          clienteId,
          catalogoItemId: dto.catalogoItemId ?? null,
          codigoQr,
          publicToken,
          categoria,
          nombre: dto.nombre.trim(),
          marca: dto.marca?.trim() || null,
          serie: dto.serie?.trim() || null,
          numeroPlaca: dto.numeroPlaca?.trim() || null,
          fechaFabricacion: dto.fechaFabricacion || null,
          capacidad: dto.capacidad?.trim() || null,
          propiedad: dto.propiedad?.trim() || 'PROPIO',
          estadoOperativo,
          clienteNombre,
          clienteTelefono,
          ubicacion,
          controlaVencimiento: controlaVenc ? 1 : 0,
          ultimaRevision: fechaHoy,
          proximoVencimiento: proximoVenc,
          proximaAccion: controlaVenc
            ? dto.proximaAccion?.trim() || null
            : null,
          pruebaHidrostatica: dto.pruebaHidrostatica || null,
          datosExtra: dto.datosExtra
            ? serializeJsonRecord(dto.datosExtra)
            : null,
          notas: dto.notas?.trim() || null,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );

      const equipoId = Number(savedEquipo.id);

      await manager.save(
        EquipoHistorialEntity,
        manager.create(EquipoHistorialEntity, {
          negocioId,
          equipoId,
          cotizacionId: null,
          tipoEvento: 'Registro inicial',
          estadoOperativoAnterior: null,
          estadoOperativoResultante: estadoOperativo,
          clienteNombreResultante: clienteNombre,
          ubicacionResultante: ubicacion,
          fechaEvento: fechaHoy,
          proximoVencimientoResultante: proximoVenc,
          tecnicoNombre: tenant.nombreMostrado,
          nota: 'Unidad incorporada al control con etiqueta QR.',
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );

      return equipoId;
    });

    return this.obtenerEquipo(negocioId, createdId);
  }

  async actualizarEquipo(
    tenant: AuthTenant,
    actorUserId: number,
    equipoId: number,
    dto: UpdateEquipoDto,
  ) {
    const repo = this.db.getRepository(EquipoEntity);
    const eq = await repo.findOne({
      where: { id: equipoId, negocioId: tenant.negocioId, isActive: 1 },
    });
    if (!eq) {
      throw new NotFoundException('Unidad QR no encontrada.');
    }

    if (dto.categoria !== undefined && dto.categoria.trim())
      eq.categoria = dto.categoria.trim();
    if (dto.codigoQr !== undefined && dto.codigoQr.trim()) {
      const nextCode = dto.codigoQr.trim().toUpperCase();
      if (nextCode !== eq.codigoQr) {
        const dup = await repo.findOne({
          where: {
            negocioId: tenant.negocioId,
            codigoQr: nextCode,
            isActive: 1,
          },
        });
        if (dup && Number(dup.id) !== equipoId) {
          throw new ConflictException(
            `Ya existe una unidad activa con el código QR "${nextCode}".`,
          );
        }
        eq.codigoQr = nextCode;
      }
    }
    if (dto.nombre !== undefined && dto.nombre.trim())
      eq.nombre = dto.nombre.trim();
    if (dto.marca !== undefined) eq.marca = dto.marca.trim() || null;
    if (dto.serie !== undefined) eq.serie = dto.serie.trim() || null;
    if (dto.numeroPlaca !== undefined)
      eq.numeroPlaca = dto.numeroPlaca.trim() || null;
    if (dto.fechaFabricacion !== undefined)
      eq.fechaFabricacion = dto.fechaFabricacion || null;
    if (dto.capacidad !== undefined)
      eq.capacidad = dto.capacidad.trim() || null;
    if (dto.propiedad !== undefined)
      eq.propiedad = dto.propiedad.trim() || 'PROPIO';
    if (dto.estadoOperativo !== undefined)
      eq.estadoOperativo = dto.estadoOperativo;
    if (dto.clienteId !== undefined) eq.clienteId = dto.clienteId ?? null;
    if (dto.clienteNombre !== undefined)
      eq.clienteNombre = dto.clienteNombre.trim() || null;
    if (dto.clienteTelefono !== undefined)
      eq.clienteTelefono = dto.clienteTelefono.trim() || null;
    if (dto.ubicacion !== undefined)
      eq.ubicacion = dto.ubicacion.trim() || null;
    if (dto.controlaVencimiento !== undefined) {
      eq.controlaVencimiento = dto.controlaVencimiento ? 1 : 0;
      if (!dto.controlaVencimiento) {
        eq.proximoVencimiento = null;
        eq.proximaAccion = null;
      }
    }
    if (dto.ultimaRevision !== undefined)
      eq.ultimaRevision = dto.ultimaRevision || null;
    if (dto.proximoVencimiento !== undefined)
      eq.proximoVencimiento = dto.proximoVencimiento || null;
    if (dto.proximaAccion !== undefined)
      eq.proximaAccion = dto.proximaAccion.trim() || null;
    if (dto.pruebaHidrostatica !== undefined)
      eq.pruebaHidrostatica = dto.pruebaHidrostatica || null;
    if (dto.datosExtra !== undefined)
      eq.datosExtra = serializeJsonRecord(dto.datosExtra);
    if (dto.notas !== undefined) eq.notas = dto.notas.trim() || null;

    eq.modifiedBy = actorUserId;
    await repo.save(eq);

    return this.obtenerEquipo(tenant.negocioId, equipoId);
  }

  async registrarEventoEquipo(
    tenant: AuthTenant,
    actorUserId: number,
    equipoId: number,
    dto: CreateEquipoEventoDto,
  ) {
    const negocioId = tenant.negocioId;

    await this.db.transaction(async (manager) => {
      const eq = await manager.findOne(EquipoEntity, {
        where: { id: equipoId, negocioId, isActive: 1 },
      });
      if (!eq) {
        throw new NotFoundException('Unidad QR no encontrada.');
      }

      const estadoAnterior = eq.estadoOperativo;
      const estadoNuevo = dto.estadoOperativo || eq.estadoOperativo || 'EN_BODEGA';
      const fechaEvento = dto.fecha || todayIsoDate();

      const clienteNombreResultante =
        estadoNuevo === 'EN_BODEGA'
          ? null
          : dto.clienteNombre !== undefined
            ? dto.clienteNombre.trim() || null
            : eq.clienteNombre;

      const ubicacionResultante =
        dto.ubicacion !== undefined
          ? dto.ubicacion.trim() || eq.ubicacion
          : eq.ubicacion;

      const proximoVencResultante =
        dto.proximoVencimiento !== undefined
          ? dto.proximoVencimiento || null
          : eq.proximoVencimiento;

      eq.estadoOperativo = estadoNuevo;
      eq.clienteNombre = clienteNombreResultante;
      if (dto.clienteTelefono !== undefined) {
        eq.clienteTelefono =
          estadoNuevo === 'EN_BODEGA'
            ? null
            : dto.clienteTelefono.trim() || null;
      }
      eq.ubicacion = ubicacionResultante;
      eq.ultimaRevision = fechaEvento;
      eq.proximoVencimiento = proximoVencResultante;
      if (proximoVencResultante) {
        eq.controlaVencimiento = 1;
      }
      eq.modifiedBy = actorUserId;

      await manager.save(EquipoEntity, eq);

      await manager.save(
        EquipoHistorialEntity,
        manager.create(EquipoHistorialEntity, {
          negocioId,
          equipoId,
          cotizacionId: dto.cotizacionId ?? null,
          tipoEvento: dto.tipo.trim(),
          estadoOperativoAnterior: estadoAnterior,
          estadoOperativoResultante: estadoNuevo,
          clienteNombreResultante,
          ubicacionResultante,
          fechaEvento,
          proximoVencimientoResultante: proximoVencResultante,
          tecnicoNombre: dto.tecnico?.trim() || tenant.nombreMostrado,
          nota: dto.nota?.trim() || `${dto.tipo.trim()} registrada.`,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );
    });

    return this.obtenerEquipo(negocioId, equipoId);
  }

  async actualizarEventoEquipo(
    tenant: AuthTenant,
    actorUserId: number,
    equipoId: number,
    eventoId: number,
    dto: UpdateEquipoEventoDto,
  ) {
    const repo = this.db.getRepository(EquipoHistorialEntity);
    const ev = await repo.findOne({
      where: {
        id: eventoId,
        equipoId,
        negocioId: tenant.negocioId,
        isActive: 1,
      },
    });
    if (!ev) {
      throw new NotFoundException('Registro de historial no encontrado.');
    }

    if (dto.tipo !== undefined && dto.tipo.trim()) {
      ev.tipoEvento = dto.tipo.trim();
    }
    if (dto.fecha !== undefined) {
      ev.fechaEvento = dto.fecha || null;
    }
    if (dto.proximoVencimiento !== undefined) {
      ev.proximoVencimientoResultante = dto.proximoVencimiento || null;
    }
    if (dto.tecnico !== undefined) {
      ev.tecnicoNombre = dto.tecnico.trim() || null;
    }
    if (dto.nota !== undefined) {
      ev.nota = dto.nota.trim() || null;
    }
    ev.modifiedBy = actorUserId;
    await repo.save(ev);

    return this.obtenerEquipo(tenant.negocioId, equipoId);
  }

  async eliminarEventoEquipo(
    tenant: AuthTenant,
    actorUserId: number,
    equipoId: number,
    eventoId: number,
  ) {
    const repo = this.db.getRepository(EquipoHistorialEntity);
    const ev = await repo.findOne({
      where: {
        id: eventoId,
        equipoId,
        negocioId: tenant.negocioId,
        isActive: 1,
      },
    });
    if (!ev) {
      throw new NotFoundException('Registro de historial no encontrado.');
    }
    ev.isActive = 0;
    ev.modifiedBy = actorUserId;
    await repo.save(ev);
    return this.obtenerEquipo(tenant.negocioId, equipoId);
  }

  async eliminarEquipo(
    negocioId: number,
    actorUserId: number,
    equipoId: number,
  ) {
    const repo = this.db.getRepository(EquipoEntity);
    const eq = await repo.findOne({
      where: { id: equipoId, negocioId, isActive: 1 },
    });
    if (!eq) {
      throw new NotFoundException('Unidad QR no encontrada.');
    }
    eq.isActive = 0;
    eq.modifiedBy = actorUserId;
    await repo.save(eq);
    return { ok: true };
  }

  // ===========================================================================
  // 3. FICHA PÚBLICA ESCANEABLE POR QR (/public/equipos/:token)
  // ===========================================================================

  async obtenerFichaPublicaQr(tokenOrCode: string) {
    const clean = decodeURIComponent(tokenOrCode || '').trim();
    if (!clean) {
      throw new NotFoundException('Ficha QR no encontrada.');
    }

    const eqRepo = this.db.getRepository(EquipoEntity);
    let eq = await eqRepo.findOne({
      where: { publicToken: clean, isActive: 1 },
    });

    // Fallback secundario por CODIGO_QR solo si coincide con un único equipo activo
    if (!eq) {
      const matches = await eqRepo.find({
        where: { codigoQr: clean.toUpperCase(), isActive: 1 },
        take: 2,
      });
      if (matches.length === 1) {
        eq = matches[0];
      }
    }

    if (!eq || !eq.negocioId) {
      throw new NotFoundException(
        'No encontramos ninguna ficha activa asociada a este código QR.',
      );
    }

    const negocio = await this.db.getRepository(NegocioEntity).findOne({
      where: { id: Number(eq.negocioId), isActive: 1 },
    });
    if (!negocio) {
      throw new NotFoundException('El proveedor de este equipo no está disponible.');
    }

    const historial = await this.db
      .getRepository(EquipoHistorialEntity)
      .find({
        where: {
          negocioId: Number(eq.negocioId),
          equipoId: Number(eq.id),
          isActive: 1,
        },
        order: { fechaEvento: 'DESC', id: 'DESC' },
        take: 20,
      });

    return {
      negocio: {
        nombre: negocio.nombre ?? 'Proveedor Salcot',
        telefonoWhatsapp: negocio.telefonoWhatsapp ?? '',
        correo: negocio.correo ?? '',
        logoUrl: negocio.logoUrl ?? '',
      },
      equipo: {
        codigoQr: eq.codigoQr ?? '',
        publicToken: eq.publicToken ?? '',
        categoria: eq.categoria ?? 'EQUIPO',
        nombre: eq.nombre ?? '',
        marca: eq.marca ?? '',
        serie: eq.serie ?? '',
        numeroPlaca: eq.numeroPlaca ?? '',
        fechaFabricacion: eq.fechaFabricacion ?? '',
        capacidad: eq.capacidad ?? '',
        propiedad: eq.propiedad ?? '',
        estadoOperativo: eq.estadoOperativo ?? 'EN_BODEGA',
        clienteNombre: eq.clienteNombre ?? '',
        ubicacion: eq.ubicacion ?? '',
        controlaVencimiento: Boolean(eq.controlaVencimiento),
        ultimaRevision: eq.ultimaRevision ?? '',
        proximoVencimiento: eq.proximoVencimiento ?? '',
        proximaAccion: eq.proximaAccion ?? '',
        pruebaHidrostatica: eq.pruebaHidrostatica ?? '',
        historial: historial.map((h) => ({
          id: Number(h.id),
          fecha: h.fechaEvento ?? '',
          tipo: h.tipoEvento ?? '',
          tecnico: h.tecnicoNombre ?? '',
          nota: h.nota ?? '',
        })),
      },
    };
  }

  // ===========================================================================
  // SERIALIZADORES
  // ===========================================================================

  private serializeCatalogoItem(
    item: CatalogoItemEntity,
    movimientos: InventarioMovimientoEntity[],
  ) {
    const esServicio = item.tipo === 'SERVICIO';
    const controlaStock = !esServicio && Boolean(item.controlaStock);

    return {
      id: Number(item.id),
      negocioId: item.negocioId ? Number(item.negocioId) : null,
      tipo: esServicio ? 'SERVICIO' : 'PRODUCTO',
      sku: item.sku ?? '',
      categoria: item.categoria ?? (esServicio ? 'Servicios' : 'General'),
      nombre: item.nombre ?? '',
      descripcion: item.descripcion ?? '',
      unidad: item.unidad ?? (esServicio ? 'servicio' : 'unidad'),
      precioVenta: roundMoney(Number(item.precioVenta ?? 0)),
      costo: roundMoney(Number(item.costo ?? 0)),
      controlaStock,
      stockActual: controlaStock ? Number(item.stockActual ?? 0) : null,
      stockMinimo: controlaStock ? Number(item.stockMinimo ?? 0) : null,
      ubicacion: item.ubicacion ?? '',
      notas: item.notas ?? '',
      movimientos: movimientos.map((m) => ({
        id: Number(m.id),
        fecha: m.fechaMovimiento ?? todayIsoDate(),
        tipo: m.tipo ?? 'ENTRADA',
        cantidad: Number(m.cantidad ?? 0),
        stockAnterior: Number(m.stockAnterior ?? 0),
        stockResultante: Number(m.stockResultante ?? 0),
        motivo: m.motivo ?? '',
        nota: m.nota ?? '',
      })),
      dateCreated: item.dateCreated,
    };
  }

  private serializeEquipo(
    eq: EquipoEntity,
    historial: EquipoHistorialEntity[],
  ) {
    return {
      id: Number(eq.id),
      negocioId: eq.negocioId ? Number(eq.negocioId) : null,
      clienteId: eq.clienteId ? Number(eq.clienteId) : null,
      catalogoItemId: eq.catalogoItemId ? Number(eq.catalogoItemId) : null,
      codigoQr: eq.codigoQr ?? '',
      publicToken: eq.publicToken ?? '',
      categoria: eq.categoria ?? 'EQUIPO',
      nombre: eq.nombre ?? '',
      marca: eq.marca ?? '',
      serie: eq.serie ?? '',
      numeroPlaca: eq.numeroPlaca ?? '',
      fechaFabricacion: eq.fechaFabricacion ?? '',
      capacidad: eq.capacidad ?? '',
      propiedad: eq.propiedad ?? 'PROPIO',
      estadoOperativo: eq.estadoOperativo ?? 'EN_BODEGA',
      clienteNombre: eq.clienteNombre ?? '',
      clienteTelefono: eq.clienteTelefono ?? '',
      ubicacion: eq.ubicacion ?? '',
      controlaVencimiento: Boolean(eq.controlaVencimiento),
      ultimaRevision: eq.ultimaRevision ?? '',
      proximoVencimiento: eq.proximoVencimiento ?? '',
      proximaAccion: eq.proximaAccion ?? '',
      pruebaHidrostatica: eq.pruebaHidrostatica ?? '',
      datosExtra: parseJsonRecord(eq.datosExtra),
      notas: eq.notas ?? '',
      historial: historial.map((h) => ({
        id: Number(h.id),
        fecha: h.fechaEvento ?? '',
        tipo: h.tipoEvento ?? '',
        estadoAnterior: h.estadoOperativoAnterior ?? '',
        estadoResultante: h.estadoOperativoResultante ?? '',
        clienteNombre: h.clienteNombreResultante ?? '',
        ubicacion: h.ubicacionResultante ?? '',
        proximoVencimiento: h.proximoVencimientoResultante ?? '',
        tecnico: h.tecnicoNombre ?? '',
        nota: h.nota ?? '',
      })),
      dateCreated: eq.dateCreated,
    };
  }
}
