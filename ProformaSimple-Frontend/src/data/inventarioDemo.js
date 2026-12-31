const STORAGE_KEY = 'salcot_proto_inventario_v2'
const MODULES_KEY = 'salcot_proto_modulos_v1'
export const MODULES_EVENT = 'salcot:modules-changed'

const DEFAULT_MODULES = {
  catalogoStock: true,
  equiposQr: true,
}

export function loadInventoryModules() {
  try {
    const raw = localStorage.getItem(MODULES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        catalogoStock: parsed.catalogoStock !== false,
        equiposQr: parsed.equiposQr !== false,
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_MODULES }
}

export function saveInventoryModules(nextModules) {
  const normalized = {
    catalogoStock: Boolean(nextModules?.catalogoStock),
    equiposQr: Boolean(nextModules?.equiposQr),
  }
  try {
    localStorage.setItem(MODULES_KEY, JSON.stringify(normalized))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MODULES_EVENT, { detail: normalized }))
    }
  } catch {
    // ignore storage errors
  }
  return normalized
}

export const DEMO_PRESETS = [
  {
    id: 'SERVICIOS',
    label: 'Servicios y Equipos',
    shortDesc: 'Extintores, A/C y repuestos',
  },
  {
    id: 'COMERCIO',
    label: 'Tienda de Música',
    shortDesc: 'Productos en stock y alquiler audio',
  },
]

export const EQUIPO_CATEGORIAS = [
  { id: 'EXTINTOR', label: 'Extintor', prefix: 'EXT', defaultTrackExpiry: true },
  { id: 'AIRE', label: 'Aire acond.', prefix: 'AC', defaultTrackExpiry: true },
  { id: 'AUDIO', label: 'Audio / Evento', prefix: 'AUD', defaultTrackExpiry: false },
  { id: 'MAQUINARIA', label: 'Maquinaria', prefix: 'MAQ', defaultTrackExpiry: true },
  { id: 'COMPUTO', label: 'Cómputo', prefix: 'CMP', defaultTrackExpiry: false },
  { id: 'HERRAMIENTA', label: 'Herramienta', prefix: 'HER', defaultTrackExpiry: false },
  { id: 'VEHICULO', label: 'Vehículo', prefix: 'VEH', defaultTrackExpiry: true },
  { id: 'EQUIPO', label: 'General', prefix: 'EQP', defaultTrackExpiry: false },
]

export const PROPIEDAD_OPCIONES = [
  { id: 'CLIENTE', label: 'Del cliente' },
  { id: 'PROPIO', label: 'Propio (del negocio)' },
]

export function getPropiedadLabel(prop) {
  if (!prop) return 'Propio (del negocio)'
  const upper = String(prop).toUpperCase()
  if (upper === 'CLIENTE' || upper.includes('CLIENTE')) return 'Del cliente'
  return 'Propio (del negocio)'
}

export function normalizePropiedadValue(prop) {
  if (!prop) return 'PROPIO'
  const upper = String(prop).toUpperCase()
  return upper === 'CLIENTE' || upper.includes('CLIENTE') ? 'CLIENTE' : 'PROPIO'
}

export function getPrefixForCategory(catId) {
  const found = EQUIPO_CATEGORIAS.find((c) => c.id === catId)
  if (found) return found.prefix
  const clean = String(catId || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '')
  if (clean.length >= 3) return clean.slice(0, 3)
  return clean || 'EQP'
}

export const ESTADOS_OPERATIVOS = [
  { id: 'EN_BODEGA', label: 'En bodega', shortLabel: 'Bodega' },
  { id: 'EN_CLIENTE', label: 'En cliente', shortLabel: 'En cliente' },
  { id: 'EN_PRESTAMO', label: 'En préstamo / Alquiler', shortLabel: 'Préstamo' },
  { id: 'EN_TALLER', label: 'En taller', shortLabel: 'En taller' },
  { id: 'BAJA', label: 'Dado de baja', shortLabel: 'Baja' },
]

