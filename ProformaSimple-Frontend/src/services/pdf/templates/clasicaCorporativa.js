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
  formatDateSlash,
  hexToRgb,
  pdfMoneyCorporate,
  tintRgb,
} from '../shared.js'

/**
 * Plantilla Clásica Corporativa (formato empresarial formal tipo hoja de cálculo).
 * Incluye:
 *  - Encabezado de 3 columnas: Logo | Razón social + Cédula + Nombre + Teléfono + Correo | Título + Ficha derecha
 *  - Bloque "Cotizar para" (Nombre, Compañía, Dirección, Ciudad, Teléfono)
 *  - Comentarios o instrucciones especiales
 *  - Franja de 4 columnas: VENDEDOR | NÚMERO DE ORDEN DE COMPRA | MEDIO DE ENVÍO | TÉRMINOS
 *  - Tabla de ítems con altura mínima balanceada (CANTIDAD | DESCRIPCIÓN | PRECIO POR UNIDAD | PRECIO)
 *  - Pie de tabla: Cuadro de instrucciones de pago (izq.) + Totales con Subtotal, Tipo Impositivo,
 *    Impuesto sobre Ventas, Otros, Total (y Abonado/Saldo si aplica)
 *  - Pie de página con NOTA legal destacada en rojo
 */
