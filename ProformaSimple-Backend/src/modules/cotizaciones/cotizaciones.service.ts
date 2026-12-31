import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AuthTenant } from '../../common/auth-request';
import {
  formatConsecutivo,
  roundMoney,
  todayIsoDate,
} from '../../common/utils/money.util';
import {
  normalizePdfTemplate,
  parseJsonRecord,
  serializeJsonRecord,
} from '../../common/utils/template.util';
import { ClienteEntity } from '../clientes/entity/cliente.entity';
import { PlantillaEntity } from '../plantillas/entity/plantilla.entity';
import { PlantillasService } from '../plantillas/plantillas.service';
import { SuscripcionesService } from '../suscripciones/suscripciones.service';
import {
  CreateAbonoDto,
  CreateCotizacionDto,
  UpdateCotizacionDto,
  UpdateEstadoCotizacionDto,
} from './dto/cotizacion.dto';
import { AbonoEntity } from './entity/abono.entity';
import { CotizacionItemEntity } from './entity/cotizacion-item.entity';
import { CotizacionMetadatosEntity } from './entity/cotizacion-metadatos.entity';
import { CotizacionEntity } from './entity/cotizacion.entity';

function isCotizacionVencida(
  fechaEmision?: string | null,
  validezDias?: number | null,
): boolean {
  if (!fechaEmision || !validezDias || validezDias <= 0) return false;
  const clean = String(fechaEmision).slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return false;
  const exp = new Date(Date.UTC(y, m - 1, d + Number(validezDias)));
  const expIso = exp.toISOString().slice(0, 10);
  return todayIsoDate() > expIso;
}

