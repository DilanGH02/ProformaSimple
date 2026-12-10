import { renderClasicaCorporativa } from './templates/clasicaCorporativa.js'
import { renderModernaProfab } from './templates/modernaProfab.js'
import { renderProformaComercial } from './templates/proformaComercial.js'
import { todayIsoDate } from '../../utils/formatters.js'

export const DEFAULT_TEMPLATE_ID = 'moderna_profab'

/**
 * Definición centralizada de campos opcionales configurables con interruptor Sí / No.
 * Cada plantilla declara cuáles campos soporta en `supportedFields`.
 */
export const TEMPLATE_FIELD_DEFS = {
  vendedor: {
    key: 'vendedor',
    label: 'Vendedor / Preparado por',
    placeholder: 'Ej. MALFARO',
    type: 'text',
    maxLength: 100,
    storage: 'form',
    formKey: 'vendedorDefecto',
    hint: 'Aparece como "Preparado por" / "Responsable" en la cotización.',
  },
  ordenCompra: {
    key: 'ordenCompra',
    label: 'N.º Orden de compra',
    placeholder: 'Ej. No hay',
    type: 'text',
    maxLength: 80,
    storage: 'config',
    configKey: 'ordenCompraDefecto',
    hint: 'Referencia de orden de compra del cliente.',
  },
  medioEnvio: {
    key: 'medioEnvio',
    label: 'Medio de envío',
    placeholder: 'Ej. Entrega directa',
    type: 'text',
    maxLength: 100,
    storage: 'config',
    configKey: 'medioEnvioDefecto',
    hint: 'Transporte o modalidad de entrega.',
  },
  terminos: {
    key: 'terminos',
    label: 'Términos / Condiciones de pago',
    placeholder: 'Ej. A convenir / Crédito 30 días',
    type: 'text',
    maxLength: 150,
    storage: 'config',
    configKey: 'terminosDefecto',
    hint: 'Condiciones comerciales o plazo de pago.',
  },
  tiempoEntrega: {
    key: 'tiempoEntrega',
    label: 'Tiempo de entrega',
    placeholder: 'Ej. Quince días luego del pedido',
    type: 'text',
    maxLength: 150,
    storage: 'config',
    configKey: 'tiempoEntregaDefecto',
    hint: 'Plazo estimado de entrega del trabajo o pedido.',
  },
  lugarEntrega: {
    key: 'lugarEntrega',
    label: 'Lugar de entrega',
    placeholder: 'Ej. Donde indique el cliente',
    type: 'text',
    maxLength: 150,
    storage: 'config',
    configKey: 'lugarEntregaDefecto',
    hint: 'Sitio donde se entregará el producto o servicio.',
  },
  garantia: {
    key: 'garantia',
    label: 'Garantía / Observaciones',
    placeholder: 'Garantía en mano de obra o repuestos...',
    type: 'textarea',
    maxLength: 2000,
    storage: 'form',
    formKey: 'garantiaDefecto',
    hint: 'Bloque de observaciones o garantía del servicio.',
  },
  notaLegal: {
    key: 'notaLegal',
    label: 'Nota legal destacada al pie',
    placeholder:
      'Ej. Esta cotización está sujeta a disponibilidad de materiales y equipos en nuestras bodegas...',
    type: 'textarea',
    maxLength: 2000,
    storage: 'form',
    formKey: 'notaLegalDefecto',
    hint: 'Cláusula comercial destacada al pie del PDF (en rojo en Clásica Corporativa).',
  },
}

export const PDF_TEMPLATES = [
  {
    id: 'moderna_profab',
    nombre: 'Moderna ProformaSimple',
    subtitulo: 'Limpia y rápida para servicios técnicos',
    descripcion:
      'Encabezado moderno con íconos de contacto, bloque de trabajo y formas de pago visuales (SINPE / IBAN). Ideal para técnicos independientes.',
    tier: 'FREE',
    defaultColor: '#1f2937',
    tags: ['Servicios', 'SINPE / IBAN', 'Minimalista'],
    supportedFields: ['garantia', 'notaLegal'],
    render: renderModernaProfab,
  },
  {
    id: 'clasica_corporativa',
    nombre: 'Clásica Corporativa',
    subtitulo: 'Formato empresarial completo tipo Excel',
    descripcion:
      'Incluye razón social, cédula jurídica, bloque "Cotizar para", franja de Vendedor / Orden de compra / Medio de envío / Términos, cuadro de pago y nota legal en rojo.',
    tier: 'FREE',
    defaultColor: '#1f2937',
    tags: ['Empresas', 'Licitaciones', 'Cédula jurídica'],
    supportedFields: ['vendedor', 'ordenCompra', 'medioEnvio', 'terminos', 'notaLegal'],
    render: renderClasicaCorporativa,
  },
  {
    id: 'proforma_comercial',
    nombre: 'Proforma Comercial',
    subtitulo: 'Tabla formal con entrega y responsable',
    descripcion:
      'Diseño tipo factura proforma tradicional con cuadrícula de cliente, condiciones de pago, responsable, tiempo y lugar de entrega.',
    tier: 'FREE',
    defaultColor: '#4b5563',
    tags: ['Comercial', 'Entregas', 'Proveedores'],
    supportedFields: [
      'vendedor',
      'ordenCompra',
      'terminos',
      'tiempoEntrega',
      'lugarEntrega',
      'garantia',
      'notaLegal',
    ],
    render: renderProformaComercial,
  },
]