export function renderClasicaCorporativa(cotizacion, negocio, suscripcion) {
  const doc = createPdf('a4')
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 12
  const right = pageWidth - margin
  const width = right - margin
  const footerReserve = 34
  const meta = getDocumentTitleMeta(cotizacion, negocio?.terminoDocumento)
  const items = cotizacion.items || []
  const abonos = cotizacion.abonos || []
  const showUnitPrice = negocio?.plantillaConfig?.mostrarPrecioUnitario !== false
  const hasCustomColor = Boolean(
    negocio?.colorPrimario && negocio.colorPrimario.toLowerCase() !== '#1f2937',
  )
  const accentRgb = hasCustomColor ? hexToRgb(negocio.colorPrimario, [31, 41, 55]) : [31, 41, 55]
  const camposActivos = negocio?.plantillaConfig?.camposActivos || {}
  const isFieldOn = (key) => (key in camposActivos ? Boolean(camposActivos[key]) : true)
  // Tinte azul-gris corporativo clásico estilo Excel cuando se usa color nativo/carbón
  const softFill = hasCustomColor ? tintRgb(accentRgb, 0.87) : [220, 230, 241]
  const midFill = [218, 222, 228]
  const dateAccent = hasCustomColor ? accentRgb : [21, 128, 61]
  let y = 10

  function drawAccountingMoney(cellX, cellW, baselineY, amount, { dashIfZero = false, bold = false, negative = false } = {}) {
    const num = Number(amount || 0)
    const simbolo = negocio?.simboloMoneda || '₡'
    setFont(bold ? 8.4 : 8, bold ? 'bold' : 'normal', 20)
    doc.text(negative ? `-${simbolo}` : simbolo, cellX + 2.2, baselineY)
    if (dashIfZero && Math.abs(num) < 0.005) {
      doc.text('-', cellX + cellW - 2.4, baselineY, { align: 'right' })
      return
    }
    const formatted = new Intl.NumberFormat('es-CR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(num))
    doc.text(formatted, cellX + cellW - 2.4, baselineY, { align: 'right' })
  }

  function setFont(size = 8.5, style = 'normal', color = 25) {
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

  function drawBox(x, top, w, h, shade = 45, weight = 0.25) {
    doc.setDrawColor(shade)
    doc.setLineWidth(weight)
    doc.rect(x, top, w, h)
  }

  function line(x1, y1, x2, y2, shade = 45, weight = 0.22) {
    doc.setDrawColor(shade)
    doc.setLineWidth(weight)
    doc.line(x1, y1, x2, y2)
  }

  // ---------------------------------------------------------------------------
  // 1. ENCABEZADO DE 3 COLUMNAS
  // ---------------------------------------------------------------------------
  const logoBoxW = 34
  const rightMetaW = 66
  const centerX = margin + logoBoxW + 3
  const centerW = width - logoBoxW - rightMetaW - 6

  const logoH = drawBusinessLogo(doc, negocio?.logoUrl, margin + logoBoxW / 2, y, logoBoxW - 4, 22)
  if (!logoH) {
    fillRect(margin, y + 1, 24, 20, softFill)
    drawBox(margin, y + 1, 24, 20, 175, 0.2)
    setFont(12, 'bold', accentRgb)
    const initials = (negocio?.nombre || 'PF')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('')
    doc.text(initials || 'PF', margin + 12, y + 13, { align: 'center' })
  }

  // Bloque central: Razón social, cédula, nombre comercial, teléfono, correo
  const centerLines = [
    negocio?.razonSocial && { text: negocio.razonSocial, size: 9.8, style: 'bold' },
    negocio?.cedulaJuridica && { text: negocio.cedulaJuridica, size: 9.2, style: 'bold' },
    negocio?.nombre && { text: negocio.nombre, size: 9.4, style: 'bold' },
    negocio?.telefonoWhatsapp && {
      text: `Teléfono ${negocio.telefonoWhatsapp}`,
      size: 8.8,
      style: 'bold',
    },
    negocio?.correo && { text: negocio.correo, size: 8.6, style: 'bold' },
    negocio?.direccion && { text: negocio.direccion, size: 7.8, style: 'normal' },
  ].filter(Boolean)

  let cy = y + 4
  for (const row of centerLines) {
    setFont(row.size, row.style, 20)
    const wrapped = doc.splitTextToSize(row.text, centerW)
    doc.text(wrapped, centerX + centerW / 2, cy, { align: 'center', lineHeightFactor: 1.15 })
    cy += wrapped.length * 4.1
  }

  // Bloque derecho: Título + FECHA + Id. de cliente + Válida hasta + Preparado por
  const rightColX = right - rightMetaW
  const docTerm = cotizacion?.datosExtra?.terminoDocumento || negocio?.terminoDocumento || 'COTIZACION'
  const docTitle =
    meta.tipo === 'RECIBO'
      ? 'RECIBO DE DINERO'
      : meta.tipo === 'ESTADO_CUENTA'
        ? 'ESTADO DE CUENTA'
        : docTerm === 'PROFORMA'
          ? 'PROFORMA'
          : docTerm === 'PRESUPUESTO'
            ? 'PRESUPUESTO'
            : 'COTIZACIÓN'

  setFont(19, 'bold', [190, 196, 206])
  doc.text(docTitle, right, y + 7, { align: 'right' })

  const issueDate = String(cotizacion.fechaEmision || '').slice(0, 10)
  const expiryIso = computeExpiryIso(issueDate, cotizacion.validezDias)
  const vendedorFinal = cotizacion.vendedor || negocio?.vendedorDefecto || ''
  const clienteIdText = cotizacion.clienteCodigo || 'N/A'

  let ry = y + 12.5
  const labelRightX = rightColX + 34
  const valBoxX = labelRightX + 2
  const valBoxW = right - valBoxX

  // Número discreto si existe consecutivo
  setFont(7.6, 'bold', 70)
  doc.text('N.º', labelRightX, ry, { align: 'right' })
  setFont(8.2, 'bold', 25)
  doc.text(cotizacion.consecutivoLabel || `#${String(cotizacion.consecutivo || 1).padStart(4, '0')}`, valBoxX + valBoxW / 2, ry, {
    align: 'center',
  })
  ry += 4.6

  // FECHA
  setFont(7.8, 'bold', 25)
  doc.text('FECHA', labelRightX, ry, { align: 'right' })
  setFont(8.4, 'bold', dateAccent)
  doc.text(formatDateSlash(issueDate), valBoxX + valBoxW / 2, ry, { align: 'center' })
  ry += 5.2

  // Id. de cliente
  setFont(7.6, 'normal', 40)
  doc.text('Id. de cliente', labelRightX, ry, { align: 'right' })
  fillRect(valBoxX, ry - 3.3, valBoxW, 4.4, midFill)
  setFont(7.8, 'bold', 25)
  doc.text(clienteIdText, valBoxX + valBoxW / 2, ry, { align: 'center' })
  ry += 6.2

  // Cotización válida hasta
  setFont(7.5, 'italic', 40)
  doc.text('Cotización válida hasta:', labelRightX, ry, { align: 'right' })
  setFont(7.8, 'normal', 25)
  doc.text(expiryIso ? formatDateSlash(expiryIso) : '', valBoxX + valBoxW / 2, ry, { align: 'center' })
  ry += 4.6

  // Preparado por (siempre visible en la ficha derecha del formato clásico)
  setFont(7.5, 'italic', 40)
  doc.text('Preparado por:', labelRightX, ry, { align: 'right' })
  fillRect(valBoxX, ry - 3.3, valBoxW, 4.4, midFill)
  setFont(7.8, 'bold', 25)
  doc.text(isFieldOn('vendedor') ? vendedorFinal : '', valBoxX + valBoxW / 2, ry, { align: 'center' })

  if (meta.esPagado) {
    drawPaidStamp(doc, right - 21, ry + 10.5)
  }

  // ---------------------------------------------------------------------------
  // 2. BLOQUE "COTIZAR PARA"
  // ---------------------------------------------------------------------------
  const logoBottom = y + (logoH || 21)
  const quoteForTop = Math.max(logoBottom + 7.5, cy + 4)
  let qy = quoteForTop
  const quoteForLabelW = 24
  const quoteForValW = 86

  setFont(8.8, 'bold', 20)
  doc.text('Cotizar para', margin, qy)
  qy += 4.4

  const clientFields = [
    ['Nombre:', cotizacion.clienteNombre || ''],
    ['Compañía:', cotizacion.clienteCompania || ''],
    ['Dirección:', cotizacion.clienteDireccion || ''],
    ['Ciudad:', cotizacion.clienteCiudad || ''],
    ['Teléfono:', cotizacion.clienteTelefono || ''],
    ...(cotizacion.clienteCorreo ? [['Correo:', cotizacion.clienteCorreo]] : []),
  ]

  for (const [label, val] of clientFields) {
    setFont(7.8, 'italic', 35)
    doc.text(label, margin, qy)
    fillRect(margin + quoteForLabelW, qy - 3.1, quoteForValW, 4.3, midFill)
    setFont(8, label === 'Nombre:' ? 'bold' : 'normal', 20)
    const clipped = doc.splitTextToSize(String(val || ''), quoteForValW - 4)[0] || ''
    doc.text(clipped, margin + quoteForLabelW + 2, qy)
    qy += 4.3
  }

  y = Math.max(qy + 3.5, ry + (meta.esPagado ? 20 : 6))

  // ---------------------------------------------------------------------------
  // 3. COMENTARIOS O INSTRUCCIONES ESPECIALES
  // ---------------------------------------------------------------------------
  setFont(7.8, 'bold', 20)
  doc.text('Comentarios o instrucciones especiales:', margin, y)
  y += 3.8
  const commentText = cotizacion.descripcionGeneral || cotizacion.notasGarantia || ''
  if (commentText) {
    setFont(8, 'normal', 30)
    const commentLines = doc.splitTextToSize(commentText, width)
    doc.text(commentLines, margin, y, { lineHeightFactor: 1.25 })
    y += commentLines.length * 3.8 + 2
  } else {
    y += 2.5
  }

  // ---------------------------------------------------------------------------
  // 4. FRANJA CLÁSICA DE 4 COLUMNAS (siempre fija en formato empresarial)
  // ---------------------------------------------------------------------------
  const stripColumns = [
    {
      header: 'VENDEDOR',
      value: isFieldOn('vendedor') ? vendedorFinal : '',
      weight: 0.19,
    },
    {
      header: 'NÚMERO DE ORDEN DE COMPRA',
      value: isFieldOn('ordenCompra') ? cotizacion.ordenCompra || '' : '',
      weight: 0.31,
    },
    {
      header: 'MEDIO DE ENVÍO',
      value: isFieldOn('medioEnvio') ? cotizacion.medioEnvio || '' : '',
      weight: 0.25,
    },
    {
      header: 'TÉRMINOS',
      value: isFieldOn('terminos') ? cotizacion.terminos || '' : '',
      weight: 0.25,
    },
  ]

  {
    const stripHeaderH = 6.2
    const stripValH = 7.0

    fillRect(margin, y, width, stripHeaderH, softFill)
    drawBox(margin, y, width, stripHeaderH + stripValH, 20, 0.32)
    line(margin, y + stripHeaderH, right, y + stripHeaderH, 20, 0.26)

    let colX = margin
    stripColumns.forEach((col, i) => {
      const colW = width * col.weight
      const cx = colX + colW / 2
      if (i > 0) {
        line(colX, y, colX, y + stripHeaderH + stripValH, 20, 0.26)
      }
      setFont(7.1, 'bold', 15)
      doc.text(col.header, cx, y + 4.1, { align: 'center' })
      setFont(8, 'normal', 20)
      const valLine = doc.splitTextToSize(col.value || '', colW - 3)[0] || ''
      doc.text(valLine, cx, y + stripHeaderH + 4.7, { align: 'center' })
      colX += colW
    })
    y += stripHeaderH + stripValH + 4.5
  }

  // ---------------------------------------------------------------------------
  // 5. TABLA DE ÍTEMS (CANTIDAD | DESCRIPCIÓN | PRECIO POR UNIDAD | PRECIO)
  // ---------------------------------------------------------------------------
  const cols = showUnitPrice
    ? [margin, margin + width * 0.13, margin + width * 0.62, margin + width * 0.81, right]
    : [margin, margin + width * 0.14, margin + width * 0.78, right]

  const tableHeaderH = 6.6
  function drawTableHeader() {
    fillRect(margin, y, width, tableHeaderH, softFill)
    drawBox(margin, y, width, tableHeaderH, 20, 0.32)
    cols.slice(1, -1).forEach((x) => line(x, y, x, y + tableHeaderH, 20, 0.26))
    setFont(7.6, 'bold', 15)
    doc.text('CANTIDAD', (cols[0] + cols[1]) / 2, y + 4.4, { align: 'center' })
    doc.text('DESCRIPCIÓN', (cols[1] + cols[2]) / 2, y + 4.4, { align: 'center' })
    if (showUnitPrice) {
      doc.text('PRECIO POR UNIDAD', (cols[2] + cols[3]) / 2, y + 4.4, { align: 'center' })
      doc.text('PRECIO', (cols[3] + cols[4]) / 2, y + 4.4, { align: 'center' })
    } else {
      doc.text('PRECIO', (cols[2] + cols[3]) / 2, y + 4.4, { align: 'center' })
    }
    y += tableHeaderH
  }

  drawTableHeader()
  let tableBodyStartY = y
  const maxBodyBottomFirstPage = pageHeight - 86

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    setFont(8.2, 'normal', 20)
    const descW = cols[2] - cols[1] - 5
    const descLines = doc.splitTextToSize(item.descripcion || '', descW)
    const rowH = Math.max(5.8, descLines.length * 3.8 + 2)

    if (y + rowH > pageHeight - footerReserve) {
      // Cerrar marco de la página actual antes de saltar
      drawBox(margin, tableBodyStartY, width, y - tableBodyStartY, 20, 0.3)
      cols.slice(1, -1).forEach((x) => line(x, tableBodyStartY, x, y, 20, 0.24))
      doc.addPage()
      y = 14
      drawTableHeader()
      tableBodyStartY = y
    }

    // Separador sutil en la columna de PRECIO (estilo hoja contable Excel)
    const priceColStartX = showUnitPrice ? cols[3] : cols[2]
    if (i > 0) {
      line(margin, y, priceColStartX, y, 225, 0.14)
      line(priceColStartX, y, right, y, 130, 0.18)
    }

    setFont(8.2, 'normal', 20)
    doc.text(formatQuantity(item.cantidad), (cols[0] + cols[1]) / 2, y + 4, { align: 'center' })
    doc.text(descLines, cols[1] + 2.5, y + 4, { lineHeightFactor: 1.22 })
    if (showUnitPrice) {
      drawAccountingMoney(cols[2], cols[3] - cols[2], y + 4, item.precioUnitario ?? item.monto)
      drawAccountingMoney(cols[3], cols[4] - cols[3], y + 4, item.monto)
    } else {
      drawAccountingMoney(cols[2], cols[3] - cols[2], y + 4, item.monto)
    }

    y += rowH
  }

  // Estirar limpiamente la caja de la tabla para mantener balance corporativo de hoja llena
  const minTableBottom = Math.min(maxBodyBottomFirstPage, pageHeight - 84)
  if (doc.getNumberOfPages() === 1 && y < minTableBottom) {
    // Rellenar renglones contables discretos en la columna PRECIO igual que el formato clásico
    const priceColStartX = showUnitPrice ? cols[3] : cols[2]
    const priceColW = right - priceColStartX
    const emptyRowH = 5.4
    let fy = y
    while (fy + emptyRowH <= minTableBottom + 0.5) {
      line(priceColStartX, fy, right, fy, 150, 0.16)
      drawAccountingMoney(priceColStartX, priceColW, fy + 3.8, 0, { dashIfZero: true })
      fy += emptyRowH
    }
    y = Math.max(minTableBottom, fy)
  }

  // Marco exterior y divisores verticales del cuerpo de la tabla
  drawBox(margin, tableBodyStartY, width, y - tableBodyStartY, 20, 0.32)
  cols.slice(1, -1).forEach((x) => line(x, tableBodyStartY, x, y, 20, 0.26))

  // ---------------------------------------------------------------------------
  // 6. PIE DE TABLA: INSTRUCCIONES DE PAGO (IZQ) + TOTALES (DER)
  // ---------------------------------------------------------------------------
  const taxPct = Number(cotizacion.impuestoPorcentaje || 0)
  const taxLabel =
    cotizacion.aplicaImpuesto && taxPct > 0
      ? `${cotizacion.impuestoNombre || 'IVA'} ${taxPct}%`
      : ''

  const totalRows = [
    { label: 'SUB TOTAL', money: Number(cotizacion.subtotal || 0), bold: false, highlight: true },
    { label: 'TIPO IMPOSITIVO', text: taxLabel, bold: false },
    {
      label: 'IMPUESTO SOBRE VENTAS',
      money: cotizacion.aplicaImpuesto ? Number(cotizacion.montoImpuesto || 0) : 0,
      dashIfZero: true,
      bold: false,
    },
    {
      label: 'OTROS',
      money: Number(cotizacion.otrosMonto) > 0 ? Number(cotizacion.otrosMonto) : null,
      text: '',
      bold: false,
    },
    { label: 'TOTAL', money: Number(cotizacion.total || 0), bold: true, highlight: true },
  ]

  if (abonos.length > 0 || Number(cotizacion.totalAbonado) > 0) {
    totalRows.push({
      label: 'TOTAL ABONADO',
      money: Number(cotizacion.totalAbonado || 0),
      negative: true,
      bold: false,
    })
    totalRows.push({
      label: 'SALDO PENDIENTE',
      money: Number(cotizacion.saldoPendiente || 0),
      bold: true,
      highlight: true,
    })
  }

  const totalRowH = 5.6
  const totalsBlockH = totalRows.length * totalRowH

  if (y + totalsBlockH + 26 > pageHeight - 10) {
    doc.addPage()
    y = 14
  }

  const leftBoxW = width * 0.46
  const totalsValX = showUnitPrice ? cols[3] : cols[2]
  const totalsValW = right - totalsValX

  // Recuadro izquierdo: Instrucciones de pago (cheque / SINPE / IBAN)
  const paymentText =
    negocio?.datosPago?.trim() ||
    [
      negocio?.razonSocial && `Favor emitir pago a nombre de: ${negocio.razonSocial}`,
      negocio?.cedulaJuridica && `Cédula ${negocio.cedulaJuridica}`,
    ]
      .filter(Boolean)
      .join('\n')

  if (paymentText) {
    const payLines = doc.splitTextToSize(paymentText, leftBoxW - 6)
    const payBoxH = Math.max(totalsBlockH * 0.78, payLines.length * 4 + 7)
    drawBox(margin, y + 3, leftBoxW, payBoxH, 20, 0.32)
    setFont(8, 'normal', 20)
    const textHeight = payLines.length * 3.9
    const payTextY = y + 3 + Math.max(4.5, (payBoxH - textHeight) / 2 + 2.5)
    doc.text(payLines, margin + leftBoxW / 2, payTextY, {
      align: 'center',
      lineHeightFactor: 1.28,
    })
  }

  // Columna derecha de totales con alineación contable (₡ izquierda, monto derecha)
  totalRows.forEach((row, index) => {
    const rowY = y + index * totalRowH
    if (row.highlight) {
      fillRect(totalsValX, rowY, totalsValW, totalRowH, softFill)
    }
    drawBox(totalsValX, rowY, totalsValW, totalRowH, 20, row.bold ? 0.34 : 0.26)
    setFont(row.bold ? 8.4 : 7.6, row.bold ? 'bold' : 'normal', 15)
    doc.text(row.label, totalsValX - 2.5, rowY + 3.9, { align: 'right' })
    if (typeof row.money === 'number') {
      drawAccountingMoney(totalsValX, totalsValW, rowY + 3.9, row.money, {
        dashIfZero: row.dashIfZero,
        bold: row.bold,
        negative: row.negative,
      })
    } else if (row.text) {
      setFont(row.bold ? 8.4 : 8, row.bold ? 'bold' : 'normal', 20)
      doc.text(row.text, right - 2.4, rowY + 3.9, { align: 'right' })
    }
  })

  y += Math.max(totalsBlockH, 24) + 5

  // Si hay abonos registrados, listar detalle compacto
  if (abonos.length > 0) {
    const historyLines = abonos.map((abono, idx) =>
      [
        `${idx + 1}. ${formatDateShort(abono.fechaPago)}`,
        abono.metodoPago,
        pdfMoneyCorporate(abono.monto, negocio),
        abono.referencia && `Ref: ${abono.referencia}`,
        abono.nota,
      ]
        .filter(Boolean)
        .join(' · '),
    )
    const needed = 6 + historyLines.length * 3.8
    if (y + needed > pageHeight - 24) {
      doc.addPage()
      y = 14
    }
    setFont(7.6, 'bold', 30)
    doc.text('DETALLE DE ABONOS REGISTRADOS:', margin, y)
    y += 3.8
    setFont(7.5, 'normal', 45)
    for (const hl of historyLines) {
      doc.text(hl, margin, y)
      y += 3.6
    }
    y += 2.5
  }

  // ---------------------------------------------------------------------------
  // 7. NOTA LEGAL EN ROJO (solo si interruptor `notaLegal` está activo)
  // ---------------------------------------------------------------------------
  const legalNote = isFieldOn('notaLegal')
    ? cotizacion.notaLegal || negocio?.notaLegalDefecto || ''
    : ''
  if (legalNote) {
    setFont(7.6, 'normal', [185, 28, 28])
    const noteLines = doc.splitTextToSize(legalNote, width)
    const needed = 6 + noteLines.length * 3.7
    if (y + needed > pageHeight - 14) {
      doc.addPage()
      y = 16
    }
    setFont(7.8, 'bold', 25)
    doc.text('NOTA', margin, y)
    y += 3.8
    setFont(7.6, 'bold', [185, 28, 28])
    doc.text(noteLines, margin, y, { lineHeightFactor: 1.28 })
    y += noteLines.length * 3.8 + 2
  }

  // Marca de agua (solo Plan Gratis) y paginación
  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page)
    setFont(6.8, 'normal', 110)
    doc.text(
      'Documento comercial de cotización. No sustituye una factura electrónica.',
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' },
    )
    if (suscripcion?.plan !== 'PRO') {
      doc.text('Generado con Salcot', margin, pageHeight - 4.5)
    }
    if (pageCount > 1) {
      doc.text(`${page} / ${pageCount}`, right, pageHeight - 4.5, { align: 'right' })
    }
  }
  doc.setPage(pageCount)

  return { doc, filename: buildPdfFilename(cotizacion, negocio, meta), meta }
}
