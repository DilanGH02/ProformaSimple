import {
  buildWhatsAppUrl,
  formatDateShort,
  formatMoney,
  METODOS_PAGO,
} from '../utils/formatters.js'
import { getTemplateById } from './pdf/registry.js'
import {
  isNativeApp,
  savePdfToDeviceNatively,
  sharePdfNatively,
} from './nativeBridge.js'
import {
  PDF_FONT,
  createPdf,
  drawBusinessLogo,
  pdfMoney,
  resolveLogoForPdf,
} from './pdf/shared.js'

export async function prepareNegocioForPdf(negocio) {
  if (!negocio?.logoUrl || negocio.logoUrl.startsWith('data:image/')) {
    return negocio
  }
  const resolvedLogo = await resolveLogoForPdf(negocio.logoUrl)
  if (!resolvedLogo) return negocio
  return { ...negocio, logoUrl: resolvedLogo }
}

export {
  PDF_TEMPLATES,
  COLOR_PRESETS,
  TEMPLATE_FIELD_DEFS,
  getTemplateById,
  getSupportedFieldsForTemplate,
  isTemplateFieldEnabled,
  buildSampleQuoteForPreview,
} from './pdf/registry.js'

/**
 * Construye el PDF de una cotización respetando el snapshot histórico de plantilla
 * (Opción A: cotizacion.plantillaPdf), con soporte opcional para previsualizar o
 * reimprimir con otra plantilla (options.templateId).
 */
export function buildCotizacionPdf(cotizacion, negocio, suscripcion, options = {}) {
  const resolvedTemplateId =
    options.templateId || cotizacion?.plantillaPdf || negocio?.plantillaPdf
  const template = getTemplateById(resolvedTemplateId)
  return template.render(cotizacion, negocio, suscripcion)
}

export function buildAbonoReceiptPdf(cotizacion, abono, negocio, suscripcion) {
  const doc = createPdf('a5')
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 10
  const right = pageWidth - margin
  const width = right - margin
  const ref =
    cotizacion.consecutivoLabel || '#' + String(cotizacion.consecutivo || 1).padStart(4, '0')
  let y = 11

  function setText(size = 9, style = 'normal', color = 24) {
    doc.setFont(PDF_FONT, style)
    doc.setFontSize(size)
    doc.setTextColor(color)
  }

  function drawLine(x1, y1, x2, y2, shade = 175) {
    doc.setDrawColor(shade)
    doc.setLineWidth(0.25)
    doc.line(x1, y1, x2, y2)
  }

  function block(heading, rows) {
    setText()
    const valueX = margin + 40
    const lines = rows.map(([label, value]) => [
      label,
      doc.splitTextToSize(String(value || '-'), right - valueX - 4),
    ])
    const height = 7 + lines.reduce((sum, [, value]) => sum + 4 + value.length * 4, 0)
    doc.setFillColor(235)
    doc.rect(margin, y, width, 7, 'F')
    setText(9.5, 'bold')
    doc.text(heading, margin + 4, y + 4.8)
    let rowY = y + 7
    for (const [label, value] of lines) {
      drawLine(margin, rowY, right, rowY)
      setText(8.5, 'bold')
      doc.text(label, margin + 4, rowY + 5.1)
      setText()
      doc.text(value, valueX, rowY + 5.1, { lineHeightFactor: 1.26 })
      rowY += 4 + value.length * 4
    }
    doc.setDrawColor(140)
    doc.setLineWidth(0.25)
    doc.rect(margin, y, width, height)
    y += height + 6
  }

  const logoHeight = drawBusinessLogo(doc, negocio?.logoUrl, margin + 14, y - 2, 27, 15)
  const brandX = margin + (logoHeight ? 33 : 0)
  setText(15, 'bold')
  const brand = doc.splitTextToSize(negocio?.nombre || 'Mi Negocio', right - brandX)
  doc.text(brand, brandX, y + 3)
  const brandHeight = 4 + brand.length * 6
  const contacts = [
    negocio?.razonSocial &&
      [negocio.razonSocial, negocio.cedulaJuridica && `Céd. ${negocio.cedulaJuridica}`]
        .filter(Boolean)
        .join(' · '),
    negocio?.telefonoWhatsapp && 'Tel. / WhatsApp: ' + negocio.telefonoWhatsapp,
    negocio?.correo,
    negocio?.direccion,
  ].filter(Boolean)
  setText(9, 'normal', 80)
  const contactLines = contacts.flatMap((value) => doc.splitTextToSize(value, right - brandX))
  if (contactLines.length) {
    doc.text(contactLines, brandX, y + brandHeight + 1, { lineHeightFactor: 1.25 })
  }
  y += Math.max(logoHeight, brandHeight + contactLines.length * 4) + 3
  drawLine(margin, y, right, y, 30)
  y += 10

  setText(17, 'bold')
  doc.text('Comprobante de abono', margin, y)
  setText(8.5, 'normal', 75)
  doc.text('Documento ' + ref + '  |  Abono N.º ' + abono.id, margin, y + 5.5)
  y += 11

  doc.setFillColor(32)
  doc.rect(margin, y, width, 19, 'F')
  setText(8.5, 'bold', 245)
  doc.text('IMPORTE RECIBIDO', margin + 4, y + 10.7)
  setText(18, 'bold', 255)
  doc.text(pdfMoney(abono.monto, negocio), right - 4, y + 12, { align: 'right' })
  y += 25

  const method =
    METODOS_PAGO.find(({ value }) => value === abono.metodoPago)?.label || abono.metodoPago
  block('Datos del pago', [
    ['Cliente', cotizacion.clienteNombre],
    ['Fecha de pago', formatDateShort(abono.fechaPago)],
    ['Método de pago', method],
    ['Referencia', abono.referencia],
    ['Concepto / Nota', abono.nota || 'Abono aplicado al documento ' + ref],
  ])

  const summary = [
    ['Total del trabajo', cotizacion.total],
    ['Total abonado acumulado', cotizacion.totalAbonado],
    ['Saldo pendiente actual', cotizacion.saldoPendiente],
  ]
  if (y + 24 > pageHeight - 27) {
    doc.addPage()
    y = margin
  }
  for (const [index, [label, amount]] of summary.entries()) {
    const isBalance = index === summary.length - 1
    if (isBalance) {
      doc.setFillColor(232)
      doc.rect(margin, y, width, 8, 'F')
    }
    drawLine(margin, y, right, y)
    setText(9.5, isBalance ? 'bold' : 'normal')
    doc.text(label, margin + 4, y + 5.3)
    doc.text(pdfMoney(amount, negocio), right - 4, y + 5.3, { align: 'right' })
    y += 8
  }

  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page)
    drawLine(margin, pageHeight - 23, right, pageHeight - 23)
    setText(9.5, 'italic')
    doc.text('¡Gracias por confiar en nosotros!', pageWidth / 2, pageHeight - 17, {
      align: 'center',
    })
    setText(7.2, 'normal', 80)
    doc.text(
      'Comprobante comercial de abono. No sustituye una factura electrónica ni un comprobante fiscal.',
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' },
    )
    if (suscripcion?.plan !== 'PRO') doc.text('Generado con Salcot', margin, pageHeight - 5)
  }

  const safeNum = String(cotizacion.consecutivo || 1).padStart(4, '0')
  return { doc, filename: 'Comprobante_Abono_' + safeNum + '_' + abono.id + '.pdf' }
}

