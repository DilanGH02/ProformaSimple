import { jsPDF } from 'jspdf'
import pdfRegular from '../../assets/pdf-fonts/NotoSans-Regular.ttf?inline'
import pdfBold from '../../assets/pdf-fonts/NotoSans-Bold.ttf?inline'
import pdfItalic from '../../assets/pdf-fonts/NotoSans-Italic.ttf?inline'
import { formatMoney } from '../../utils/formatters.js'
import { negocioApi } from '../profabApi.js'

export const PDF_FONT = 'Noto Sans'

const logoDataUrlCache = new Map()

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen del logo'))
    reader.readAsDataURL(blob)
  })
}

function normalizeImageDataUrlForPdf(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return Promise.resolve('')
  if (dataUrl.startsWith('data:image/png') || dataUrl.startsWith('data:image/jpeg')) {
    return Promise.resolve(dataUrl)
  }
  // Convierte WebP u otros formatos a PNG vía canvas para compatibilidad total con jsPDF
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || img.width
        canvas.height = img.naturalHeight || img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return resolve(dataUrl)
        ctx.drawImage(img, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(dataUrl)
      }
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export async function resolveLogoForPdf(logoUrl) {
  const clean = typeof logoUrl === 'string' ? logoUrl.trim() : ''
  if (!clean) return ''

  if (logoDataUrlCache.has(clean)) {
    return logoDataUrlCache.get(clean)
  }

  let rawDataUrl = ''
  if (clean.startsWith('data:image/')) {
    rawDataUrl = clean
  } else if (/^https?:\/\//i.test(clean)) {
    try {
      const response = await fetch(clean, { mode: 'cors' })
      if (response.ok) {
        const blob = await response.blob()
        rawDataUrl = await blobToDataUrl(blob)
      }
    } catch {
      // Si el bucket aún no tiene CORS configurado, usamos el fallback autenticado del backend
    }

    if (!rawDataUrl) {
      try {
        const inlineRes = await negocioApi.obtenerLogoInline()
        if (inlineRes?.dataUrl) rawDataUrl = inlineRes.dataUrl
      } catch {
        // Sin logo embebido si falla la lectura remota
      }
    }
  }

  const normalized = rawDataUrl ? await normalizeImageDataUrlForPdf(rawDataUrl) : ''
  if (normalized) {
    logoDataUrlCache.set(clean, normalized)
  }
  return normalized
}

export function createPdf(format = 'a4') {
  const doc = new jsPDF({ unit: 'mm', format, putOnlyUsedFonts: true })
  for (const [style, font] of Object.entries({
    normal: pdfRegular,
    bold: pdfBold,
    italic: pdfItalic,
  })) {
    const filename = 'NotoSans-' + style + '.ttf'
    doc.addFileToVFS(filename, font.split(',')[1])
    doc.addFont(filename, PDF_FONT, style)
  }
  return doc
}

export function pdfMoney(amount, negocio) {
  return formatMoney(amount, negocio?.simboloMoneda || '₡', negocio?.moneda || 'CRC')
}

export function pdfMoneyCorporate(amount, negocio) {
  const num = Number(amount || 0)
  const simbolo = negocio?.simboloMoneda || '₡'
  const formatted = new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
  return `${simbolo} ${formatted}`
}

export function hexToRgb(hex, fallback = [31, 41, 55]) {
  if (typeof hex !== 'string') return fallback
  const match = hex.trim().match(/^#?([0-9a-fA-F]{6})$/)
  if (!match) return fallback
  const int = parseInt(match[1], 16)
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255]
}

export function tintRgb(rgb, factor = 0.88) {
  return rgb.map((c) => Math.round(c + (255 - c) * factor))
}

export function drawBusinessLogo(doc, logoUrl, centerX, top, maxWidth, maxHeight) {
  if (!logoUrl?.startsWith('data:image/')) return 0
  try {
    const image = doc.getImageProperties(logoUrl)
    const scale = Math.min(maxWidth / image.width, maxHeight / image.height)
    const width = image.width * scale
    const height = image.height * scale
    doc.addImage(logoUrl, image.fileType, centerX - width / 2, top, width, height)
    return height
  } catch {
    return 0
  }
}

export function computeExpiryIso(fechaEmision, validezDias) {
  const clean = String(fechaEmision || '').slice(0, 10)
  if (!clean) return ''
  const date = new Date(clean + 'T00:00:00Z')
  if (Number.isNaN(date.getTime())) return ''
  date.setUTCDate(date.getUTCDate() + Number(validezDias || 15))
  return date.toISOString().slice(0, 10)
}

export function formatDateSlash(dateStr) {
  if (!dateStr) return ''
  const clean = String(dateStr).slice(0, 10)
  const [y, m, d] = clean.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

export function formatDateLongEs(dateStr) {
  if (!dateStr) return ''
  const clean = String(dateStr).slice(0, 10)
  const [y, m, d] = clean.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ]
  return `${d} de ${months[m - 1]} ${y}`
}

export function drawPaidStamp(doc, x, y) {
  doc.saveGraphicsState?.()
  doc.setDrawColor(22, 163, 74)
  doc.setLineWidth(0.9)
  doc.roundedRect(x - 20, y - 6, 40, 12, 1.5, 1.5)
  doc.setFont(PDF_FONT, 'bold')
  doc.setFontSize(13)
  doc.setTextColor(22, 163, 74)
  doc.text('PAGADO', x, y + 2, { align: 'center' })
  doc.restoreGraphicsState?.()
}

export function buildPdfFilename(cotizacion, negocio, meta) {
  const docTerm = cotizacion?.datosExtra?.terminoDocumento || negocio?.terminoDocumento || 'Proforma'
  const filePrefix =
    meta.tipo === 'RECIBO'
      ? 'Recibo'
      : meta.tipo === 'ESTADO_CUENTA'
        ? 'EstadoCuenta'
        : docTerm
  const safeNum = String(cotizacion.consecutivo || 1).padStart(4, '0')
  return `${filePrefix}_${safeNum}.pdf`
}
