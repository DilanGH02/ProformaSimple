import { parsePaymentDetails } from '../../../utils/paymentDetails.js'
import {
  formatDateShort,
  formatQuantity,
  getDocumentTitleMeta,
} from '../../../utils/formatters.js'
import {
  PDF_FONT,
  buildPdfFilename,
  computeExpiryIso,
  createPdf,
  drawBusinessLogo,
  drawPaidStamp,
  hexToRgb,
  pdfMoney,
} from '../shared.js'

export function renderModernaProfab(cotizacion, negocio, suscripcion) {
  const doc = createPdf('a4')
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 8
  const right = pageWidth - margin
  const width = right - margin
  const bottom = pageHeight - 34
  const meta = getDocumentTitleMeta(cotizacion, negocio?.terminoDocumento)
  const number = String(cotizacion.consecutivo || 1).padStart(5, '0')
  const items = cotizacion.items || []
  const abonos = cotizacion.abonos || []
  const generalDescription = cotizacion.descripcionGeneral || cotizacion.descripcion
  const workDescription = generalDescription || items[0]?.descripcion || ''
  const accentRgb = negocio?.colorPrimario ? hexToRgb(negocio.colorPrimario, [31, 31, 31]) : [31, 31, 31]
  const showUnitPrice = negocio?.plantillaConfig?.mostrarPrecioUnitario !== false
  const camposActivos = negocio?.plantillaConfig?.camposActivos || {}
  const isFieldOn = (key) => (key in camposActivos ? Boolean(camposActivos[key]) : true)
  let y = 7

  function textStyle(size = 9, style = 'normal', color = 20) {
    doc.setFont(PDF_FONT, style)
    doc.setFontSize(size)
    if (Array.isArray(color)) doc.setTextColor(color[0], color[1], color[2])
    else doc.setTextColor(color)
  }

  function band(x, top, w, height, shade) {
    if (Array.isArray(shade)) doc.setFillColor(shade[0], shade[1], shade[2])
    else doc.setFillColor(shade)
    doc.rect(x, top, w, height, 'F')
  }

  function outline(x, top, w, height) {
    doc.setDrawColor(92)
    doc.setLineWidth(0.23)
    doc.rect(x, top, w, height)
  }

  function rule(x1, y1, x2, y2, shade = 150, weight = 0.18) {
    if (Array.isArray(shade)) doc.setDrawColor(shade[0], shade[1], shade[2])
    else doc.setDrawColor(shade)
    doc.setLineWidth(weight)
    doc.line(x1, y1, x2, y2)
  }

  function newPageIfNeeded(height) {
    if (y + height <= bottom) return false
    doc.addPage()
    y = 12
    return true
  }

  function sectionHeader(title, x, top, w, shade = 220) {
    band(x, top, w, 7, shade)
    const isDark = Array.isArray(shade)
      ? shade[0] * 0.299 + shade[1] * 0.587 + shade[2] * 0.114 < 120
      : shade < 100
    textStyle(11, 'bold', isDark ? 255 : 20)
    doc.text(title, x + 4, top + 4.9)
  }

  function textPanel(title, lines, x, top, w, minHeight = 17) {
    const height = Math.max(minHeight, 9 + lines.length * 4)
    sectionHeader(title, x, top, w)
    textStyle()
    doc.text(lines, x + 4, top + 11, { lineHeightFactor: 1.26 })
    outline(x, top, w, height)
    return height
  }

  function flowingPanel(title, content) {
    textStyle()
    let lines = doc.splitTextToSize(content, width - 8)
    while (lines.length) {
      newPageIfNeeded(17)
      const count = Math.max(1, Math.floor((bottom - y - 9) / 4))
      y += textPanel(title, lines.slice(0, count), margin, y, width) + 5
      lines = lines.slice(count)
    }
  }

  function drawContactIcon(icon, x, top) {
    doc.setDrawColor(20)
    doc.setLineWidth(0.45)
    if (icon === 'phone') {
      doc.lines([[0.6, 2.1, 1.8, 3.5, 4, 4]], x + 0.6, top + 0.6, [1, 1], 'S')
      doc.line(x + 0.6, top + 0.6, x + 1.5, top + 0.2)
      doc.line(x + 4.6, top + 4.6, x + 5, top + 3.6)
    } else if (icon === 'email') {
      doc.roundedRect(x, top + 0.8, 5, 3.5, 0.35, 0.35)
      doc.line(x + 0.3, top + 1.1, x + 2.5, top + 2.7)
      doc.line(x + 2.5, top + 2.7, x + 4.7, top + 1.1)
    } else {
      doc.line(x + 0.8, top + 2.7, x + 2.5, top + 5.2)
      doc.line(x + 2.5, top + 5.2, x + 4.2, top + 2.7)
      doc.lines([[-0.8, -3.4, 4.2, -3.4, 3.4, 0]], x + 0.8, top + 2.7, [1, 1], 'S')
      doc.circle(x + 2.5, top + 2.1, 0.55)
    }
  }

  const brandWidth = 67
  const brandCenter = margin + brandWidth / 2
  const contacts = [
    negocio?.telefonoWhatsapp && ['phone', negocio.telefonoWhatsapp],
    negocio?.correo && ['email', negocio.correo],
    negocio?.direccion && ['address', negocio.direccion],
  ].filter(Boolean)
  const logoHeight = drawBusinessLogo(doc, negocio?.logoUrl, brandCenter, y, 58, 31)
  const businessName = negocio?.nombre || 'Mi Negocio'
  const legalLine = [negocio?.razonSocial, negocio?.cedulaJuridica && `Céd. ${negocio.cedulaJuridica}`]
    .filter(Boolean)
    .join(' · ')
  const contactX = margin + brandWidth + 8
  const contactTextX = contactX + 9
  textStyle(15, 'bold')
  const brandLines = logoHeight ? [] : doc.splitTextToSize(businessName, brandWidth - 8)
  const nameLines = logoHeight ? doc.splitTextToSize(businessName, right - contactTextX) : []
  textStyle(8.5, 'normal', 75)
  const legalLines = legalLine ? doc.splitTextToSize(legalLine, right - contactTextX) : []
  const brandHeight = logoHeight || brandLines.length * 6.3
  textStyle(11)
  const contactRows = contacts.map(([icon, value]) => {
    const lines = doc.splitTextToSize(value, right - contactTextX)
    return { icon, lines, height: Math.max(7, lines.length * 4.9 + 2) }
  })
  const contactsHeight = contactRows.reduce((sum, row) => sum + row.height, 0)
  const nameHeight = nameLines.length ? nameLines.length * 6.3 + 2 : 0
  const legalHeight = legalLines.length ? legalLines.length * 3.8 + 2 : 0
  const rightBlockHeight = nameHeight + legalHeight + contactsHeight
  const headerHeight = Math.max(31, brandHeight, rightBlockHeight)
  if (brandLines.length) {
    textStyle(15, 'bold')
    doc.text(brandLines, brandCenter, y + (headerHeight - brandHeight) / 2 + 4.5, {
      align: 'center',
      lineHeightFactor: 1.19,
    })
  }
  if (rightBlockHeight) {
    const dividerX = margin + brandWidth
    const dividerHeight = Math.max(22, rightBlockHeight)
    const dividerTop = y + (headerHeight - dividerHeight) / 2
    rule(dividerX, dividerTop, dividerX, dividerTop + dividerHeight, accentRgb, 0.45)
    let contactY = y + (headerHeight - rightBlockHeight) / 2
    if (nameLines.length) {
      textStyle(15, 'bold')
      doc.text(nameLines, contactTextX, contactY + 4.8, { lineHeightFactor: 1.19 })
      contactY += nameHeight
    }
    if (legalLines.length) {
      textStyle(8.5, 'normal', 75)
      doc.text(legalLines, contactTextX, contactY + 3.2, { lineHeightFactor: 1.2 })
      contactY += legalHeight
    }
    textStyle(11)
    for (const { icon, lines, height } of contactRows) {
      drawContactIcon(icon, contactX, contactY + 0.7)
      doc.text(lines, contactTextX, contactY + 4.7, { lineHeightFactor: 1.25 })
      contactY += height
    }
  }
  y += headerHeight + 6
  rule(margin, y, right, y, accentRgb, 0.65)
  y += 6

  // Título y ficha de emisión
  const infoWidth = 59
  const infoX = right - infoWidth
  const titleWidth = width - infoWidth - 7
  const docTerm = cotizacion?.datosExtra?.terminoDocumento || negocio?.terminoDocumento || 'PROFORMA'
  const title =
    meta.tipo === 'RECIBO' || meta.tipo === 'ESTADO_CUENTA'
      ? meta.tituloPdf.replace(/\s+#\d+$/, '')
      : docTerm === 'PRESUPUESTO'
        ? 'PRESUPUESTO'
        : docTerm === 'COTIZACION'
          ? 'COTIZACIÓN'
          : 'PROFORMA'
  textStyle(22, 'bold', accentRgb)
  const titleLines = doc.splitTextToSize(title, titleWidth)
  doc.text(titleLines, margin + titleWidth / 2, y + (titleLines.length > 1 ? 8 : 13), {
    align: 'center',
  })

  if (meta.esPagado) {
    drawPaidStamp(doc, margin + titleWidth / 2, y + 21)
  }

  const issueDate = String(cotizacion.fechaEmision || '').slice(0, 10)
  const expiryIso = computeExpiryIso(issueDate, cotizacion.validezDias)
  const currency = negocio?.moneda || 'CRC'
  const symbol = negocio?.simboloMoneda
  const info = [
    ['Fecha de emisión', formatDateShort(issueDate)],
    ['Válida hasta', expiryIso ? formatDateShort(expiryIso) : '-'],
    ['Moneda', currency === 'CRC' ? '₡' : symbol ? currency + ' (' + symbol + ')' : currency],
  ]
  band(infoX, y, infoWidth, 7, accentRgb)
  textStyle(13, 'bold', 255)
  doc.text('N.º ' + number, infoX + infoWidth / 2, y + 5, { align: 'center' })
  info.forEach(([label, value], index) => {
    const rowY = y + 7 + index * 6
    rule(infoX, rowY, right, rowY)
    textStyle(8.5, 'bold')
    doc.text(label, infoX + 3, rowY + 4)
    textStyle(8.5)
    doc.text(value, right - 3, rowY + 4, { align: 'right' })
  })
  outline(infoX, y, infoWidth, 25)
  y += 31

  // Cliente y descripción del trabajo
  const gap = 7
  const clientWidth = (width - gap) * 0.48
  const workX = margin + clientWidth + gap
  const workWidth = right - workX
  textStyle()
  const workLines = doc.splitTextToSize(workDescription || '-', workWidth - 8)
  const mainWorkLines = workLines.slice(0, 8)
  const clientRowsRaw = [
    ['Nombre', cotizacion.clienteNombre || '-'],
    cotizacion.clienteCompania && ['Compañía', cotizacion.clienteCompania],
    ['Teléfono', cotizacion.clienteTelefono || '-'],
    ['Correo', cotizacion.clienteCorreo || '-'],
    (cotizacion.clienteDireccion || cotizacion.clienteCiudad) && [
      'Dirección',
      [cotizacion.clienteDireccion, cotizacion.clienteCiudad].filter(Boolean).join(', '),
    ],
  ].filter(Boolean)
  const clientRows = clientRowsRaw.map(([label, value]) => [
    label,
    doc.splitTextToSize(value, clientWidth - 32),
  ])
  const rowHeights = clientRows.map(([, lines]) => Math.max(5.5, lines.length * 4 + 1.5))
  const detailsHeight = Math.max(
    7 + rowHeights.reduce((sum, height) => sum + height, 0),
    15 + mainWorkLines.length * 4,
  )
  sectionHeader('Datos del cliente', margin, y, clientWidth)
  let clientY = y + 7
  clientRows.forEach(([label, lines], index) => {
    rule(margin, clientY, margin + clientWidth, clientY)
    textStyle(9, 'bold')
    doc.text(label + ':', margin + 4, clientY + 3.8)
    textStyle()
    doc.text(lines, margin + 28, clientY + 3.8)
    clientY += rowHeights[index]
  })
  outline(margin, y, clientWidth, detailsHeight)
  sectionHeader('Detalles del trabajo', workX, y, workWidth)
  textStyle(9, 'bold')
  doc.text('Descripción general:', workX + 4, y + 11)
  textStyle()
  doc.text(mainWorkLines, workX + 4, y + 15)
  outline(workX, y, workWidth, detailsHeight)
  y += detailsHeight + 6
  if (generalDescription && workLines.length > mainWorkLines.length) {
    flowingPanel(
      'Descripción general (continuación)',
      workLines.slice(mainWorkLines.length).join('\n'),
    )
  }

  // Tabla de líneas
  const columns = showUnitPrice
    ? [
        margin,
        margin + 12,
        margin + width * 0.56,
        margin + width * 0.68,
        margin + width * 0.84,
        right,
      ]
    : [margin, margin + 12, margin + width * 0.70, margin + width * 0.82, right]
  const center = (column) => (columns[column] + columns[column + 1]) / 2

  function tableHeader() {
    band(margin, y, width, 7, accentRgb)
    textStyle(9, 'bold', 255)
    doc.text('#', center(0), y + 4.8, { align: 'center' })
    doc.text('Descripción', columns[1] + 3, y + 4.8)
    const headings = showUnitPrice ? ['Cantidad', 'Precio unitario', 'Total'] : ['Cantidad', 'Total']
    headings.forEach((label, index) => {
      doc.text(label, center(index + 2), y + 4.8, { align: 'center' })
    })
    columns.slice(1, -1).forEach((x) => rule(x, y, x, y + 7, 150))
    y += 7
  }

  newPageIfNeeded(14)
  tableHeader()
  for (let index = 0; index < Math.max(12, items.length); index++) {
    const item = items[index]
    textStyle(8.8)
    const lines = doc.splitTextToSize(item?.descripcion || '', columns[2] - columns[1] - 6)
    const height = Math.max(5.4, lines.length * 3.65 + 1.8)
    if (newPageIfNeeded(height)) tableHeader()
    outline(margin, y, width, height)
    columns.slice(1, -1).forEach((x) => rule(x, y, x, y + height, 115))
    textStyle(8.8)
    doc.text(String(index + 1), center(0), y + 3.8, { align: 'center' })
    if (item) {
      const amount = pdfMoney(item.monto, negocio)
      doc.text(lines, columns[1] + 3, y + 3.8)
      doc.text(formatQuantity(item.cantidad), center(2), y + 3.8, { align: 'center' })
      if (showUnitPrice) {
        doc.text(pdfMoney(item.precioUnitario ?? item.monto, negocio), columns[4] - 3, y + 3.8, {
          align: 'right',
        })
      }
      doc.text(amount, right - 3, y + 3.8, { align: 'right' })
    }
    y += height
  }
  y += 8

  // Observaciones y totales
  const totalWidth = 72
  const totalX = right - totalWidth
  const notesWidth = width - totalWidth - gap
  textStyle()
  const combinedNotes = [
    isFieldOn('garantia') ? cotizacion.notasGarantia : '',
    isFieldOn('notaLegal') ? cotizacion.notaLegal : '',
  ]
    .filter(Boolean)
    .join('\n')
  const notes = doc.splitTextToSize(combinedNotes || '-', notesWidth - 8)
  const firstNotes = notes.slice(0, 6)
  const totals = [['Subtotal', pdfMoney(cotizacion.subtotal, negocio)]]
  if (cotizacion.aplicaImpuesto && Number(cotizacion.montoImpuesto) > 0) {
    totals.push([
      'Impuesto (' +
        (cotizacion.impuestoNombre || 'IVA') +
        ' ' +
        Number(cotizacion.impuestoPorcentaje || 0) +
        '%)',
      pdfMoney(cotizacion.montoImpuesto, negocio),
    ])
  }
  if (Number(cotizacion.otrosMonto) > 0) {
    totals.push(['Otros cargos', pdfMoney(cotizacion.otrosMonto, negocio)])
  }
  totals.push(['Total', pdfMoney(cotizacion.total, negocio), true])
  if (abonos.length || Number(cotizacion.totalAbonado) > 0) {
    totals.push(['Total abonado', '- ' + pdfMoney(cotizacion.totalAbonado, negocio)])
    totals.push(['Saldo pendiente', pdfMoney(cotizacion.saldoPendiente, negocio), true])
  }
  const totalsHeight = totals.length * 7
  newPageIfNeeded(Math.max(totalsHeight, 9 + firstNotes.length * 4))
  const notesHeight = textPanel('Observaciones / Condiciones', firstNotes, margin, y, notesWidth)
  totals.forEach(([label, value, highlighted], index) => {
    const rowY = y + index * 7
    if (highlighted) band(totalX, rowY, totalWidth, 7, accentRgb)
    else rule(totalX, rowY, right, rowY)
    textStyle(highlighted ? 11 : 8.6, highlighted ? 'bold' : 'normal', highlighted ? 255 : 20)
    doc.text(label, totalX + 3, rowY + 4.8)
    doc.text(value, right - 3, rowY + 4.8, { align: 'right' })
  })
  outline(totalX, y, totalWidth, totalsHeight)
  y += Math.max(notesHeight, totalsHeight) + 7
  if (notes.length > firstNotes.length) {
    flowingPanel(
      'Observaciones / Condiciones (continuación)',
      notes.slice(firstNotes.length).join('\n'),
    )
  }

  const payment = parsePaymentDetails(negocio?.datosPago)
  const methods = []
  if (payment.sinpe || payment.sinpeName) {
    methods.push({
      icon: 'phone',
      title: 'SINPE Móvil',
      details: [payment.sinpe, payment.sinpeName].filter(Boolean),
    })
  }
  if (payment.bank || payment.account || payment.holder) {
    methods.push({
      icon: 'bank',
      title: payment.bank || 'Transferencia bancaria',
      details: [payment.account, payment.holder && 'A nombre de: ' + payment.holder].filter(Boolean),
    })
  }
  if (payment.checkPayee || payment.checkNote) {
    methods.push({
      icon: 'check',
      title: 'Cheque',
      details: [
        payment.checkPayee && 'A nombre de: ' + payment.checkPayee,
        payment.checkNote,
      ].filter(Boolean),
    })
  }

  function drawPaymentIcon(icon, x, top) {
    doc.setDrawColor(25)
    doc.setLineWidth(0.45)
    if (icon === 'card') {
      doc.roundedRect(x, top + 1, 7, 5, 0.6, 0.6)
      doc.line(x, top + 2.7, x + 7, top + 2.7)
      doc.line(x + 1, top + 4.6, x + 2.6, top + 4.6)
    } else if (icon === 'phone') {
      doc.roundedRect(x + 1.3, top, 4.5, 7, 0.6, 0.6)
      doc.line(x + 2.7, top + 1, x + 4.4, top + 1)
      doc.line(x + 3.1, top + 6, x + 4, top + 6)
    } else if (icon === 'check') {
      doc.roundedRect(x, top + 1, 7, 5, 0.6, 0.6)
      doc.line(x + 1.1, top + 2.6, x + 5.8, top + 2.6)
      doc.line(x + 1.1, top + 4.2, x + 4.2, top + 4.2)
    } else {
      doc.triangle(x, top + 2.3, x + 3.5, top, x + 7, top + 2.3)
      for (const offset of [1.3, 3.5, 5.7]) {
        doc.line(x + offset, top + 2.3, x + offset, top + 5.6)
      }
      doc.rect(x, top + 5.6, 7, 1)
    }
  }

  if (methods.length) {
    const headingWidth = methods.length >= 3 ? 46 : 58
    const availableWidth = width - headingWidth
    const cols = methods.map((method) => {
      const columnWidth =
        methods.length === 1
          ? availableWidth
          : methods.length === 2
            ? method.icon === 'phone'
              ? 52
              : availableWidth - 52
            : availableWidth / methods.length
      const textWidth = Math.max(22, columnWidth - 18)
      textStyle(methods.length >= 3 ? 8.8 : 9.5, 'bold')
      const titleLinesLocal = doc.splitTextToSize(method.title, textWidth)
      textStyle(methods.length >= 3 ? 8 : 8.8)
      const detailLines = method.details.flatMap((detail) => doc.splitTextToSize(detail, textWidth))
      return { ...method, columnWidth, titleLines: titleLinesLocal, detailLines }
    })
    const visibleLines = Math.max(
      ...cols.map(({ titleLines: tl, detailLines }) => Math.min(7, tl.length + detailLines.length)),
    )
    const height = Math.max(18, 6 + visibleLines * 4)
    newPageIfNeeded(height)
    doc.setDrawColor(75)
    doc.setLineWidth(0.3)
    doc.roundedRect(margin, y, width, height, 1, 1)
    drawPaymentIcon('card', margin + (methods.length >= 3 ? 4.5 : 7), y + (height - 7) / 2)
    textStyle(methods.length >= 3 ? 9.5 : 11, 'bold')
    doc.text('Formas de pago:', margin + (methods.length >= 3 ? 13.5 : 18), y + height / 2 + 1.4)

    let x = margin + headingWidth
    const overflow = []
    cols.forEach(({ icon, columnWidth, titleLines: tl, detailLines }) => {
      const tSlice = tl.slice(0, 7)
      const details = detailLines.slice(0, 7 - tSlice.length)
      const textY = y + (height - (tSlice.length + details.length) * 4) / 2 + 3
      rule(x, y + 4, x, y + height - 4, 25, 0.3)
      drawPaymentIcon(icon, x + 4.5, y + (height - 7) / 2)
      textStyle(methods.length >= 3 ? 8.8 : 9.5, 'bold')
      doc.text(tSlice, x + 14, textY, { lineHeightFactor: 1.19 })
      textStyle(methods.length >= 3 ? 8 : 8.8)
      if (details.length)
        doc.text(details, x + 14, textY + tSlice.length * 4, { lineHeightFactor: 1.26 })
      overflow.push(...tl.slice(tSlice.length), ...detailLines.slice(details.length))
      x += columnWidth
    })
    y += height + 6
    if (overflow.length) flowingPanel('Formas de pago (continuación)', overflow.join('\n'))
  }

  if (payment.other) {
    flowingPanel(methods.length ? 'Otros datos de pago' : 'Formas de pago', payment.other)
  }

  if (abonos.length) {
    const history = abonos.map((abono, index) =>
      [
        String(index + 1) + '. ' + formatDateShort(abono.fechaPago),
        abono.metodoPago,
        pdfMoney(abono.monto, negocio),
        abono.referencia && 'Ref: ' + abono.referencia,
        abono.nota,
      ]
        .filter(Boolean)
        .join(' | '),
    )
    flowingPanel('Detalle de abonos registrados', history.join('\n'))
  }

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page)
    if (page === pageCount) {
      const thankYouY = pageHeight - 25
      rule(margin, thankYouY, margin + 43, thankYouY, 30, 0.35)
      rule(right - 43, thankYouY, right, thankYouY, 30, 0.35)
      textStyle(12, 'italic')
      doc.text('¡Gracias por confiar en nosotros!', pageWidth / 2, thankYouY + 0.7, {
        align: 'center',
      })
    }
    textStyle(7.4)
    doc.text(
      'Este documento comercial no sustituye una factura electrónica ni constituye un comprobante fiscal.',
      pageWidth / 2,
      pageHeight - 12,
      { align: 'center' },
    )
    if (suscripcion?.plan !== 'PRO') doc.text('Generado con Salcot', margin, pageHeight - 6)
    if (pageCount > 1) doc.text(page + ' / ' + pageCount, right, pageHeight - 6, { align: 'right' })
  }
  doc.setPage(pageCount)

  return { doc, filename: buildPdfFilename(cotizacion, negocio, meta), meta }
}
