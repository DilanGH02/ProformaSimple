import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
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
import { NegocioEntity } from '../negocios/entity/negocio.entity';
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

@Injectable()
export class CotizacionesService {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly suscripciones: SuscripcionesService,
    private readonly plantillas: PlantillasService,
  ) {}

  async obtenerResumen(usuarioId: number) {
    const [porCobrarRow] = await this.db.query<
      Array<{ total: string | number; cantidad: string | number }>
    >(
      `SELECT COALESCE(SUM(SALDO_PENDIENTE), 0) AS total, COUNT(*) AS cantidad
       FROM cotizaciones
       WHERE USUARIO_ID = ? AND IS_ACTIVE = 1 AND ESTADO = 'APROBADA'`,
      [usuarioId],
    );

    const [pendienteRow] = await this.db.query<
      Array<{ total: string | number; cantidad: string | number }>
    >(
      `SELECT COALESCE(SUM(TOTAL), 0) AS total, COUNT(*) AS cantidad
       FROM cotizaciones
       WHERE USUARIO_ID = ? AND IS_ACTIVE = 1 AND ESTADO = 'PENDIENTE'`,
      [usuarioId],
    );

    const [pagadoRow] = await this.db.query<
      Array<{ total: string | number; cantidad: string | number }>
    >(
      `SELECT COALESCE(SUM(TOTAL_ABONADO), 0) AS total, COUNT(*) AS cantidad
       FROM cotizaciones
       WHERE USUARIO_ID = ? AND IS_ACTIVE = 1 AND ESTADO = 'PAGADA'`,
      [usuarioId],
    );

    const suscripcion = await this.suscripciones.obtenerEstado(usuarioId);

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

  async listar(usuarioId: number, filtro?: string, q?: string) {
    const qb = this.db
      .getRepository(CotizacionEntity)
      .createQueryBuilder('c')
      .where('c.usuarioId = :usuarioId', { usuarioId })
      .andWhere('c.isActive = 1');

    const normalizedFilter = (filtro || 'todos').toLowerCase();
    if (normalizedFilter === 'pendientes') {
      qb.andWhere('c.estado = :estado', { estado: 'PENDIENTE' });
    } else if (normalizedFilter === 'saldos') {
      qb.andWhere('c.estado IN (:...estados)', { estados: ['APROBADA', 'PAGADA'] });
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
    const [abonoCounts, metadatosRows, plantillasMap] = await Promise.all([
      this.db.query<Array<{ cotizacionId: string | number; total: string | number }>>(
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
    ]);

    const abonoMap = new Map(
      abonoCounts.map((r) => [Number(r.cotizacionId), Number(r.total)]),
    );
    const metaMap = new Map(
      metadatosRows.map((m) => [Number(m.cotizacionId), m]),
    );

    return rows.map((row) =>
      this.serializeSummary(
        row,
        abonoMap.get(Number(row.id)) ?? 0,
        metaMap.get(Number(row.id)) ?? null,
        row.plantillaId ? plantillasMap.get(Number(row.plantillaId)) ?? null : null,
      ),
    );
  }

  async obtenerDetalle(usuarioId: number, cotizacionId: number) {
    const cotizacion = await this.db.getRepository(CotizacionEntity).findOne({
      where: { id: cotizacionId, usuarioId, isActive: 1 },
    });
    if (!cotizacion) {
      throw new NotFoundException('Cotización no encontrada.');
    }

    const [items, abonos, metadatos, plantilla] = await Promise.all([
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
    ]);

    return {
      ...this.serializeSummary(cotizacion, abonos.length, metadatos, plantilla),
      items: items.map((item) => ({
        id: Number(item.id),
        orden: Number(item.orden ?? 1),
        descripcion: item.descripcion ?? '',
        cantidad: Number(item.cantidad ?? 1),
        precioUnitario: roundMoney(Number(item.precioUnitario ?? item.monto ?? 0)),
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
        dateCreated: abono.dateCreated,
      })),
    };
  }

  async crear(usuarioId: number, dto: CreateCotizacionDto) {
    // Regla 14: Verificar límite mensual del plan antes de crear
    const estadoPlan = await this.suscripciones.obtenerEstado(usuarioId);
    if (!estadoPlan.puedeCrearDocumento) {
      throw new ForbiddenException(
        `Alcanzaste el límite de ${estadoPlan.limiteDocumentosMes} documentos este mes en tu Plan Gratis. Pasa a Plan Pro para documentos ilimitados.`,
      );
    }

    const items = dto.items.map((item) => {
      const cantidad = item.cantidad ?? 1;
      const precioUnitario = item.precioUnitario ?? roundMoney(item.monto ?? 0);
      return {
        descripcion: item.descripcion.trim(),
        cantidad,
        precioUnitario,
        monto: roundMoney(cantidad * precioUnitario),
      };
    });
    const subtotal = roundMoney(items.reduce((acc, item) => acc + item.monto, 0));
    if (subtotal <= 0) {
      throw new BadRequestException(
        'El monto total de las líneas debe ser mayor a 0.',
      );
    }

    // Resolver y validar plantilla solicitada (si se indicó override; si no, se hereda del negocio)
    const plantillaOverride =
      dto.plantillaId !== undefined || dto.plantillaPdf !== undefined
        ? await this.plantillas.resolverParaUsuario(
            usuarioId,
            { plantillaId: dto.plantillaId, codigo: dto.plantillaPdf },
            true,
          )
        : null;

    const createdId = await this.db.transaction(async (manager) => {
      // Regla 10: Consecutivo único por usuario con bloqueo FOR UPDATE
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
         WHERE USUARIO_ID = ? AND IS_ACTIVE = 1
         LIMIT 1
         FOR UPDATE`,
        [usuarioId],
      );

      let consecutivo = 1;
      let negocioPlantillaId: number | null = negocioRow?.plantillaId
        ? Number(negocioRow.plantillaId)
        : null;

      if (negocioRow) {
        consecutivo = Number(negocioRow.siguienteConsecutivo ?? 1);
        await manager.query(
          `UPDATE negocios
           SET SIGUIENTE_CONSECUTIVO = ?, MODIFIED_BY = ?
           WHERE ID = ?`,
          [consecutivo + 1, usuarioId, Number(negocioRow.id)],
        );
      } else {
        const plantillaDef = await this.plantillas.obtenerDefecto();
        negocioPlantillaId = plantillaDef ? Number(plantillaDef.id) : null;
        await manager.save(
          NegocioEntity,
          manager.create(NegocioEntity, {
            usuarioId,
            plantillaId: negocioPlantillaId,
            nombre: 'Mi Taller',
            pais: 'CR',
            moneda: 'CRC',
            simboloMoneda: '₡',
            terminoDocumento: 'PROFORMA',
            impuestoNombre: 'IVA',
            impuestoPorcentaje: 13,
            aplicaImpuestoDefecto: 0,
            validezDiasDefecto: 15,
            siguienteConsecutivo: 2,
            createdBy: usuarioId,
            modifiedBy: usuarioId,
            isActive: 1,
          }),
        );
      }

      const plantillaFinal = plantillaOverride
        ? plantillaOverride
        : await this.plantillas.resolverParaUsuario(
            usuarioId,
            { plantillaId: negocioPlantillaId },
            false,
          );

      // Reutilizar o guardar cliente en el directorio maestro `clientes`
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
          target.modifiedBy = usuarioId;
          await manager.save(ClienteEntity, target);
        }
      };

      if (clienteId) {
        const existente = await manager.findOne(ClienteEntity, {
          where: { id: clienteId, usuarioId, isActive: 1 },
        });
        if (!existente) {
          clienteId = null;
        } else {
          await syncClientFields(existente);
        }
      }

      if (!clienteId) {
        const existentePorNombre = await manager.findOne(ClienteEntity, {
          where: { usuarioId, nombre: clienteNombre, isActive: 1 },
        });
        if (existentePorNombre) {
          clienteId = Number(existentePorNombre.id);
          await syncClientFields(existentePorNombre);
        } else {
          const nuevoCliente = await manager.save(
            ClienteEntity,
            manager.create(ClienteEntity, {
              usuarioId,
              nombre: clienteNombre,
              codigoCliente: clienteCodigo,
              compania: clienteCompania,
              direccion: clienteDireccion,
              ciudad: clienteCiudad,
              correo: clienteCorreo,
              telefonoWhatsapp: clienteTelefono,
              createdBy: usuarioId,
              modifiedBy: usuarioId,
              isActive: 1,
            }),
          );
          clienteId = Number(nuevoCliente.id);
        }
      }

      // Defaults del negocio y campos comerciales (se guardan en `cotizacion_metadatos`)
      const plantillaConfig = parseJsonRecord(negocioRow?.plantillaConfig);
      const vendedor =
        dto.vendedor !== undefined
          ? dto.vendedor.trim() || null
          : negocioRow?.vendedorDefecto?.trim() || null;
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
          : negocioRow?.notaLegalDefecto?.trim() || null;

      // Regla 4 & 11: Snapshot de impuesto
      const aplicaImpuesto =
        dto.aplicaImpuesto !== undefined
          ? dto.aplicaImpuesto
          : Boolean(negocioRow?.aplicaImpuestoDefecto);

      const impuestoNombre = aplicaImpuesto
        ? dto.impuestoNombre?.trim() || negocioRow?.impuestoNombre || 'IVA'
        : null;
      const impuestoPorcentaje = aplicaImpuesto
        ? roundMoney(
            dto.impuestoPorcentaje !== undefined
              ? dto.impuestoPorcentaje
              : Number(negocioRow?.impuestoPorcentaje ?? 13),
          )
        : null;
      const montoImpuesto = aplicaImpuesto
        ? roundMoney((subtotal * (impuestoPorcentaje ?? 0)) / 100)
        : 0;
      const otrosMonto = roundMoney(Number(dto.otrosMonto ?? 0));
      if (otrosMonto < 0) {
        throw new BadRequestException('El monto de otros cargos no puede ser negativo.');
      }
      const total = roundMoney(subtotal + montoImpuesto + otrosMonto);
      if (total > 999999999999.99) {
        throw new BadRequestException('El total excede el importe máximo permitido.');
      }

      // Regla 3 & 7: Validar adelanto inicial (si existe, se inserta en abonos)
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
        dto.validezDias ?? Number(negocioRow?.validezDiasDefecto ?? 15);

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

      // 1) Guardar tabla principal ligera `cotizaciones`
      const savedCotizacion = await manager.save(
        CotizacionEntity,
        manager.create(CotizacionEntity, {
          usuarioId,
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
          createdBy: usuarioId,
          modifiedBy: usuarioId,
          isActive: 1,
        }),
      );

      const cotizacionId = Number(savedCotizacion.id);

      // 2) Guardar tabla satélite 1 a 1 `cotizacion_metadatos`
      await manager.save(
        CotizacionMetadatosEntity,
        manager.create(CotizacionMetadatosEntity, {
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
          createdBy: usuarioId,
          modifiedBy: usuarioId,
          isActive: 1,
        }),
      );

      // 3) Guardar líneas en `cotizacion_items`
      const itemEntities = items.map((item, idx) =>
        manager.create(CotizacionItemEntity, {
          cotizacionId,
          orden: idx + 1,
          ...item,
          createdBy: usuarioId,
          modifiedBy: usuarioId,
          isActive: 1,
        }),
      );
      await manager.save(CotizacionItemEntity, itemEntities);

      // 4) Guardar adelanto inicial en `abonos` si aplica
      if (adelantoMonto > 0) {
        await manager.save(
          AbonoEntity,
          manager.create(AbonoEntity, {
            cotizacionId,
            monto: adelantoMonto,
            metodoPago: dto.adelantoMetodoPago || 'SINPE',
            fechaPago: fechaEmision,
            referencia: dto.adelantoReferencia?.trim() || null,
            nota: dto.adelantoNota?.trim() || 'Adelanto inicial',
            createdBy: usuarioId,
            modifiedBy: usuarioId,
            isActive: 1,
          }),
        );
      }

      return cotizacionId;
    });

    return this.obtenerDetalle(usuarioId, createdId);
  }

  async actualizar(
    usuarioId: number,
    cotizacionId: number,
    dto: UpdateCotizacionDto,
  ) {
    const items = dto.items.map((item) => {
      const cantidad = item.cantidad ?? 1;
      const precioUnitario = item.precioUnitario ?? roundMoney(item.monto ?? 0);
      return {
        descripcion: item.descripcion.trim(),
        cantidad,
        precioUnitario,
        monto: roundMoney(cantidad * precioUnitario),
      };
    });
    const subtotal = roundMoney(items.reduce((acc, item) => acc + item.monto, 0));
    if (subtotal <= 0) {
      throw new BadRequestException(
        'El monto total de las líneas debe ser mayor a 0.',
      );
    }

    await this.db.transaction(async (manager) => {
      const cotizacion = await manager.findOne(CotizacionEntity, {
        where: { id: cotizacionId, usuarioId, isActive: 1 },
      });
      if (!cotizacion) {
        throw new NotFoundException('Cotización no encontrada.');
      }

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
        throw new BadRequestException('El monto de otros cargos no puede ser negativo.');
      }
      const total = roundMoney(subtotal + montoImpuesto + otrosMonto);
      if (total > 999999999999.99) {
        throw new BadRequestException('El total excede el importe máximo permitido.');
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
      if (dto.validezDias !== undefined) cotizacion.validezDias = dto.validezDias;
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
      cotizacion.modifiedBy = usuarioId;
      await manager.save(CotizacionEntity, cotizacion);

      // Actualizar o crear tabla satélite `cotizacion_metadatos`
      let meta = await manager.findOne(CotizacionMetadatosEntity, {
        where: { cotizacionId, isActive: 1 },
      });
      if (!meta) {
        meta = manager.create(CotizacionMetadatosEntity, {
          cotizacionId,
          createdBy: usuarioId,
          isActive: 1,
        });
      }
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
      if (dto.vendedor !== undefined) meta.vendedor = dto.vendedor.trim() || null;
      if (dto.ordenCompra !== undefined)
        meta.ordenCompra = dto.ordenCompra.trim() || null;
      if (dto.medioEnvio !== undefined)
        meta.medioEnvio = dto.medioEnvio.trim() || null;
      if (dto.terminos !== undefined) meta.terminos = dto.terminos.trim() || null;
      if (dto.notaLegal !== undefined)
        meta.notaLegal = dto.notaLegal.trim() || null;
      if (dto.datosExtra !== undefined) {
        meta.datosExtra = serializeJsonRecord(dto.datosExtra);
      }
      meta.modifiedBy = usuarioId;
      await manager.save(CotizacionMetadatosEntity, meta);

      // Reemplazar líneas con borrado lógico de las anteriores
      await manager.update(
        CotizacionItemEntity,
        { cotizacionId, isActive: 1 },
        { isActive: 0, modifiedBy: usuarioId },
      );

      const itemEntities = items.map((item, idx) =>
        manager.create(CotizacionItemEntity, {
          cotizacionId,
          orden: idx + 1,
          ...item,
          createdBy: usuarioId,
          modifiedBy: usuarioId,
          isActive: 1,
        }),
      );
      await manager.save(CotizacionItemEntity, itemEntities);
    });

    return this.obtenerDetalle(usuarioId, cotizacionId);
  }

  async actualizarEstado(
    usuarioId: number,
    cotizacionId: number,
    dto: UpdateEstadoCotizacionDto,
  ) {
    const repo = this.db.getRepository(CotizacionEntity);
    const cotizacion = await repo.findOne({
      where: { id: cotizacionId, usuarioId, isActive: 1 },
    });
    if (!cotizacion) {
      throw new NotFoundException('Cotización no encontrada.');
    }

    if (cotizacion.estado === 'PAGADA' && Number(cotizacion.saldoPendiente ?? 0) === 0) {
      throw new BadRequestException(
        'Esta cotización ya fue pagada en su totalidad. Si hubo un error en un pago, anula el abono primero.',
      );
    }

    if (dto.estado === 'RECHAZADA' && Number(cotizacion.totalAbonado ?? 0) > 0) {
      throw new BadRequestException(
        'No puedes marcar como rechazada una cotización que ya tiene abonos activos.',
      );
    }

    cotizacion.estado = dto.estado;
    cotizacion.modifiedBy = usuarioId;
    await repo.save(cotizacion);

    return this.obtenerDetalle(usuarioId, cotizacionId);
  }

  async registrarAbono(
    usuarioId: number,
    cotizacionId: number,
    dto: CreateAbonoDto,
  ) {
    await this.db.transaction(async (manager) => {
      const cotizacion = await manager.findOne(CotizacionEntity, {
        where: { id: cotizacionId, usuarioId, isActive: 1 },
      });
      if (!cotizacion) {
        throw new NotFoundException('Cotización no encontrada.');
      }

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
          cotizacionId,
          monto,
          metodoPago: dto.metodoPago,
          fechaPago: dto.fechaPago || todayIsoDate(),
          referencia: dto.referencia?.trim() || null,
          nota: dto.nota?.trim() || null,
          createdBy: usuarioId,
          modifiedBy: usuarioId,
          isActive: 1,
        }),
      );

      await this.recalcularTotales(manager, cotizacion, usuarioId);
    });

    return this.obtenerDetalle(usuarioId, cotizacionId);
  }

  async anularAbono(usuarioId: number, cotizacionId: number, abonoId: number) {
    await this.db.transaction(async (manager) => {
      const cotizacion = await manager.findOne(CotizacionEntity, {
        where: { id: cotizacionId, usuarioId, isActive: 1 },
      });
      if (!cotizacion) {
        throw new NotFoundException('Cotización no encontrada.');
      }

      const abono = await manager.findOne(AbonoEntity, {
        where: { id: abonoId, cotizacionId, isActive: 1 },
      });
      if (!abono) {
        throw new NotFoundException('Abono no encontrado.');
      }

      abono.isActive = 0;
      abono.modifiedBy = usuarioId;
      await manager.save(AbonoEntity, abono);

      await this.recalcularTotales(manager, cotizacion, usuarioId);
    });

    return this.obtenerDetalle(usuarioId, cotizacionId);
  }

  async eliminar(usuarioId: number, cotizacionId: number) {
    const repo = this.db.getRepository(CotizacionEntity);
    const cotizacion = await repo.findOne({
      where: { id: cotizacionId, usuarioId, isActive: 1 },
    });
    if (!cotizacion) {
      throw new NotFoundException('Cotización no encontrada.');
    }

    cotizacion.isActive = 0;
    cotizacion.modifiedBy = usuarioId;
    await repo.save(cotizacion);
    return { ok: true };
  }

  private async recalcularTotales(
    manager: EntityManager,
    cotizacion: CotizacionEntity,
    usuarioId: number,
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
    cotizacion.modifiedBy = usuarioId;
    await manager.save(CotizacionEntity, cotizacion);
  }

  private serializeSummary(
    cotizacion: CotizacionEntity,
    cantidadAbonos: number,
    meta: CotizacionMetadatosEntity | null,
    plantilla: PlantillaEntity | null,
  ) {
    const consecutivo = Number(cotizacion.consecutivo ?? 0);
    const plantillaCodigo = normalizePdfTemplate(
      meta?.plantillaCodigo ?? plantilla?.codigo,
    );

    return {
      id: Number(cotizacion.id),
      clienteId: cotizacion.clienteId ? Number(cotizacion.clienteId) : null,
      plantillaId: cotizacion.plantillaId ? Number(cotizacion.plantillaId) : null,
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
      dateCreated: cotizacion.dateCreated,
    };
  }
}