export const MANTENIMIENTO_TIPOS_BY_CAT = {
  EXTINTOR: [
    'Recarga anual',
    'Inspección mensual',
    'Prueba hidrostática',
    'Entrega en préstamo',
    'Devolución a bodega',
    'Cambio de repuesto / válvula',
  ],
  AIRE: [
    'Mantenimiento preventivo',
    'Limpieza de filtros y drenaje',
    'Carga de gas refrigerante',
    'Reparación en taller',
  ],
  AUDIO: [
    'Salida a alquiler / evento',
    'Devolución a bodega',
    'Revisión técnica / calibración',
    'Reparación en taller',
  ],
  MAQUINARIA: [
    'Mantenimiento preventivo',
    'Salida a alquiler',
    'Devolución a bodega',
    'Cambio de pieza / aceite',
  ],
  EQUIPO: [
    'Revisión técnica',
    'Entrega a cliente',
    'Devolución a bodega',
    'Reparación en taller',
  ],
}

export const PRODUCTO_UNIDADES = ['unidad', 'servicio', 'paquete', 'metro', 'm²', 'hora', 'kit']

export const STOCK_MOVIMIENTO_MOTIVOS = [
  'Compra a proveedor',
  'Venta / Entrega',
  'Ajuste de conteo físico',
  'Devolución de cliente',
  'Uso interno en servicio',
]

function addDaysIso(daysOffset) {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  return d.toISOString().slice(0, 10)
}

export function getOperationalStatusMeta(estadoId) {
  const found = ESTADOS_OPERATIVOS.find((s) => s.id === estadoId)
  return found || ESTADOS_OPERATIVOS[0]
}

export function getCategoriaMeta(catId) {
  const found = EQUIPO_CATEGORIAS.find((c) => c.id === catId)
  if (found) return found
  const label = String(catId || '').trim() || 'General'
  return {
    id: label,
    label,
    prefix: getPrefixForCategory(label),
    defaultTrackExpiry: false,
  }
}

export function getMantenimientoTipos(catId) {
  return MANTENIMIENTO_TIPOS_BY_CAT[catId] || MANTENIMIENTO_TIPOS_BY_CAT.EQUIPO
}

export function getProductoStockEstado(producto) {
  if (producto?.tipo === 'SERVICIO') {
    return { code: 'SERVICIO', label: 'Servicio', shortLabel: 'Servicio' }
  }
  if (producto?.controlaStock === false) {
    return { code: 'SOLO_PRECIO', label: 'Solo precio', shortLabel: 'Catálogo' }
  }
  const stock = Number(producto?.stockActual ?? 0)
  const min = Number(producto?.stockMinimo ?? 0)
  if (stock <= 0) {
    return { code: 'AGOTADO', label: 'Sin stock', shortLabel: 'Agotado' }
  }
  if (stock <= min) {
    return { code: 'BAJO', label: `Stock bajo (${stock})`, shortLabel: 'Stock bajo' }
  }
  return { code: 'DISPONIBLE', label: `${stock} disponibles`, shortLabel: 'Disponible' }
}

