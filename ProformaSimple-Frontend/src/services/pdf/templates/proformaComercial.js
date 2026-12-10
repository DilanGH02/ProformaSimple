import {
  formatDateShort,
  formatQuantity,
  getDocumentTitleMeta,
} from '../../../utils/formatters.js'
import {
  PDF_FONT,
  buildPdfFilename,
  createPdf,
  drawBusinessLogo,
  drawPaidStamp,
  formatDateLongEs,
  hexToRgb,
  pdfMoneyCorporate,
} from '../shared.js'

/**
 * Plantilla Proforma Comercial (estilo Fire Control & More).
 * Encabezado con logo a la izquierda, título FACTURA PROFORMA a la derecha y contacto/cédula centrados;
 * cuadrícula formal del cliente, tabla limpia y bloque inferior con Responsable, Entrega y Lugar de entrega.
 */
export function renderProformaComercial(cotizacion, negocio, suscripcion) {
  const doc = createPdf('a4')
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 12
  const right = pageWidth - margin
  const width = right - margin
  const meta = getDocumentTitleMeta(cotizacion, negocio?.terminoDocumento)
  const items = cotizacion.items || []
  const abonos = cotizacion.abonos || []
  const showUnitPrice = negocio?.plantillaConfig?.mostrarPrecioUnitario !== false
  const headerRgb = negocio?.colorPrimario ? hexToRgb(negocio.colorPrimario, [100, 100, 100]) : [100, 100, 100]
  const datosExtra = cotizacion.datosExtra || {}
  const cfg = negocio?.plantillaConfig || {}
  const camposActivos = cfg.camposActivos || {}
  const isFieldOn = (key) => (key in camposActivos ? Boolean(camposActivos[key]) : true)
  let y = 11

  function setFont(size = 8.5, style = 'normal', color = 20) {
    doc.setFont(PDF_FONT, style)
    doc.setFontSize(size)
    if (Array.isArray(color)) doc.setTextColor(color[0], color[1], color[2])
    else doc.setTextColor(color)
  }

  function fillRect(x, top, w, h, rgb) {
    if (Array.isArray(rgb)) doc.setFillColor(rgb[0], rgb[1], rgb[2])
    else doc.setFillColor(rgb)
    doc.rect(x, top, w, h, 'F')
  }

  function box(x, top, w, h, shade = 65, weight = 0.24) {
    doc.setDrawColor(shade)
    doc.setLineWidth(weight)
    doc.rect(x, top, w, h)
  }

  function line(x1, y1, x2, y2, shade = 65, weight = 0.22) {
    doc.setDrawColor(shade)
    doc.setLineWidth(weight)
    doc.line(x1, y1, x2, y2)
  }

  // 1. Encabezado
  const logoH = drawBusinessLogo(doc, negocio?.logoUrl, margin + 20, y, 38, 24)
  if (!logoH) {
    setFont(13, 'bold', headerRgb)
    const brandLines = doc.splitTextToSize(negocio?.nombre || 'Mi Negocio', 44)
    doc.text(brandLines, margin, y + 7)
  }

  const docTerm = cotizacion?.datosExtra?.terminoDocumento || negocio?.terminoDocumento || 'PROFORMA'
  const titleText =
    meta.tipo === 'RECIBO'
      ? 'RECIBO DE DINERO'
      : meta.tipo === 'ESTADO_CUENTA'
        ? 'ESTADO DE CUENTA'
        : docTerm === 'COTIZACION'
          ? 'COTIZACIÓN'
          : docTerm === 'PRESUPUESTO'
            ? 'PRESUPUESTO'
            : 'FACTURA PROFORMA'

  setFont(15, 'bold', 20)
  doc.text(titleText, right, y + 6.5, { align: 'right' })
  setFont(8.5, 'bold', 75)
  doc.text(cotizacion.consecutivoLabel || `#${String(cotizacion.consecutivo || 1).padStart(4, '0')}`, right, y + 11.5, {
    align: 'right',
  })

  const centerLines = [
    negocio?.razonSocial && negocio.razonSocial,
    negocio?.telefonoWhatsapp && `Teléfono ${negocio.telefonoWhatsapp}`,
    negocio?.direccion,
    negocio?.correo && `E-mail: ${negocio.correo}`,
    negocio?.cedulaJuridica && `Cédula Jurídica ${negocio.cedulaJuridica}`,
  ].filter(Boolean)

  let cy = y + 14
  for (const text of centerLines) {
    setFont(8.2, 'normal', 25)
    const wrapped = doc.splitTextToSize(text, 88)
    doc.text(wrapped, pageWidth / 2, cy, { align: 'center', lineHeightFactor: 1.2 })
    cy += wrapped.length * 3.8
  }

  if (meta.esPagado) {
    drawPaidStamp(doc, right - 22, y + 21)
  }

  y = Math.max(y + 28, cy + 4)

  // 2. Cuadrícula de cliente y fecha
  const splitX = margin + width * 0.72
  const metaRows = [
    [`CLIENTE: ${cotizacion.clienteNombre || ''}`, 'Fecha', true],
    [
      `ATENCIÓN: ${datosExtra.atencionA || cotizacion.clienteCompania || ''}`,
      formatDateLongEs(cotizacion.fechaEmision),
      false,
    ],
    [`TELF: ${cotizacion.clienteTelefono || ''}`, '', false],
    [`DIRECCIÓN: ${[cotizacion.clienteDireccion, cotizacion.clienteCiudad].filter(Boolean).join(', ')}`, '', false],
    [`E-MAIL: ${cotizacion.clienteCorreo || ''}`, '', false],
    ...(isFieldOn('terminos') || isFieldOn('ordenCompra')
      ? [
          [
            isFieldOn('terminos')
              ? `CONDICIONES DE PAGO: ${cotizacion.terminos || cfg.terminosDefecto || 'A CONVENIR'}`
              : '',
            isFieldOn('ordenCompra') && cotizacion.ordenCompra
              ? `OC: ${cotizacion.ordenCompra}`
              : '',
            false,
          ],
        ]
      : []),
  ]

  const mRowH = 5.4
  const mBlockH = metaRows.length * mRowH
  box(margin, y, width, mBlockH, 45, 0.28)
  line(splitX, y, splitX, y + mBlockH, 45, 0.24)
  metaRows.forEach(([leftText, rightText, boldRight], idx) => {
    const ry = y + idx * mRowH
    if (idx > 0) line(margin, ry, right, ry, 75, 0.2)
    setFont(8, idx === 0 || idx === metaRows.length - 1 ? 'bold' : 'normal', 20)
    const lClip = doc.splitTextToSize(leftText, splitX - margin - 4)[0] || ''
    doc.text(lClip, margin + 2.5, ry + 3.8)
    setFont(8, boldRight || idx === 1 ? 'bold' : 'normal', 20)
    const rClip = doc.splitTextToSize(rightText || '', right - splitX - 4)[0] || ''
    doc.text(rClip, splitX + 2.5, ry + 3.8)
  })
  y += mBlockH

  // 3. Tabla de ítems
  const cols = showUnitPrice
    ? [margin, margin + width * 0.14, margin + width * 0.64, margin + width * 0.82, right]
    : [margin, margin + width * 0.16, margin + width * 0.80, right]

  const th = 6.2
  function drawHeader() {
    fillRect(margin, y, width, th, headerRgb)
    box(margin, y, width, th, 45, 0.26)
    cols.slice(1, -1).forEach((x) => line(x, y, x, y + th, 160, 0.2))
    setFont(8.2, 'bold', 255)
    doc.text('CANTIDAD', (cols[0] + cols[1]) / 2, y + 4.3, { align: 'center' })
    doc.text('DESCRIPCIÓN', (cols[1] + cols[2]) / 2, y + 4.3, { align: 'center' })
    if (showUnitPrice) {
      doc.text('PRECIO UNIT.', (cols[2] + cols[3]) / 2, y + 4.3, { align: 'center' })
      doc.text('TOTAL', (cols[3] + cols[4]) / 2, y + 4.3, { align: 'center' })
    } else {
      doc.text('TOTAL', (cols[2] + cols[3]) / 2, y + 4.3, { align: 'center' })
    }
    y += th
  }

  drawHeader()
  let bodyStart = y
  const minRows = Math.max(10, items.length)

  for (let i = 0; i < minRows; i++) {
    const item = items[i]
    setFont(8.4, 'normal', 20)
    const lines = item ? doc.splitTextToSize(item.descripcion || '', cols[2] - cols[1] - 5) : ['']
    const rh = Math.max(6.2, lines.length * 3.9 + 2.2)

    if (y + rh > pageHeight - 58) {
      box(margin, bodyStart, width, y - bodyStart, 55, 0.24)
      cols.slice(1, -1).forEach((x) => line(x, bodyStart, x, y, 80, 0.2))
      doc.addPage()
      y = 14
      drawHeader()
      bodyStart = y
    }

    if (i > 0) line(margin, y, right, y, 165, 0.18)
    if (item) {
      doc.text(formatQuantity(item.cantidad), (cols[0] + cols[1]) / 2, y + 4.2, { align: 'center' })
      doc.text(lines, cols[1] + 2.5, y + 4.2, { lineHeightFactor: 1.22 })
      if (showUnitPrice) {
        doc.text(pdfMoneyCorporate(item.precioUnitario ?? item.monto, negocio), cols[3] - 2.5, y + 4.2, {
          align: 'right',
        })
        doc.text(pdfMoneyCorporate(item.monto, negocio), cols[4] - 2.5, y + 4.2, { align: 'right' })
      } else {
        doc.text(pdfMoneyCorporate(item.monto, negocio), cols[3] - 2.5, y + 4.2, { align: 'right' })
      }
    }
    y += rh
  }
  box(margin, bodyStart, width, y - bodyStart, 55, 0.26)
  cols.slice(1, -1).forEach((x) => line(x, bodyStart, x, y, 80, 0.2))

  // 4. Bloque inferior estilo Fire Control (Responsable | Entrega | Lugar de entrega | Totales)
  const fCols = [
    margin,
    margin + width * 0.16,
    margin + width * 0.48,
    margin + width * 0.64,
    margin + width * 0.81,
    right,
  ]
  const blockH = 34
  if (y + blockH + 22 > pageHeight - 10) {
    doc.addPage()
    y = 14
  }

  // Fila de cabeceras del pie
  fillRect(fCols[0], y, fCols[1] - fCols[0], 6, headerRgb)
  setFont(7.6, 'bold', 255)
  doc.text('RESPONSABLE', (fCols[0] + fCols[1]) / 2, y + 4.1, { align: 'center' })

  // Nombre responsable
  const vendedor = isFieldOn('vendedor') ? cotizacion.vendedor || negocio?.vendedorDefecto || '' : ''
  setFont(8.4, 'bold', 20)
  const vendLines = doc.splitTextToSize(vendedor || '-', fCols[1] - fCols[0] - 3)
  doc.text(vendLines, (fCols[0] + fCols[1]) / 2, y + 11.5, { align: 'center' })

  // Cabecera Entrega / Lugar de entrega
  fillRect(fCols[1], y + 6, right - fCols[1], 10, headerRgb)
  setFont(7.8, 'bold', 255)
  doc.text(isFieldOn('tiempoEntrega') ? 'Entrega' : '', (fCols[1] + fCols[2]) / 2, y + 11.5, {
    align: 'center',
  })
  doc.text(
    isFieldOn('lugarEntrega') ? 'Lugar de\nentrega' : '',
    (fCols[2] + fCols[3]) / 2,
    y + 10.2,
    { align: 'center' },
  )

  // Fila de valores inferior
  const valTop = y + 16
  const valH = 14
  const taxText = cotizacion.aplicaImpuesto
    ? `${Number(cotizacion.impuestoPorcentaje || 0)}% DE\n${(cotizacion.impuestoNombre || 'IVA').toUpperCase()}`
    : 'SIN IMPUESTO'
  setFont(7.6, 'bold', 20)
  doc.text(taxText, (fCols[0] + fCols[1]) / 2, valTop + 5.5, { align: 'center' })

  const entregaText = isFieldOn('tiempoEntrega')
    ? datosExtra.tiempoEntrega ||
      cfg.tiempoEntregaDefecto ||
      cotizacion.medioEnvio ||
      'A convenir con el cliente'
    : ''
  const lugarText = isFieldOn('lugarEntrega')
    ? datosExtra.lugarEntrega ||
      cfg.lugarEntregaDefecto ||
      cotizacion.clienteDireccion ||
      'Donde indique el cliente'
    : ''

  setFont(7.8, 'normal', 25)
  doc.text(doc.splitTextToSize(entregaText, fCols[2] - fCols[1] - 4), (fCols[1] + fCols[2]) / 2, valTop + 5.5, {
    align: 'center',
  })
  doc.text(doc.splitTextToSize(lugarText, fCols[3] - fCols[2] - 4), (fCols[2] + fCols[3]) / 2, valTop + 5.5, {
    align: 'center',
  })

  // Totales a la derecha
  const summaryRows = [
    ['SUB - TOTAL', pdfMoneyCorporate(cotizacion.subtotal, negocio), false],
    ...(cotizacion.aplicaImpuesto && Number(cotizacion.montoImpuesto) > 0
      ? [[cotizacion.impuestoNombre || 'IVA', pdfMoneyCorporate(cotizacion.montoImpuesto, negocio), false]]
      : []),
    ...(Number(cotizacion.otrosMonto) > 0
      ? [['OTROS', pdfMoneyCorporate(cotizacion.otrosMonto, negocio), false]]
      : []),
    ['TOTAL', pdfMoneyCorporate(cotizacion.total, negocio), true],
    ...(abonos.length > 0 || Number(cotizacion.totalAbonado) > 0
      ? [
          ['ABONADO', `- ${pdfMoneyCorporate(cotizacion.totalAbonado, negocio)}`, false],
          ['SALDO', pdfMoneyCorporate(cotizacion.saldoPendiente, negocio), true],
        ]
      : []),
  ]

  const sRowH = 6.8
  const totalSummaryH = Math.max(valH, summaryRows.length * sRowH)
  box(fCols[0], y, fCols[3] - fCols[0], 16 + valH, 55, 0.25)
  line(fCols[0], valTop, fCols[3], valTop, 55, 0.22)
  line(fCols[1], y, fCols[1], valTop + valH, 55, 0.22)
  line(fCols[2], y + 6, fCols[2], valTop + valH, 55, 0.22)

  summaryRows.forEach(([label, val, bold], idx) => {
    const ry = valTop + idx * sRowH
    box(fCols[3], ry, fCols[4] - fCols[3], sRowH, 55, bold ? 0.32 : 0.22)
    box(fCols[4], ry, right - fCols[4], sRowH, 55, bold ? 0.32 : 0.22)
    setFont(bold ? 8.6 : 8, 'bold', 20)
    doc.text(label, (fCols[3] + fCols[4]) / 2, ry + 4.6, { align: 'center' })
    doc.text(val, right - 2.5, ry + 4.6, { align: 'right' })
  })

  y = valTop + totalSummaryH + 5

  // Datos de pago y notas si existen y están habilitadas
  const extraFoot = [
    negocio?.datosPago && `Datos de pago: ${negocio.datosPago.replace(/\n+/g, ' · ')}`,
    isFieldOn('garantia') && cotizacion.notasGarantia,
    isFieldOn('notaLegal') && (cotizacion.notaLegal || negocio?.notaLegalDefecto),
  ].filter(Boolean)

  for (const text of extraFoot) {
    setFont(7.6, 'normal', 50)
    const wrapped = doc.splitTextToSize(text, width)
    if (y + wrapped.length * 3.6 > pageHeight - 14) {
      doc.addPage()
      y = 14
    }
    doc.text(wrapped, margin, y, { lineHeightFactor: 1.25 })
    y += wrapped.length * 3.6 + 2
  }

  if (abonos.length > 0) {
    const abonoLines = abonos.map(
      (a, i) =>
        `${i + 1}. ${formatDateShort(a.fechaPago)} · ${a.metodoPago} · ${pdfMoneyCorporate(a.monto, negocio)}${a.referencia ? ' · Ref ' + a.referencia : ''}`,
    )
    setFont(7.4, 'normal', 60)
    doc.text('Abonos: ' + abonoLines.join(' | '), margin, Math.min(y + 1, pageHeight - 14), {
      maxWidth: width,
    })
  }

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page)
    setFont(6.8, 'normal', 110)
    doc.text(
      'Documento comercial de proforma. No sustituye una factura electrónica.',
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' },
    )
    if (suscripcion?.plan !== 'PRO') {
      doc.text('Generado con ProformaSimple', margin, pageHeight - 4.5)
    }
    if (pageCount > 1) {
      doc.text(`${page} / ${pageCount}`, right, pageHeight - 4.5, { align: 'right' })
    }
  }
  doc.setPage(pageCount)

  return { doc, filename: buildPdfFilename(cotizacion, negocio, meta), meta }
}
