export const COUNTRY_PRESETS = [
  { pais: 'CR', nombre: 'Costa Rica', moneda: 'CRC', simbolo: '₡', impuestoNombre: 'IVA', impuestoPorcentaje: 13 },
  { pais: 'US', nombre: 'Estados Unidos / USD', moneda: 'USD', simbolo: '$', impuestoNombre: 'IVA', impuestoPorcentaje: 0 },
  { pais: 'MX', nombre: 'México', moneda: 'MXN', simbolo: '$', impuestoNombre: 'IVA', impuestoPorcentaje: 16 },
  { pais: 'CO', nombre: 'Colombia', moneda: 'COP', simbolo: '$', impuestoNombre: 'IVA', impuestoPorcentaje: 19 },
  { pais: 'PE', nombre: 'Perú', moneda: 'PEN', simbolo: 'S/', impuestoNombre: 'IGV', impuestoPorcentaje: 18 },
  { pais: 'PA', nombre: 'Panamá', moneda: 'USD', simbolo: '$', impuestoNombre: 'ITBMS', impuestoPorcentaje: 7 },
  { pais: 'GT', nombre: 'Guatemala', moneda: 'GTQ', simbolo: 'Q', impuestoNombre: 'IVA', impuestoPorcentaje: 12 },
  { pais: 'CL', nombre: 'Chile', moneda: 'CLP', simbolo: '$', impuestoNombre: 'IVA', impuestoPorcentaje: 19 },
  { pais: 'DO', nombre: 'Rep. Dominicana', moneda: 'DOP', simbolo: 'RD$', impuestoNombre: 'ITBIS', impuestoPorcentaje: 18 },
]

export const CURRENCY_PRESETS = [
  { moneda: 'CRC', simbolo: '₡', label: 'CRC (₡) · Colones' },
  { moneda: 'USD', simbolo: '$', label: 'USD ($) · Dólares' },
  { moneda: 'EUR', simbolo: '€', label: 'EUR (€) · Euros' },
  { moneda: 'MXN', simbolo: '$', label: 'MXN ($) · Pesos MX' },
  { moneda: 'COP', simbolo: '$', label: 'COP ($) · Pesos CO' },
  { moneda: 'PEN', simbolo: 'S/', label: 'PEN (S/) · Soles' },
  { moneda: 'GTQ', simbolo: 'Q', label: 'GTQ (Q) · Quetzales' },
  { moneda: 'CLP', simbolo: '$', label: 'CLP ($) · Pesos CL' },
  { moneda: 'DOP', simbolo: 'RD$', label: 'DOP (RD$) · Pesos DO' },
]

export const TERMINOS_DOCUMENTO = [
  { value: 'PROFORMA', label: 'Proforma', desc: 'Muy común en Costa Rica y Centroamérica' },
  { value: 'COTIZACION', label: 'Cotización', desc: 'Uso estándar en México, Colombia y Perú' },
  { value: 'PRESUPUESTO', label: 'Presupuesto', desc: 'Ideal para talleres, obras y reformas' },
]

export const METODOS_PAGO = [
  { value: 'SINPE', label: 'SINPE Móvil' },
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'TARJETA', label: 'Tarjeta' },
  { value: 'OTRO', label: 'Otro' },
]

export function formatMoney(amount, simbolo = '₡', moneda = 'CRC') {
  const num = Number(amount || 0)
  const hasDecimals = moneda === 'USD' || Math.abs(num % 1) > 0.001
  const formatted = new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num)
  return `${simbolo}${formatted}`
}

export function formatQuantity(quantity) {
  return new Intl.NumberFormat('es-CR', { maximumFractionDigits: 3 }).format(quantity ?? 1)
}

export function formatConsecutivo(num) {
  return `#${String(Math.max(0, Math.trunc(Number(num || 0)))).padStart(4, '0')}`
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—'
  const clean = String(dateStr).slice(0, 10)
  const [y, m, d] = clean.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`
}

export function todayIsoDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isCotizacionVencida(fechaEmision, validezDias) {
  const dias = Number(validezDias ?? 0)
  if (!fechaEmision || !Number.isFinite(dias) || dias <= 0) return false
  const clean = String(fechaEmision).slice(0, 10)
  const [y, m, d] = clean.split('-').map(Number)
  if (!y || !m || !d) return false
  const exp = new Date(Date.UTC(y, m - 1, d + dias))
  return todayIsoDate() > exp.toISOString().slice(0, 10)
}

export function getDocumentTitleMeta(cotizacion, terminoDocumento = 'PROFORMA') {
  const effectiveTerm = cotizacion?.datosExtra?.terminoDocumento || terminoDocumento || 'PROFORMA'
  const label = cotizacion?.consecutivoLabel || formatConsecutivo(cotizacion?.consecutivo || 1)
  const abonosCount = Array.isArray(cotizacion?.abonos)
    ? cotizacion.abonos.length
    : Number(cotizacion?.cantidadAbonos || 0)
  const saldo = Number(cotizacion?.saldoPendiente ?? 0)
  const total = Number(cotizacion?.total ?? 0)

  if (total > 0 && saldo <= 0.001) {
    return {
      tipo: 'RECIBO',
      tituloCorto: 'Recibo de dinero / Cancelado',
      tituloPdf: `RECIBO DE DINERO / CANCELADO ${label}`,
      esPagado: true,
    }
  }

  if (abonosCount > 0 && saldo > 0) {
    return {
      tipo: 'ESTADO_CUENTA',
      tituloCorto: 'Estado de cuenta / Comprobante de abono',
      tituloPdf: `ESTADO DE CUENTA / COMPROBANTE DE ABONO ${label}`,
      esPagado: false,
    }
  }

  const baseTerm =
    effectiveTerm === 'COTIZACION'
      ? 'COTIZACIÓN'
      : effectiveTerm === 'PRESUPUESTO'
        ? 'PRESUPUESTO'
        : 'PROFORMA'

  return {
    tipo: 'PROFORMA',
    tituloCorto: baseTerm.charAt(0) + baseTerm.slice(1).toLowerCase(),
    tituloPdf: `${baseTerm} ${label}`,
    esPagado: false,
  }
}

export function buildWhatsAppUrl(phone, text) {
  const digits = String(phone || '').replace(/[^\d]/g, '')
  const encoded = encodeURIComponent(text)
  if (digits.length >= 8) {
    return `https://wa.me/${digits}?text=${encoded}`
  }
  return `https://wa.me/?text=${encoded}`
}