export function getEquipoEstado(proximoVencimiento) {
  if (!proximoVencimiento) {
    return { code: 'SIN_VENC', label: 'Sin vencimiento', shortLabel: 'Sin venc.', daysLeft: null }
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${proximoVencimiento}T00:00:00`)
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return {
      code: 'VENCIDO',
      label: `Vencido hace ${Math.abs(diffDays)}d`,
      shortLabel: 'Vencido',
      daysLeft: diffDays,
    }
  }
  if (diffDays <= 30) {
    return {
      code: 'POR_VENCER',
      label: diffDays === 0 ? 'Vence hoy' : `Vence en ${diffDays}d`,
      shortLabel: 'Por vencer',
      daysLeft: diffDays,
    }
  }
  return {
    code: 'AL_DIA',
    label: 'Al día',
    shortLabel: 'Al día',
    daysLeft: diffDays,
  }
}

export function getPublicQrUrl(codigoQr) {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://salcot.pages.dev'
  return `${origin}/q/${encodeURIComponent(codigoQr)}`
}

export function buildPresetData(presetId = 'SERVICIOS') {
  if (presetId === 'COMERCIO') {
    return {
      preset: 'COMERCIO',
      productos: [
        {
          id: 201,
          sku: 'MUS-001',
          tipo: 'PRODUCTO',
          categoria: 'Guitarras',
          nombre: 'Guitarra Acústica Yamaha C40',
          unidad: 'unidad',
          precioVenta: 98000,
          costo: 68000,
          stockActual: 6,
          stockMinimo: 2,
          ubicacion: 'Pared principal · Zona A',
          notas: 'Incluye funda liviana de cortesía.',
          movimientos: [
            {
              id: 2011,
              fecha: addDaysIso(-12),
              tipo: 'ENTRADA',
              cantidad: 4,
              motivo: 'Compra a proveedor',
              nota: 'Pedido mensual Yamaha.',
            },
          ],
        },
        {
          id: 202,
          sku: 'MUS-002',
          tipo: 'PRODUCTO',
          categoria: 'Accesorios',
          nombre: "Cuerdas D'Addario EJ45 Nylon",
          unidad: 'paquete',
          precioVenta: 8500,
          costo: 4900,
          stockActual: 3,
          stockMinimo: 8,
          ubicacion: 'Vitrina mostrador · Gaveta 2',
          notas: 'Tensión normal. Reponer pronto.',
          movimientos: [
            {
              id: 2021,
              fecha: addDaysIso(-3),
              tipo: 'SALIDA',
              cantidad: 5,
              motivo: 'Venta / Entrega',
              nota: 'Venta mostrador fin de semana.',
            },
          ],
        },
        {
          id: 203,
          sku: 'MUS-003',
          tipo: 'PRODUCTO',
          categoria: 'Teclados',
          nombre: 'Teclado Casio CT-S300 61 teclas',
          unidad: 'unidad',
          precioVenta: 135000,
          costo: 96000,
          stockActual: 4,
          stockMinimo: 2,
          ubicacion: 'Exhibición central',
          notas: 'Incluye adaptador de corriente y atril.',
          movimientos: [],
        },
        {
          id: 204,
          sku: 'MUS-004',
          tipo: 'PRODUCTO',
          categoria: 'Audio Pro',
          nombre: 'Micrófono dinámico Shure SM58',
          unidad: 'unidad',
          precioVenta: 69000,
          costo: 48000,
          stockActual: 0,
          stockMinimo: 3,
          ubicacion: 'Bodega · Estante audio',
          notas: 'Agotado, pedido en tránsito.',
          movimientos: [
            {
              id: 2041,
              fecha: addDaysIso(-5),
              tipo: 'SALIDA',
              cantidad: 2,
              motivo: 'Venta / Entrega',
              nota: 'Entregado a Iglesia Vida Nueva.',
            },
          ],
        },
        {
          id: 205,
          sku: 'MUS-005',
          tipo: 'PRODUCTO',
          categoria: 'Accesorios',
          nombre: 'Cable XLR profesional 6 metros',
          unidad: 'unidad',
          precioVenta: 11500,
          costo: 5800,
          stockActual: 15,
          stockMinimo: 5,
          ubicacion: 'Panel cables · Columna 3',
          notas: 'Conectores metálicos balanceados.',
          movimientos: [],
        },
        {
          id: 206,
          sku: 'SERV-M01',
          tipo: 'SERVICIO',
          categoria: 'Taller Luthier',
          nombre: 'Calibración y octavación de guitarra',
          unidad: 'servicio',
          precioVenta: 18000,
          costo: 0,
          stockActual: null,
          stockMinimo: null,
          ubicacion: 'Taller tienda',
          notas: 'Ajuste de alma, limpieza de diapasón e hidratación.',
          movimientos: [],
        },
      ],
      equipos: [
        {
          id: 301,
          codigoQr: 'AUD-001',
          categoria: 'AUDIO',
          nombre: 'Parlante Activo JBL EON715 15"',
          marca: 'JBL',
          serie: 'JBL-2025-9914',
          capacidad: '1300W · Bluetooth · Par con trípode',
          estadoOperativo: 'EN_PRESTAMO',
          clienteNombre: 'Eventos Sol y Mar',
          clienteTelefono: '+506 8844-1209',
          ubicacion: 'Evento corporativo · Salón Pacífico',
          propiedad: 'Propio (alquiler)',
          ultimaRevision: addDaysIso(-2),
          proximoVencimiento: addDaysIso(3),
          pruebaHidrostatica: '',
          notas: 'Alquiler por fin de semana. Revisar cables al regresar.',
          historial: [
            {
              id: 3011,
              fecha: addDaysIso(-2),
              tipo: 'Salida a alquiler / evento',
              tecnico: 'Luis F.',
              nota: 'Entregado con trípode, cable de poder y funda protectora.',
            },
          ],
        },
        {
          id: 302,
          codigoQr: 'AUD-002',
          categoria: 'AUDIO',
          nombre: 'Consola Digital Behringer XR18',
          marca: 'Behringer',
          serie: 'BHR-2024-3120',
          capacidad: '18 canales · Control Wi-Fi / iPad',
          estadoOperativo: 'EN_BODEGA',
          clienteNombre: '',
          clienteTelefono: '',
          ubicacion: 'Bodega tienda · Rack alquiler #1',
          propiedad: 'Propio',
          ultimaRevision: addDaysIso(-10),
          proximoVencimiento: '',
          pruebaHidrostatica: '',
          notas: 'Disponible para alquiler o demostración en tienda.',
          historial: [
            {
              id: 3021,
              fecha: addDaysIso(-10),
              tipo: 'Devolución a bodega',
              tecnico: 'Luis F.',
              nota: 'Probados todos los canales XLR, Wi-Fi estable.',
            },
          ],
        },
        {
          id: 303,
          codigoQr: 'AUD-003',
          categoria: 'EQUIPO',
          nombre: 'Guitarra Eléctrica Fender Player Strat',
          marca: 'Fender',
          serie: 'MX23-88412',
          capacidad: 'Sunburst · Mástil Maple',
          estadoOperativo: 'EN_TALLER',
          clienteNombre: 'Daniel Rojas (Cliente)',
          clienteTelefono: '+506 8711-5532',
          ubicacion: 'Taller luthier · Banco 2',
          propiedad: 'Cliente',
          ultimaRevision: addDaysIso(-1),
          proximoVencimiento: addDaysIso(2),
          pruebaHidrostatica: '',
          notas: 'Ingreso a taller por ruido en potenciómetro de volumen.',
          historial: [
            {
              id: 3031,
              fecha: addDaysIso(-1),
              tipo: 'Reparación en taller',
              tecnico: 'Luis F.',
              nota: 'Recepción del instrumento con estuche rígido.',
            },
          ],
        },
        {
          id: 304,
          codigoQr: 'AUD-004',
          categoria: 'AUDIO',
          nombre: 'Set 4 Luces LED PAR DMX + Trípode',
          marca: 'Chauvet',
          serie: 'CHV-2024-5018',
          capacidad: 'RGBW · Estuche rígido',
          estadoOperativo: 'EN_BODEGA',
          clienteNombre: '',
          clienteTelefono: '',
          ubicacion: 'Bodega tienda · Estante iluminación',
          propiedad: 'Propio',
          ultimaRevision: addDaysIso(-21),
          proximoVencimiento: '',
          pruebaHidrostatica: '',
          notas: 'Listo para salir a alquiler.',
          historial: [
            {
              id: 3041,
              fecha: addDaysIso(-21),
              tipo: 'Revisión técnica / calibración',
              tecnico: 'Luis F.',
              nota: 'Limpieza de lentes y prueba DMX completa.',
            },
          ],
        },
      ],
    }
  }

  return {
    preset: 'SERVICIOS',
    productos: [
      {
        id: 101,
        sku: 'EXT-PQS10',
        tipo: 'PRODUCTO',
        categoria: 'Extintores nuevos',
        nombre: 'Extintor PQS ABC 10 lb (Nuevo)',
        unidad: 'unidad',
        precioVenta: 28500,
        costo: 19000,
        stockActual: 8,
        stockMinimo: 3,
        ubicacion: 'Bodega · Estante A1',
        notas: 'Incluye soporte de pared y manómetro certificado.',
        movimientos: [
          {
            id: 1011,
            fecha: addDaysIso(-14),
            tipo: 'ENTRADA',
            cantidad: 10,
            motivo: 'Compra a proveedor',
            nota: 'Lote ingreso mensual.',
          },
          {
            id: 1012,
            fecha: addDaysIso(-4),
            tipo: 'SALIDA',
            cantidad: 2,
            motivo: 'Venta / Entrega',
            nota: 'Instalados en Café Monte Verde S.A.',
          },
        ],
      },
      {
        id: 102,
        sku: 'EXT-CO210',
        tipo: 'PRODUCTO',
        categoria: 'Extintores nuevos',
        nombre: 'Extintor CO2 10 lb (Nuevo)',
        unidad: 'unidad',
        precioVenta: 64000,
        costo: 46500,
        stockActual: 2,
        stockMinimo: 3,
        ubicacion: 'Bodega · Estante A2',
        notas: 'Ideal para tableros eléctricos y cuartos de cómputo.',
        movimientos: [],
      },
      {
        id: 103,
        sku: 'SEN-FOT01',
        tipo: 'PRODUCTO',
        categoria: 'Señalización',
        nombre: 'Señalización fotoluminiscente PVC',
        unidad: 'unidad',
        precioVenta: 3500,
        costo: 1400,
        stockActual: 24,
        stockMinimo: 10,
        ubicacion: 'Bodega · Caja señalética',
        notas: '20×30 cm reglamentaria.',
        movimientos: [],
      },
      {
        id: 104,
        sku: 'REP-MANG1',
        tipo: 'PRODUCTO',
        categoria: 'Repuestos',
        nombre: 'Manguera y boquilla repuesto PQS',
        unidad: 'unidad',
        precioVenta: 7800,
        costo: 4200,
        stockActual: 0,
        stockMinimo: 4,
        ubicacion: 'Taller · Gaveta repuestos',
        notas: 'Pedir al proveedor esta semana.',
        movimientos: [
          {
            id: 1041,
            fecha: addDaysIso(-2),
            tipo: 'SALIDA',
            cantidad: 3,
            motivo: 'Uso interno en servicio',
            nota: 'Reemplazo en recargas semanales.',
          },
        ],
      },
      {
        id: 105,
        sku: 'SERV-REC10',
        tipo: 'SERVICIO',
        categoria: 'Mantenimiento',
        nombre: 'Recarga y mantenimiento extintor PQS 10 lb',
        unidad: 'servicio',
        precioVenta: 12500,
        costo: 0,
        stockActual: null,
        stockMinimo: null,
        ubicacion: 'Taller / En sitio',
        notas: 'Incluye polvo químico nuevo, presurización y marchamo.',
        movimientos: [],
      },
      {
        id: 106,
        sku: 'SERV-AC01',
        tipo: 'SERVICIO',
        categoria: 'Mantenimiento',
        nombre: 'Mantenimiento preventivo A/C Mini Split',
        unidad: 'servicio',
        precioVenta: 24000,
        costo: 0,
        stockActual: null,
        stockMinimo: null,
        ubicacion: 'En sitio',
        notas: 'Lavado de serpentín, filtros y verificación de amperaje.',
        movimientos: [],
      },
    ],
    equipos: [
      {
        id: 1,
        codigoQr: 'EXT-001',
        categoria: 'EXTINTOR',
        nombre: 'Extintor PQS ABC 10 lb',
        marca: 'Amerex',
        serie: 'AMX-2022-8410',
        capacidad: '10 lb · Polvo Químico Seco',
        estadoOperativo: 'EN_CLIENTE',
        clienteNombre: 'Hotel Brisas del Pacífico',
        clienteTelefono: '+506 8910-3344',
        ubicacion: 'Piso 1 · Pasillo recepción',
        propiedad: 'Cliente',
        ultimaRevision: addDaysIso(-378),
        proximoVencimiento: addDaysIso(-13),
        pruebaHidrostatica: '2027-08-15',
        notas: 'Requiere recarga anual urgente.',
        historial: [
          {
            id: 101,
            fecha: addDaysIso(-378),
            tipo: 'Recarga anual',
            tecnico: 'Carlos M.',
            nota: 'Recarga completa PQS + sello de seguridad nuevo.',
          },
          {
            id: 102,
            fecha: addDaysIso(-743),
            tipo: 'Inspección mensual',
            tecnico: 'Carlos M.',
            nota: 'Presión óptima, manguera en buen estado.',
          },
        ],
      },
      {
        id: 2,
        codigoQr: 'EXT-002',
        categoria: 'EXTINTOR',
        nombre: 'Extintor Clase K 6 Litros',
        marca: 'Badger',
        serie: 'BDG-2023-1922',
        capacidad: '6 L · Acetato de Potasio',
        estadoOperativo: 'EN_CLIENTE',
        clienteNombre: 'Hotel Brisas del Pacífico',
        clienteTelefono: '+506 8910-3344',
        ubicacion: 'Cocina principal · Junto a freidoras',
        propiedad: 'Cliente',
        ultimaRevision: addDaysIso(-351),
        proximoVencimiento: addDaysIso(14),
        pruebaHidrostatica: '2028-04-10',
        notas: 'Prioritario por norma de cocina comercial.',
        historial: [
          {
            id: 201,
            fecha: addDaysIso(-351),
            tipo: 'Recarga anual',
            tecnico: 'Carlos M.',
            nota: 'Recarga agente húmedo Clase K y prueba de boquilla.',
          },
        ],
      },
      {
        id: 3,
        codigoQr: 'EXT-003',
        categoria: 'EXTINTOR',
        nombre: 'Extintor CO2 15 lb',
        marca: 'Buckeye',
        serie: 'BCK-2021-4409',
        capacidad: '15 lb · Dióxido de Carbono',
        estadoOperativo: 'EN_CLIENTE',
        clienteNombre: 'Café Monte Verde S.A.',
        clienteTelefono: '+506 8742-1190',
        ubicacion: 'Cuarto eléctrico · Panel principal',
        propiedad: 'Cliente',
        ultimaRevision: addDaysIso(-345),
        proximoVencimiento: addDaysIso(20),
        pruebaHidrostatica: '2026-12-30',
        notas: 'Próximo a requerir prueba hidrostática quinquenal.',
        historial: [
          {
            id: 301,
            fecha: addDaysIso(-345),
            tipo: 'Recarga anual',
            tecnico: 'Andrés R.',
            nota: 'Verificación de peso CO2 y corneta difusora.',
          },
        ],
      },
      {
        id: 4,
        codigoQr: 'EXT-004',
        categoria: 'EXTINTOR',
        nombre: 'Extintor PQS ABC 10 lb (Respaldo)',
        marca: 'Amerex',
        serie: 'AMX-2024-5102',
        capacidad: '10 lb · Unidad propia de respaldo',
        estadoOperativo: 'EN_BODEGA',
        clienteNombre: '',
        clienteTelefono: '',
        ubicacion: 'Bodega principal · Rack préstamos',
        propiedad: 'Propio',
        ultimaRevision: addDaysIso(-40),
        proximoVencimiento: addDaysIso(325),
        pruebaHidrostatica: '2029-10-01',
        notas: 'Listo en bodega para dejar en préstamo o alquilar.',
        historial: [
          {
            id: 401,
            fecha: addDaysIso(-40),
            tipo: 'Devolución a bodega',
            tecnico: 'Carlos M.',
            nota: 'Regresó de préstamo, verificado con presión verde.',
          },
        ],
      },
      {
        id: 5,
        codigoQr: 'EXT-005',
        categoria: 'EXTINTOR',
        nombre: 'Extintor PQS ABC 10 lb (Préstamo)',
        marca: 'Kidde',
        serie: 'KDD-2024-0318',
        capacidad: '10 lb · Respaldo temporal',
        estadoOperativo: 'EN_PRESTAMO',
        clienteNombre: 'Café Monte Verde S.A.',
        clienteTelefono: '+506 8742-1190',
        ubicacion: 'Salón comedor · Columna central',
        propiedad: 'Propio (préstamo)',
        ultimaRevision: addDaysIso(-8),
        proximoVencimiento: addDaysIso(357),
        pruebaHidrostatica: '2029-06-20',
        notas: 'Dejado temporalmente mientras se recarga el equipo del cliente.',
        historial: [
          {
            id: 501,
            fecha: addDaysIso(-8),
            tipo: 'Entrega en préstamo',
            tecnico: 'Andrés R.',
            nota: 'Entregado con carga completa en calidad de préstamo.',
          },
        ],
      },
      {
        id: 6,
        codigoQr: 'EXT-006',
        categoria: 'EXTINTOR',
        nombre: 'Extintor PQS ABC 20 lb',
        marca: 'Amerex',
        serie: 'AMX-2023-2204',
        capacidad: '20 lb · Polvo Químico Seco',
        estadoOperativo: 'EN_TALLER',
        clienteNombre: 'Panadería San Rafael',
        clienteTelefono: '+506 8621-0098',
        ubicacion: 'Taller · Estación de recarga',
        propiedad: 'Cliente',
        ultimaRevision: addDaysIso(-1),
        proximoVencimiento: addDaysIso(-2),
        pruebaHidrostatica: '2028-09-01',
        notas: 'Retirado del cliente para recarga y cambio de manguera.',
        historial: [
          {
            id: 601,
            fecha: addDaysIso(-1),
            tipo: 'Cambio de repuesto / válvula',
            tecnico: 'Carlos M.',
            nota: 'Ingresado a taller para recarga anual.',
          },
        ],
      },
      {
        id: 7,
        codigoQr: 'AC-007',
        categoria: 'AIRE',
        nombre: 'Mini Split Inverter 24,000 BTU',
        marca: 'Daikin',
        serie: 'DKN-2023-7781',
        capacidad: '24,000 BTU · R-32',
        estadoOperativo: 'EN_CLIENTE',
        clienteNombre: 'Hotel Brisas del Pacífico',
        clienteTelefono: '+506 8910-3344',
        ubicacion: 'Sala de conferencias · Piso 2',
        propiedad: 'Cliente',
        ultimaRevision: addDaysIso(-170),
        proximoVencimiento: addDaysIso(10),
        pruebaHidrostatica: '',
        notas: 'Limpieza de filtros y revisión de drenaje cada 6 meses.',
        historial: [
          {
            id: 701,
            fecha: addDaysIso(-170),
            tipo: 'Mantenimiento preventivo',
            tecnico: 'Carlos M.',
            nota: 'Lavado de serpentín, limpieza de turbina y medición de amperaje.',
          },
        ],
      },
    ],
  }
}

export function loadDemoInventario() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.productos) && Array.isArray(parsed.equipos)) {
        return parsed
      }
    }
  } catch {
    // ignore storage errors
  }
  const initial = buildPresetData('SERVICIOS')
  saveDemoInventario(initial)
  return initial
}

export function saveDemoInventario(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // ignore storage errors
  }
}

export function switchDemoPreset(presetId) {
  const fresh = buildPresetData(presetId)
  saveDemoInventario(fresh)
  return fresh
}

export function findDemoEquipoByCode(codigo) {
  const clean = decodeURIComponent(codigo || '').trim().toLowerCase()
  const { equipos } = loadDemoInventario()
  return equipos.find((e) => e.codigoQr.toLowerCase() === clean) || equipos[0]
}