export const COLOR_PRESETS = [
  { value: '', label: 'Nativo', hex: '#1f2937' },
  { value: '#1f2937', label: 'Carbón', hex: '#1f2937' },
  { value: '#1e3a8a', label: 'Azul marino', hex: '#1e3a8a' },
  { value: '#14532d', label: 'Verde bosque', hex: '#14532d' },
  { value: '#5b21b6', label: 'Violeta', hex: '#5b21b6' },
  { value: '#991b1b', label: 'Rojo vino', hex: '#991b1b' },
]

export function getTemplateById(id) {
  return PDF_TEMPLATES.find((t) => t.id === id) || PDF_TEMPLATES[0]
}

export function getSupportedFieldsForTemplate(templateId) {
  const tpl = getTemplateById(templateId)
  return (tpl.supportedFields || [])
    .map((key) => TEMPLATE_FIELD_DEFS[key])
    .filter(Boolean)
}

export function isTemplateFieldEnabled(negocio, templateId, fieldKey) {
  const tpl = getTemplateById(templateId)
  if (!tpl.supportedFields?.includes(fieldKey)) return false
  const camposActivos = negocio?.plantillaConfig?.camposActivos
  if (camposActivos && typeof camposActivos === 'object' && fieldKey in camposActivos) {
    return Boolean(camposActivos[fieldKey])
  }
  return true
}

export function buildSampleQuoteForPreview(negocio) {
  const today = todayIsoDate()
  const cfg = negocio?.plantillaConfig || {}
  const aplicaImpuesto = Boolean(negocio?.aplicaImpuestoDefecto)
  const pct = Number(negocio?.impuestoPorcentaje ?? 13)
  const subtotal = 120000
  const montoImpuesto = aplicaImpuesto ? Math.round((subtotal * pct) / 100) : 0
  const total = subtotal + montoImpuesto

  return {
    consecutivo: negocio?.siguienteConsecutivo || 1,
    consecutivoLabel: `#${String(negocio?.siguienteConsecutivo || 1).padStart(4, '0')}`,
    plantillaPdf: negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID,
    clienteNombre: 'ASOCIACIÓN DE DESARROLLO DE POCORA',
    clienteCodigo: 'N/A',
    clienteCompania: 'Asociación de Desarrollo Integral',
    clienteDireccion: 'Centro, 100m norte de la escuela',
    clienteCiudad: 'Siquirres, Limón',
    clienteCorreo: 'compras@ejemplo.cr',
    clienteTelefono: '+506 8888-0000',
    vendedor: negocio?.vendedorDefecto || 'VENTAS',
    ordenCompra: cfg.ordenCompraDefecto || 'No hay',
    medioEnvio: cfg.medioEnvioDefecto || 'Entrega directa',
    terminos: cfg.terminosDefecto || 'Contado / A convenir',
    fechaEmision: today,
    validezDias: Number(negocio?.validezDiasDefecto ?? 15),
    descripcionGeneral: 'Suministro y mantenimiento de equipos según requerimiento del cliente.',
    notasGarantia: negocio?.garantiaDefecto || 'Garantía de 90 días en mano de obra.',
    notaLegal:
      negocio?.notaLegalDefecto ||
      'Esta cotización está sujeta a disponibilidad de materiales y equipos en nuestras bodegas.',
    items: [
      {
        descripcion: 'EXTINTOR POLVO QUÍMICO 10 LIBRAS',
        cantidad: 1,
        precioUnitario: 40000,
        monto: 40000,
      },
      {
        descripcion: 'EXTINTOR POLVO QUÍMICO 20 LIBRAS',
        cantidad: 1,
        precioUnitario: 80000,
        monto: 80000,
      },
    ],
    subtotal,
    aplicaImpuesto,
    impuestoNombre: negocio?.impuestoNombre || 'IVA',
    impuestoPorcentaje: pct,
    montoImpuesto,
    otrosMonto: 0,
    total,
    totalAbonado: 0,
    saldoPendiente: total,
    cantidadAbonos: 0,
    abonos: [],
    datosExtra: {
      tiempoEntrega: cfg.tiempoEntregaDefecto || 'Quince días luego de confirmado el pedido',
      lugarEntrega: cfg.lugarEntregaDefecto || 'Donde indique el cliente',
    },
  }
}