export async function shareOrDownloadCotizacionPdf(
  cotizacion,
  negocio,
  suscripcion,
  openWhatsApp = true,
  options = {},
) {
  const pdfNegocio = await prepareNegocioForPdf(negocio)
  const { doc, filename, meta } = buildCotizacionPdf(cotizacion, pdfNegocio, suscripcion, options)
  const blob = doc.output('blob')
  const file = new File([blob], filename, { type: 'application/pdf' })

  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'
  const summaryLines = [
    `Hola ${cotizacion.clienteNombre}, te comparto ${meta.tituloCorto.toLowerCase()} ${cotizacion.consecutivoLabel} de *${negocio?.nombre || 'Salcot'}*.`,
    `• Total: ${formatMoney(cotizacion.total, simbolo, moneda)}`,
  ]
  if (Number(cotizacion.totalAbonado) > 0) {
    summaryLines.push(`• Abonado: ${formatMoney(cotizacion.totalAbonado, simbolo, moneda)}`)
    summaryLines.push(
      `• Saldo pendiente: ${formatMoney(cotizacion.saldoPendiente, simbolo, moneda)}`,
    )
  }
  const message = summaryLines.join('\n')

  if (isNativeApp()) {
    if (!openWhatsApp) {
      return savePdfToDeviceNatively({ blob, filename })
    }
    return sharePdfNatively({
      blob,
      filename,
      title: meta.tituloPdf,
      text: message,
      dialogTitle: 'Enviar PDF por WhatsApp',
    })
  }

  if (
    openWhatsApp &&
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: meta.tituloPdf,
        text: message,
        files: [file],
      })
      return { sharedNatively: true, filename }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { cancelled: true, filename }
      }
    }
  }

  doc.save(filename)
  if (openWhatsApp) {
    const waUrl = buildWhatsAppUrl(
      cotizacion.clienteTelefono,
      `${message}\n\n(Te adjunto el archivo PDF ${filename})`,
    )
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }
  return { sharedNatively: false, filename }
}

export async function shareOrDownloadAbonoPdf(cotizacion, abono, negocio, suscripcion) {
  const pdfNegocio = await prepareNegocioForPdf(negocio)
  const { doc, filename } = buildAbonoReceiptPdf(cotizacion, abono, pdfNegocio, suscripcion)
  const blob = doc.output('blob')
  const file = new File([blob], filename, { type: 'application/pdf' })

  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'
  const message = `Hola ${cotizacion.clienteNombre}, te envío el comprobante de tu abono de ${formatMoney(abono.monto, simbolo, moneda)} (${abono.metodoPago}) correspondiente al documento ${cotizacion.consecutivoLabel}. Saldo pendiente: ${formatMoney(cotizacion.saldoPendiente, simbolo, moneda)}.`

  if (isNativeApp()) {
    return sharePdfNatively({
      blob,
      filename,
      title: `Comprobante de abono ${cotizacion.consecutivoLabel}`,
      text: message,
      dialogTitle: 'Compartir comprobante de abono',
    })
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `Comprobante de abono ${cotizacion.consecutivoLabel}`,
        text: message,
        files: [file],
      })
      return { sharedNatively: true, filename }
    } catch (err) {
      if (err?.name === 'AbortError') return { cancelled: true, filename }
    }
  }

  doc.save(filename)
  return { sharedNatively: false, filename }
}