@Injectable()
export class CotizacionesService {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly suscripciones: SuscripcionesService,
    private readonly plantillas: PlantillasService,
  ) {}

  private assertCanAccessQuote(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacion: CotizacionEntity | null,
  ): asserts cotizacion is CotizacionEntity {
    if (!cotizacion || Number(cotizacion.negocioId) !== tenant.negocioId) {
      throw new NotFoundException('Cotización no encontrada.');
    }
    // Regla R2: El rol TECNICO solo visualiza y opera las cotizaciones creadas por él mismo
    if (
      tenant.rol === 'TECNICO' &&
      Number(cotizacion.createdBy ?? cotizacion.usuarioId) !== actorUserId
    ) {
      throw new NotFoundException('Cotización no encontrada.');
    }
  }

  private async obtenerMapaCreadores(
    negocioId: number,
    creatorIds: number[],
  ): Promise<Map<number, string>> {
    const unique = [
      ...new Set(creatorIds.filter((id) => Number.isFinite(id) && id > 0)),
    ];
    if (unique.length === 0) return new Map();

    const rows = await this.db.query<
      Array<{
        usuarioId: number;
        nombreMostrado: string | null;
        nombreUsuario: string | null;
        correo: string | null;
      }>
    >(
      `SELECT u.ID AS usuarioId,
              nm.NOMBRE_MOSTRADO AS nombreMostrado,
              u.NOMBRE AS nombreUsuario,
              u.CORREO AS correo
       FROM usuarios u
       LEFT JOIN negocio_miembros nm
         ON nm.USUARIO_ID = u.ID AND nm.NEGOCIO_ID = ?
       WHERE u.ID IN (${unique.map(() => '?').join(',')})`,
      [negocioId, ...unique],
    );

    return new Map(
      rows.map((r) => [
        Number(r.usuarioId),
        r.nombreMostrado?.trim() ||
          r.nombreUsuario?.trim() ||
          (r.correo || 'Miembro').split('@')[0],
      ]),
    );
  }

  async obtenerResumen(tenant: AuthTenant, actorUserId: number) {
    const soloPropias = tenant.rol === 'TECNICO';
    const extraClause = soloPropias ? ' AND CREATED_BY = ?' : '';
    const params = soloPropias
      ? [tenant.negocioId, actorUserId]
      : [tenant.negocioId];

    const [porCobrarRow] = await this.db.query<
      Array<{ total: string | number; cantidad: string | number }>
    >(
      `SELECT COALESCE(SUM(SALDO_PENDIENTE), 0) AS total, COUNT(*) AS cantidad
       FROM cotizaciones
       WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1 AND ESTADO = 'APROBADA'${extraClause}`,
      params,
    );

    const [pendienteRow] = await this.db.query<
      Array<{ total: string | number; cantidad: string | number }>
    >(
      `SELECT COALESCE(SUM(TOTAL), 0) AS total, COUNT(*) AS cantidad
       FROM cotizaciones
       WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1 AND ESTADO = 'PENDIENTE'${extraClause}`,
      params,
    );

    const [pagadoRow] = await this.db.query<
      Array<{ total: string | number; cantidad: string | number }>
    >(
      `SELECT COALESCE(SUM(TOTAL_ABONADO), 0) AS total, COUNT(*) AS cantidad
       FROM cotizaciones
       WHERE NEGOCIO_ID = ? AND IS_ACTIVE = 1 AND ESTADO = 'PAGADA'${extraClause}`,
      params,
    );

    const suscripcion = await this.suscripciones.obtenerEstado(
      tenant.negocioId,
      actorUserId,
    );

    return {
      totalPorCobrar: roundMoney(Number(porCobrarRow?.total ?? 0)),
      cantidadConSaldo: Number(porCobrarRow?.cantidad ?? 0),
      cotizadoPendiente: roundMoney(Number(pendienteRow?.total ?? 0)),
      cantidadPendientes: Number(pendienteRow?.cantidad ?? 0),
      totalPagado: roundMoney(Number(pagadoRow?.total ?? 0)),
      cantidadPagadas: Number(pagadoRow?.cantidad ?? 0),
      suscripcion,
    };
  }

  async listar(
    tenant: AuthTenant,
    actorUserId: number,
    filtro?: string,
    q?: string,
    creadoPorFilter?: number,
  ) {
    const qb = this.db
      .getRepository(CotizacionEntity)
      .createQueryBuilder('c')
      .where('c.negocioId = :negocioId', { negocioId: tenant.negocioId })
      .andWhere('c.isActive = 1');

    if (tenant.rol === 'TECNICO') {
      qb.andWhere('c.createdBy = :actorUserId', { actorUserId });
    } else if (creadoPorFilter && creadoPorFilter > 0) {
      qb.andWhere('c.createdBy = :creadoPorFilter', { creadoPorFilter });
    }

    const normalizedFilter = (filtro || 'todos').toLowerCase();
    if (normalizedFilter === 'pendientes') {
      qb.andWhere('c.estado = :estado', { estado: 'PENDIENTE' });
    } else if (normalizedFilter === 'saldos') {
      qb.andWhere('c.estado IN (:...estados)', {
        estados: ['APROBADA', 'PAGADA'],
      });
    } else if (normalizedFilter === 'con_saldo') {
      qb.andWhere('c.estado = :estado', { estado: 'APROBADA' });
      qb.andWhere('c.saldoPendiente > 0');
    } else if (normalizedFilter === 'pagados') {
      qb.andWhere('c.estado = :estado', { estado: 'PAGADA' });
    } else if (normalizedFilter === 'rechazadas') {
      qb.andWhere('c.estado = :estado', { estado: 'RECHAZADA' });
    }

    if (q?.trim()) {
      const clean = q.trim();
      const term = `%${clean}%`;
      const numericSearch = Number(clean.replace(/^#/, ''));
      if (Number.isInteger(numericSearch) && numericSearch > 0) {
        qb.andWhere(
          '(c.clienteNombre LIKE :term OR c.clienteTelefono LIKE :term OR c.consecutivo = :num)',
          { term, num: numericSearch },
        );
      } else {
        qb.andWhere(
          '(c.clienteNombre LIKE :term OR c.clienteTelefono LIKE :term)',
          { term },
        );
      }
    }

    const rows = await qb
      .orderBy('c.consecutivo', 'DESC')
      .addOrderBy('c.id', 'DESC')
      .getMany();

    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((r) => Number(r.id));
    const creatorIds = rows.map((r) => Number(r.createdBy ?? r.usuarioId ?? 0));

    const [abonoCounts, metadatosRows, plantillasMap, creadoresMap] =
      await Promise.all([
        this.db.query<
          Array<{ cotizacionId: string | number; total: string | number }>
        >(
          `SELECT COTIZACION_ID AS cotizacionId, COUNT(*) AS total
           FROM abonos
           WHERE IS_ACTIVE = 1 AND COTIZACION_ID IN (${ids.map(() => '?').join(',')})
           GROUP BY COTIZACION_ID`,
          ids,
        ),
        this.db
          .getRepository(CotizacionMetadatosEntity)
          .createQueryBuilder('m')
          .where('m.isActive = 1')
          .andWhere('m.cotizacionId IN (:...ids)', { ids })
          .getMany(),
        this.plantillas.obtenerMapaPorIds(
          rows.map((r) => Number(r.plantillaId ?? 0)),
        ),
        this.obtenerMapaCreadores(tenant.negocioId, creatorIds),
      ]);

    const abonoMap = new Map(
      abonoCounts.map((r) => [Number(r.cotizacionId), Number(r.total)]),
    );
    const metaMap = new Map(
      metadatosRows.map((m) => [Number(m.cotizacionId), m]),
    );

    return rows.map((row) => {
      const creatorId = Number(row.createdBy ?? row.usuarioId ?? 0);
      return this.serializeSummary(
        row,
        abonoMap.get(Number(row.id)) ?? 0,
        metaMap.get(Number(row.id)) ?? null,
        row.plantillaId
          ? plantillasMap.get(Number(row.plantillaId)) ?? null
          : null,
        creadoresMap.get(creatorId) ?? null,
      );
    });
  }

  async obtenerDetalle(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacionId: number,
  ) {
    const cotizacion = await this.db.getRepository(CotizacionEntity).findOne({
      where: { id: cotizacionId, negocioId: tenant.negocioId, isActive: 1 },
    });
    this.assertCanAccessQuote(tenant, actorUserId, cotizacion);

    const creatorId = Number(cotizacion.createdBy ?? cotizacion.usuarioId ?? 0);

    const [items, abonos, metadatos, plantilla, creadoresMap] =
      await Promise.all([
        this.db.getRepository(CotizacionItemEntity).find({
          where: { cotizacionId: Number(cotizacion.id), isActive: 1 },
          order: { orden: 'ASC', id: 'ASC' },
        }),
        this.db.getRepository(AbonoEntity).find({
          where: { cotizacionId: Number(cotizacion.id), isActive: 1 },
          order: { fechaPago: 'ASC', id: 'ASC' },
        }),
        this.db.getRepository(CotizacionMetadatosEntity).findOne({
          where: { cotizacionId: Number(cotizacion.id), isActive: 1 },
        }),
        cotizacion.plantillaId
          ? this.plantillas.obtenerPorId(Number(cotizacion.plantillaId))
          : Promise.resolve(null),
        this.obtenerMapaCreadores(tenant.negocioId, [creatorId]),
      ]);

    return {
      ...this.serializeSummary(
        cotizacion,
        abonos.length,
        metadatos,
        plantilla,
        creadoresMap.get(creatorId) ?? null,
      ),
      items: items.map((item) => ({
        id: Number(item.id),
        catalogoItemId: item.catalogoItemId
          ? Number(item.catalogoItemId)
          : null,
        equipoId: item.equipoId ? Number(item.equipoId) : null,
        orden: Number(item.orden ?? 1),
        descripcion: item.descripcion ?? '',
        unidad: item.unidad ?? '',
        cantidad: Number(item.cantidad ?? 1),
        precioUnitario: roundMoney(
          Number(item.precioUnitario ?? item.monto ?? 0),
        ),
        monto: roundMoney(Number(item.monto ?? 0)),
      })),
      abonos: abonos.map((abono) => ({
        id: Number(abono.id),
        cotizacionId: Number(abono.cotizacionId),
        monto: roundMoney(Number(abono.monto ?? 0)),
        metodoPago: abono.metodoPago ?? 'EFECTIVO',
        fechaPago: abono.fechaPago ?? todayIsoDate(),
        referencia: abono.referencia ?? '',
        nota: abono.nota ?? '',
        createdBy: abono.createdBy ? Number(abono.createdBy) : null,
        dateCreated: abono.dateCreated,
      })),
    };
  }

  async crear(
    tenant: AuthTenant,
    actorUserId: number,
    dto: CreateCotizacionDto,
  ) {
    const negocioId = tenant.negocioId;
    const estadoPlan = await this.suscripciones.obtenerEstado(
      negocioId,
      actorUserId,
    );
    if (!estadoPlan.puedeCrearDocumento) {
      throw new ForbiddenException(
        `Alcanzaste el límite de ${estadoPlan.limiteDocumentosMes} documentos este mes en tu Plan Gratis. Pasa a Plan Pro para documentos ilimitados.`,
      );
    }

    const items = dto.items.map((item) => {
      const cantidad = item.cantidad ?? 1;
      const precioUnitario = item.precioUnitario ?? roundMoney(item.monto ?? 0);
      return {
        catalogoItemId: item.catalogoItemId ?? null,
        equipoId: item.equipoId ?? null,
        descripcion: item.descripcion.trim(),
        unidad: item.unidad?.trim() || null,
        cantidad,
        precioUnitario,
        monto: roundMoney(cantidad * precioUnitario),
      };
    });
    const subtotal = roundMoney(
      items.reduce((acc, item) => acc + item.monto, 0),
    );
    if (subtotal <= 0) {
      throw new BadRequestException(
        'El monto total de las líneas debe ser mayor a 0.',
      );
    }

    const plantillaOverride =
      dto.plantillaId !== undefined || dto.plantillaPdf !== undefined
        ? await this.plantillas.resolverParaNegocio(
            negocioId,
            actorUserId,
            { plantillaId: dto.plantillaId, codigo: dto.plantillaPdf },
            true,
          )
        : null;

    const createdId = await this.db.transaction(async (manager) => {
      // Consecutivo único por NEGOCIO_ID con bloqueo FOR UPDATE
      const [negocioRow] = await manager.query<
        Array<{
          id: number;
          plantillaId: number | null;
          siguienteConsecutivo: number | null;
          impuestoNombre: string | null;
          impuestoPorcentaje: string | number | null;
          aplicaImpuestoDefecto: number | null;
          validezDiasDefecto: number | null;
          vendedorDefecto: string | null;
          notaLegalDefecto: string | null;
          plantillaConfig: string | null;
        }>
      >(
        `SELECT ID AS id,
                PLANTILLA_ID AS plantillaId,
                SIGUIENTE_CONSECUTIVO AS siguienteConsecutivo,
                IMPUESTO_NOMBRE AS impuestoNombre,
                IMPUESTO_PORCENTAJE AS impuestoPorcentaje,
                APLICA_IMPUESTO_DEFECTO AS aplicaImpuestoDefecto,
                VALIDEZ_DIAS_DEFECTO AS validezDiasDefecto,
                VENDEDOR_DEFECTO AS vendedorDefecto,
                NOTA_LEGAL_DEFECTO AS notaLegalDefecto,
                PLANTILLA_CONFIG AS plantillaConfig
         FROM negocios
         WHERE ID = ? AND IS_ACTIVE = 1
         LIMIT 1
         FOR UPDATE`,
        [negocioId],
      );

      if (!negocioRow) {
        throw new NotFoundException('Negocio no encontrado.');
      }

      const consecutivo = Number(negocioRow.siguienteConsecutivo ?? 1);
      const negocioPlantillaId: number | null = negocioRow.plantillaId
        ? Number(negocioRow.plantillaId)
        : null;

      await manager.query(
        `UPDATE negocios
         SET SIGUIENTE_CONSECUTIVO = ?, MODIFIED_BY = ?
         WHERE ID = ?`,
        [consecutivo + 1, actorUserId, negocioId],
      );

      const plantillaFinal = plantillaOverride
        ? plantillaOverride
        : await this.plantillas.resolverParaNegocio(
            negocioId,
            actorUserId,
            { plantillaId: negocioPlantillaId },
            false,
          );

      // Reutilizar o guardar cliente en el directorio maestro del negocio
      const clienteNombre = dto.clienteNombre.trim();
      const clienteCodigo = dto.clienteCodigo?.trim() || null;
      const clienteCompania = dto.clienteCompania?.trim() || null;
      const clienteDireccion = dto.clienteDireccion?.trim() || null;
      const clienteCiudad = dto.clienteCiudad?.trim() || null;
      const clienteCorreo = dto.clienteCorreo?.trim() || null;
      const clienteTelefono = dto.clienteTelefono?.trim() || null;
      let clienteId: number | null = dto.clienteId ?? null;

      const syncClientFields = async (target: ClienteEntity) => {
        let changed = false;
        if (clienteCodigo && target.codigoCliente !== clienteCodigo) {
          target.codigoCliente = clienteCodigo;
          changed = true;
        }
        if (clienteCompania && target.compania !== clienteCompania) {
          target.compania = clienteCompania;
          changed = true;
        }
        if (clienteDireccion && target.direccion !== clienteDireccion) {
          target.direccion = clienteDireccion;
          changed = true;
        }
        if (clienteCiudad && target.ciudad !== clienteCiudad) {
          target.ciudad = clienteCiudad;
          changed = true;
        }
        if (clienteCorreo && target.correo !== clienteCorreo) {
          target.correo = clienteCorreo;
          changed = true;
        }
        if (clienteTelefono && target.telefonoWhatsapp !== clienteTelefono) {
          target.telefonoWhatsapp = clienteTelefono;
          changed = true;
        }
        if (changed) {
          target.modifiedBy = actorUserId;
          await manager.save(ClienteEntity, target);
        }
      };

      if (clienteId) {
        const existente = await manager.findOne(ClienteEntity, {
          where: { id: clienteId, negocioId, isActive: 1 },
        });
        if (!existente) {
          clienteId = null;
        } else {
          await syncClientFields(existente);
        }
      }

      if (!clienteId) {
        const existentePorNombre = await manager.findOne(ClienteEntity, {
          where: { negocioId, nombre: clienteNombre, isActive: 1 },
        });
        if (existentePorNombre) {
          clienteId = Number(existentePorNombre.id);
          await syncClientFields(existentePorNombre);
        } else {
          const nuevoCliente = await manager.save(
            ClienteEntity,
            manager.create(ClienteEntity, {
              negocioId,
              usuarioId: actorUserId,
              nombre: clienteNombre,
              codigoCliente: clienteCodigo,
              compania: clienteCompania,
              direccion: clienteDireccion,
              ciudad: clienteCiudad,
              correo: clienteCorreo,
              telefonoWhatsapp: clienteTelefono,
              createdBy: actorUserId,
              modifiedBy: actorUserId,
              isActive: 1,
            }),
          );
          clienteId = Number(nuevoCliente.id);
        }
      }

      const plantillaConfig = parseJsonRecord(negocioRow.plantillaConfig);
      const vendedor =
        dto.vendedor !== undefined
          ? dto.vendedor.trim() || null
          : negocioRow.vendedorDefecto?.trim() || tenant.nombreMostrado || null;
      const ordenCompra =
        dto.ordenCompra !== undefined
          ? dto.ordenCompra.trim() || null
          : typeof plantillaConfig.ordenCompraDefecto === 'string' &&
              plantillaConfig.ordenCompraDefecto.trim()
            ? plantillaConfig.ordenCompraDefecto.trim()
            : null;
      const medioEnvio =
        dto.medioEnvio !== undefined
          ? dto.medioEnvio.trim() || null
          : typeof plantillaConfig.medioEnvioDefecto === 'string' &&
              plantillaConfig.medioEnvioDefecto.trim()
            ? plantillaConfig.medioEnvioDefecto.trim()
            : null;
      const terminos =
        dto.terminos !== undefined
          ? dto.terminos.trim() || null
          : typeof plantillaConfig.terminosDefecto === 'string' &&
              plantillaConfig.terminosDefecto.trim()
            ? plantillaConfig.terminosDefecto.trim()
            : null;
      const notaLegal =
        dto.notaLegal !== undefined
          ? dto.notaLegal.trim() || null
          : negocioRow.notaLegalDefecto?.trim() || null;

      const aplicaImpuesto =
        dto.aplicaImpuesto !== undefined
          ? dto.aplicaImpuesto
          : Boolean(negocioRow.aplicaImpuestoDefecto);

      const impuestoNombre = aplicaImpuesto
        ? dto.impuestoNombre?.trim() || negocioRow.impuestoNombre || 'IVA'
        : null;
      const impuestoPorcentaje = aplicaImpuesto
        ? roundMoney(
            dto.impuestoPorcentaje !== undefined
              ? dto.impuestoPorcentaje
              : Number(negocioRow.impuestoPorcentaje ?? 13),
          )
        : null;
      const montoImpuesto = aplicaImpuesto
        ? roundMoney((subtotal * (impuestoPorcentaje ?? 0)) / 100)
        : 0;
      const otrosMonto = roundMoney(Number(dto.otrosMonto ?? 0));
      if (otrosMonto < 0) {
        throw new BadRequestException(
          'El monto de otros cargos no puede ser negativo.',
        );
      }
      const total = roundMoney(subtotal + montoImpuesto + otrosMonto);
      if (total > 999999999999.99) {
        throw new BadRequestException(
          'El total excede el importe máximo permitido.',
        );
      }

      const adelantoMonto = roundMoney(Number(dto.adelantoMonto ?? 0));
      if (adelantoMonto < 0) {
        throw new BadRequestException('El adelanto no puede ser negativo.');
      }
      if (adelantoMonto > total) {
        throw new BadRequestException(
          'El adelanto inicial no puede superar el total de la cotización.',
        );
      }

      const saldoPendiente = roundMoney(total - adelantoMonto);
      const estadoInicial =
        adelantoMonto > 0
          ? saldoPendiente === 0
            ? 'PAGADA'
            : 'APROBADA'
          : 'PENDIENTE';

      const fechaEmision = dto.fechaEmision || todayIsoDate();
      const validezDias =
        dto.validezDias ?? Number(negocioRow.validezDiasDefecto ?? 15);

      const mergedExtra: Record<string, unknown> = {
        ...(typeof plantillaConfig.tiempoEntregaDefecto === 'string' &&
        plantillaConfig.tiempoEntregaDefecto.trim()
          ? { tiempoEntrega: plantillaConfig.tiempoEntregaDefecto.trim() }
          : {}),
        ...(typeof plantillaConfig.lugarEntregaDefecto === 'string' &&
        plantillaConfig.lugarEntregaDefecto.trim()
          ? { lugarEntrega: plantillaConfig.lugarEntregaDefecto.trim() }
          : {}),
        ...(dto.datosExtra || {}),
      };

      const savedCotizacion = await manager.save(
        CotizacionEntity,
        manager.create(CotizacionEntity, {
          negocioId,
          usuarioId: actorUserId,
          clienteId,
          plantillaId: plantillaFinal.id,
          consecutivo,
          clienteNombre,
          clienteTelefono,
          fechaEmision,
          validezDias,
          descripcionGeneral: dto.descripcionGeneral?.trim() || null,
          notasGarantia: dto.notasGarantia?.trim() || null,
          subtotal,
          aplicaImpuesto: aplicaImpuesto ? 1 : 0,
          impuestoNombre,
          impuestoPorcentaje,
          montoImpuesto,
          otrosMonto,
          total,
          totalAbonado: adelantoMonto,
          saldoPendiente,
          estado: estadoInicial,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );

      const cotizacionId = Number(savedCotizacion.id);

      await manager.save(
        CotizacionMetadatosEntity,
        manager.create(CotizacionMetadatosEntity, {
          negocioId,
          cotizacionId,
          plantillaCodigo: plantillaFinal.codigo,
          clienteCodigo,
          clienteCompania,
          clienteDireccion,
          clienteCiudad,
          clienteCorreo,
          vendedor,
          ordenCompra,
          medioEnvio,
          terminos,
          notaLegal,
          datosExtra: serializeJsonRecord(mergedExtra),
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );

      const itemEntities = items.map((item, idx) =>
        manager.create(CotizacionItemEntity, {
          negocioId,
          cotizacionId,
          orden: idx + 1,
          ...item,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );
      await manager.save(CotizacionItemEntity, itemEntities);

      if (adelantoMonto > 0) {
        await manager.save(
          AbonoEntity,
          manager.create(AbonoEntity, {
            negocioId,
            cotizacionId,
            monto: adelantoMonto,
            metodoPago: dto.adelantoMetodoPago || 'SINPE',
            fechaPago: fechaEmision,
            referencia: dto.adelantoReferencia?.trim() || null,
            nota: dto.adelantoNota?.trim() || 'Adelanto inicial',
            createdBy: actorUserId,
            modifiedBy: actorUserId,
            isActive: 1,
          }),
        );
      }

      return cotizacionId;
    });

    return this.obtenerDetalle(tenant, actorUserId, createdId);
  }

  async actualizar(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacionId: number,
    dto: UpdateCotizacionDto,
  ) {
    const items = dto.items.map((item) => {
      const cantidad = item.cantidad ?? 1;
      const precioUnitario = item.precioUnitario ?? roundMoney(item.monto ?? 0);
      return {
        catalogoItemId: item.catalogoItemId ?? null,
        equipoId: item.equipoId ?? null,
        descripcion: item.descripcion.trim(),
        unidad: item.unidad?.trim() || null,
        cantidad,
        precioUnitario,
        monto: roundMoney(cantidad * precioUnitario),
      };
    });
    const subtotal = roundMoney(
      items.reduce((acc, item) => acc + item.monto, 0),
    );
    if (subtotal <= 0) {
      throw new BadRequestException(
        'El monto total de las líneas debe ser mayor a 0.',
      );
    }

    await this.db.transaction(async (manager) => {
      const cotizacion = await manager.findOne(CotizacionEntity, {
        where: { id: cotizacionId, negocioId: tenant.negocioId, isActive: 1 },
      });
      this.assertCanAccessQuote(tenant, actorUserId, cotizacion);

      const aplicaImpuesto =
        dto.aplicaImpuesto !== undefined
          ? dto.aplicaImpuesto
          : Boolean(cotizacion.aplicaImpuesto);
      const impuestoNombre = aplicaImpuesto
        ? dto.impuestoNombre?.trim() || cotizacion.impuestoNombre || 'IVA'
        : null;
      const impuestoPorcentaje = aplicaImpuesto
        ? roundMoney(
            dto.impuestoPorcentaje !== undefined
              ? dto.impuestoPorcentaje
              : Number(cotizacion.impuestoPorcentaje ?? 13),
          )
        : null;
      const montoImpuesto = aplicaImpuesto
        ? roundMoney((subtotal * (impuestoPorcentaje ?? 0)) / 100)
        : 0;
      const otrosMonto = roundMoney(Number(dto.otrosMonto ?? 0));
      if (otrosMonto < 0) {
        throw new BadRequestException(
          'El monto de otros cargos no puede ser negativo.',
        );
      }
      const total = roundMoney(subtotal + montoImpuesto + otrosMonto);
      if (total > 999999999999.99) {
        throw new BadRequestException(
          'El total excede el importe máximo permitido.',
        );
      }

      const totalAbonado = roundMoney(Number(cotizacion.totalAbonado ?? 0));
      if (total < totalAbonado) {
        throw new BadRequestException(
          `El nuevo total (${total}) no puede ser menor al monto ya abonado (${totalAbonado}).`,
        );
      }

      const saldoPendiente = roundMoney(Math.max(0, total - totalAbonado));
      let nuevoEstado = cotizacion.estado || 'PENDIENTE';
      if (totalAbonado > 0) {
        nuevoEstado = saldoPendiente === 0 ? 'PAGADA' : 'APROBADA';
      } else if (nuevoEstado === 'PAGADA' && saldoPendiente > 0) {
        nuevoEstado = 'APROBADA';
      }

      cotizacion.clienteNombre = dto.clienteNombre.trim();
      cotizacion.clienteTelefono = dto.clienteTelefono?.trim() || null;
      if (dto.fechaEmision) cotizacion.fechaEmision = dto.fechaEmision;
      if (dto.validezDias !== undefined)
        cotizacion.validezDias = dto.validezDias;
      if (dto.descripcionGeneral !== undefined) {
        cotizacion.descripcionGeneral = dto.descripcionGeneral.trim() || null;
      }
      if (dto.notasGarantia !== undefined) {
        cotizacion.notasGarantia = dto.notasGarantia.trim() || null;
      }
      cotizacion.subtotal = subtotal;
      cotizacion.aplicaImpuesto = aplicaImpuesto ? 1 : 0;
      cotizacion.impuestoNombre = impuestoNombre;
      cotizacion.impuestoPorcentaje = impuestoPorcentaje;
      cotizacion.montoImpuesto = montoImpuesto;
      cotizacion.otrosMonto = otrosMonto;
      cotizacion.total = total;
      cotizacion.saldoPendiente = saldoPendiente;
      cotizacion.estado = nuevoEstado;
      cotizacion.modifiedBy = actorUserId;
      await manager.save(CotizacionEntity, cotizacion);

      let meta = await manager.findOne(CotizacionMetadatosEntity, {
        where: { cotizacionId, isActive: 1 },
      });
      if (!meta) {
        meta = manager.create(CotizacionMetadatosEntity, {
          negocioId: tenant.negocioId,
          cotizacionId,
          createdBy: actorUserId,
          isActive: 1,
        });
      }
      meta.negocioId = tenant.negocioId;
      if (dto.clienteCodigo !== undefined)
        meta.clienteCodigo = dto.clienteCodigo.trim() || null;
      if (dto.clienteCompania !== undefined)
        meta.clienteCompania = dto.clienteCompania.trim() || null;
      if (dto.clienteDireccion !== undefined)
        meta.clienteDireccion = dto.clienteDireccion.trim() || null;
      if (dto.clienteCiudad !== undefined)
        meta.clienteCiudad = dto.clienteCiudad.trim() || null;
      if (dto.clienteCorreo !== undefined)
        meta.clienteCorreo = dto.clienteCorreo.trim() || null;
      if (dto.vendedor !== undefined)
        meta.vendedor = dto.vendedor.trim() || null;
      if (dto.ordenCompra !== undefined)
        meta.ordenCompra = dto.ordenCompra.trim() || null;
      if (dto.medioEnvio !== undefined)
        meta.medioEnvio = dto.medioEnvio.trim() || null;
      if (dto.terminos !== undefined)
        meta.terminos = dto.terminos.trim() || null;
      if (dto.notaLegal !== undefined)
        meta.notaLegal = dto.notaLegal.trim() || null;
      if (dto.datosExtra !== undefined) {
        meta.datosExtra = serializeJsonRecord(dto.datosExtra);
      }
      meta.modifiedBy = actorUserId;
      await manager.save(CotizacionMetadatosEntity, meta);

      await manager.update(
        CotizacionItemEntity,
        { cotizacionId, isActive: 1 },
        { isActive: 0, modifiedBy: actorUserId },
      );

      const itemEntities = items.map((item, idx) =>
        manager.create(CotizacionItemEntity, {
          negocioId: tenant.negocioId,
          cotizacionId,
          orden: idx + 1,
          ...item,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );
      await manager.save(CotizacionItemEntity, itemEntities);
    });

    return this.obtenerDetalle(tenant, actorUserId, cotizacionId);
  }

  async actualizarEstado(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacionId: number,
    dto: UpdateEstadoCotizacionDto,
  ) {
    const repo = this.db.getRepository(CotizacionEntity);
    const cotizacion = await repo.findOne({
      where: { id: cotizacionId, negocioId: tenant.negocioId, isActive: 1 },
    });
    this.assertCanAccessQuote(tenant, actorUserId, cotizacion);

    if (
      cotizacion.estado === 'PAGADA' &&
      Number(cotizacion.saldoPendiente ?? 0) === 0
    ) {
      throw new BadRequestException(
        'Esta cotización ya fue pagada en su totalidad. Si hubo un error en un pago, anula el abono primero.',
      );
    }

    if (
      dto.estado === 'RECHAZADA' &&
      Number(cotizacion.totalAbonado ?? 0) > 0
    ) {
      throw new BadRequestException(
        'No puedes marcar como rechazada una cotización que ya tiene abonos activos.',
      );
    }

    if (
      dto.estado === 'APROBADA' &&
      (cotizacion.estado === 'PENDIENTE' || cotizacion.estado === 'RECHAZADA') &&
      isCotizacionVencida(cotizacion.fechaEmision, cotizacion.validezDias)
    ) {
      throw new BadRequestException(
        'Esta cotización ya superó sus días de validez y no puede aprobarse. Edita la fecha o validez para reactivarla.',
      );
    }

    cotizacion.estado = dto.estado;
    cotizacion.modifiedBy = actorUserId;
    await repo.save(cotizacion);

    return this.obtenerDetalle(tenant, actorUserId, cotizacionId);
  }

  async registrarAbono(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacionId: number,
    dto: CreateAbonoDto,
  ) {
    await this.db.transaction(async (manager) => {
      const cotizacion = await manager.findOne(CotizacionEntity, {
        where: { id: cotizacionId, negocioId: tenant.negocioId, isActive: 1 },
      });
      this.assertCanAccessQuote(tenant, actorUserId, cotizacion);

      if (cotizacion.estado === 'RECHAZADA') {
        throw new BadRequestException(
          'No se pueden registrar abonos sobre una cotización rechazada. Cámbiala a Aprobada primero.',
        );
      }
      if (cotizacion.estado === 'PENDIENTE') {
        throw new BadRequestException(
          'Aprueba primero esta cotización para activar su saldo real y registrar abonos.',
        );
      }

      const monto = roundMoney(dto.monto);
      const saldoActual = roundMoney(Number(cotizacion.saldoPendiente ?? 0));

      if (saldoActual <= 0) {
        throw new BadRequestException(
          'Esta cotización ya está cancelada en su totalidad.',
        );
      }
      if (monto <= 0) {
        throw new BadRequestException('El monto del abono debe ser mayor a 0.');
      }
      if (monto > saldoActual) {
        throw new BadRequestException(
          `El abono (${monto}) no puede superar el saldo pendiente (${saldoActual}).`,
        );
      }

      await manager.save(
        AbonoEntity,
        manager.create(AbonoEntity, {
          negocioId: tenant.negocioId,
          cotizacionId,
          monto,
          metodoPago: dto.metodoPago,
          fechaPago: dto.fechaPago || todayIsoDate(),
          referencia: dto.referencia?.trim() || null,
          nota: dto.nota?.trim() || null,
          createdBy: actorUserId,
          modifiedBy: actorUserId,
          isActive: 1,
        }),
      );

      await this.recalcularTotales(manager, cotizacion, actorUserId);
    });

    return this.obtenerDetalle(tenant, actorUserId, cotizacionId);
  }

  async anularAbono(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacionId: number,
    abonoId: number,
  ) {
    await this.db.transaction(async (manager) => {
      const cotizacion = await manager.findOne(CotizacionEntity, {
        where: { id: cotizacionId, negocioId: tenant.negocioId, isActive: 1 },
      });
      this.assertCanAccessQuote(tenant, actorUserId, cotizacion);

      const abono = await manager.findOne(AbonoEntity, {
        where: { id: abonoId, cotizacionId, isActive: 1 },
      });
      if (!abono) {
        throw new NotFoundException('Abono no encontrado.');
      }

      abono.isActive = 0;
      abono.modifiedBy = actorUserId;
      await manager.save(AbonoEntity, abono);

      await this.recalcularTotales(manager, cotizacion, actorUserId);
    });

    return this.obtenerDetalle(tenant, actorUserId, cotizacionId);
  }

  async eliminar(
    tenant: AuthTenant,
    actorUserId: number,
    cotizacionId: number,
  ) {
    const repo = this.db.getRepository(CotizacionEntity);
    const cotizacion = await repo.findOne({
      where: { id: cotizacionId, negocioId: tenant.negocioId, isActive: 1 },
    });
    this.assertCanAccessQuote(tenant, actorUserId, cotizacion);

    cotizacion.isActive = 0;
    cotizacion.modifiedBy = actorUserId;
    await repo.save(cotizacion);
    return { ok: true };
  }

  private async recalcularTotales(
    manager: EntityManager,
    cotizacion: CotizacionEntity,
    actorUserId: number,
  ) {
    const [sumRow] = await manager.query<Array<{ total: string | number }>>(
      `SELECT COALESCE(SUM(MONTO), 0) AS total
       FROM abonos
       WHERE COTIZACION_ID = ? AND IS_ACTIVE = 1`,
      [Number(cotizacion.id)],
    );

    const total = roundMoney(Number(cotizacion.total ?? 0));
    const totalAbonado = roundMoney(Number(sumRow?.total ?? 0));
    const saldoPendiente = roundMoney(Math.max(0, total - totalAbonado));

    let nuevoEstado = cotizacion.estado || 'PENDIENTE';
    if (saldoPendiente === 0 && total > 0) {
      nuevoEstado = 'PAGADA';
    } else if (totalAbonado > 0) {
      nuevoEstado = 'APROBADA';
    } else if (nuevoEstado === 'PAGADA') {
      nuevoEstado = 'APROBADA';
    }

    cotizacion.totalAbonado = totalAbonado;
    cotizacion.saldoPendiente = saldoPendiente;
    cotizacion.estado = nuevoEstado;
    cotizacion.modifiedBy = actorUserId;
    await manager.save(CotizacionEntity, cotizacion);
  }

  private serializeSummary(
    cotizacion: CotizacionEntity,
    cantidadAbonos: number,
    meta: CotizacionMetadatosEntity | null,
    plantilla: PlantillaEntity | null,
    creadoPorNombre?: string | null,
  ) {
    const consecutivo = Number(cotizacion.consecutivo ?? 0);
    const plantillaCodigo = normalizePdfTemplate(
      meta?.plantillaCodigo ?? plantilla?.codigo,
    );

    return {
      id: Number(cotizacion.id),
      negocioId: cotizacion.negocioId ? Number(cotizacion.negocioId) : null,
      clienteId: cotizacion.clienteId ? Number(cotizacion.clienteId) : null,
      plantillaId: cotizacion.plantillaId
        ? Number(cotizacion.plantillaId)
        : null,
      plantillaPdf: plantillaCodigo,
      consecutivo,
      consecutivoLabel: formatConsecutivo(consecutivo),
      clienteNombre: cotizacion.clienteNombre ?? '',
      clienteCodigo: meta?.clienteCodigo ?? '',
      clienteCompania: meta?.clienteCompania ?? '',
      clienteDireccion: meta?.clienteDireccion ?? '',
      clienteCiudad: meta?.clienteCiudad ?? '',
      clienteCorreo: meta?.clienteCorreo ?? '',
      clienteTelefono: cotizacion.clienteTelefono ?? '',
      vendedor: meta?.vendedor ?? '',
      ordenCompra: meta?.ordenCompra ?? '',
      medioEnvio: meta?.medioEnvio ?? '',
      terminos: meta?.terminos ?? '',
      fechaEmision: cotizacion.fechaEmision ?? todayIsoDate(),
      validezDias: Number(cotizacion.validezDias ?? 15),
      descripcionGeneral: cotizacion.descripcionGeneral ?? '',
      notasGarantia: cotizacion.notasGarantia ?? '',
      notaLegal: meta?.notaLegal ?? '',
      subtotal: roundMoney(Number(cotizacion.subtotal ?? 0)),
      aplicaImpuesto: Boolean(cotizacion.aplicaImpuesto),
      impuestoNombre: cotizacion.impuestoNombre ?? null,
      impuestoPorcentaje:
        cotizacion.impuestoPorcentaje !== null &&
        cotizacion.impuestoPorcentaje !== undefined
          ? Number(cotizacion.impuestoPorcentaje)
          : null,
      montoImpuesto: roundMoney(Number(cotizacion.montoImpuesto ?? 0)),
      otrosMonto: roundMoney(Number(cotizacion.otrosMonto ?? 0)),
      total: roundMoney(Number(cotizacion.total ?? 0)),
      totalAbonado: roundMoney(Number(cotizacion.totalAbonado ?? 0)),
      saldoPendiente: roundMoney(Number(cotizacion.saldoPendiente ?? 0)),
      estado: cotizacion.estado ?? 'PENDIENTE',
      datosExtra: parseJsonRecord(meta?.datosExtra),
      cantidadAbonos,
      creadoPorId: cotizacion.createdBy
        ? Number(cotizacion.createdBy)
        : cotizacion.usuarioId
          ? Number(cotizacion.usuarioId)
          : null,
      creadoPorNombre: creadoPorNombre || meta?.vendedor || '',
      dateCreated: cotizacion.dateCreated,
    };
  }

  async obtenerItemsFrecuentes(tenant: AuthTenant, userId: number) {
    const isTecnico = tenant.rol === 'TECNICO';
    const params: unknown[] = [tenant.negocioId];
    const tecnicoSql = isTecnico
      ? ' AND (c.CREATED_BY = ? OR (c.CREATED_BY IS NULL AND c.USUARIO_ID = ?))'
      : '';
    if (isTecnico) {
      params.push(userId, userId);
    }

    const rows = await this.db.query<
      Array<{
        descripcion: string;
        precioUnitario: string | number;
        catalogoItemId: number | null;
      }>
    >(
      `SELECT ci.DESCRIPCION AS descripcion,
              ci.PRECIO_UNITARIO AS precioUnitario,
              ci.CATALOGO_ITEM_ID AS catalogoItemId
       FROM cotizacion_items ci
       INNER JOIN cotizaciones c ON c.ID = ci.COTIZACION_ID AND c.IS_ACTIVE = 1
       WHERE ci.NEGOCIO_ID = ?
         AND ci.IS_ACTIVE = 1
         AND TRIM(ci.DESCRIPCION) <> ''${tecnicoSql}
       ORDER BY ci.ID DESC
       LIMIT 300`,
      params,
    );

    const unique = new Map<
      string,
      {
        descripcion: string;
        precioUnitario: number;
        catalogoItemId: number | null;
        veces: number;
      }
    >();

    for (const row of rows) {
      const desc = String(row.descripcion || '').trim();
      if (!desc) continue;
      const key = desc.toLowerCase();
      const existing = unique.get(key);
      if (existing) {
        existing.veces += 1;
      } else {
        unique.set(key, {
          descripcion: desc,
          precioUnitario: roundMoney(Number(row.precioUnitario ?? 0)),
          catalogoItemId: row.catalogoItemId ? Number(row.catalogoItemId) : null,
          veces: 1,
        });
      }
    }

    return Array.from(unique.values())
      .sort((a, b) => b.veces - a.veces)
      .slice(0, 40);
  }
}
