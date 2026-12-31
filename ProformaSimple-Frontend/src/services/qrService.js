import QRCode from 'qrcode'
import {
  createPdf,
  drawBusinessLogo,
  PDF_FONT,
  resolveLogoForPdf,
} from './pdf/shared.js'
import { formatDateShort, formatMoney } from '../utils/formatters.js'
import { getCategoriaMeta, getOperationalStatusMeta, getPublicQrUrl } from '../data/inventarioDemo.js'

export async function generateQrDataUrl(text, width = 320) {
  return QRCode.toDataURL(String(text || ''), {
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f111a',
      light: '#ffffff',
    },
  })
}

/**
 * Genera una hoja A4 lista para imprimir en papel adhesivo con etiquetas QR
 * para pegar directamente en extintores o equipos de clientes.
 */
export async function buildQrStickersPdf(equipos = [], negocio = null) {
  const doc = createPdf('a4')
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 12
  const cols = 2
  const gapX = 6
  const gapY = 6
  const cardW = (pageW - margin * 2 - gapX * (cols - 1)) / cols
  const cardH = 48

  const businessName = negocio?.nombre || 'Salcot'
  const businessPhone = negocio?.telefonoWhatsapp || ''

  let col = 0
  let y = margin + 10

  const drawHeader = () => {
    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(11)
    doc.setTextColor(25)
    doc.text(`Etiquetas QR de inventario — ${businessName}`, margin, margin + 4)
    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.text('Imprime en papel adhesivo y pega una etiqueta en cada equipo o activo.', margin, margin + 8)
  }

  drawHeader()

  for (const eq of equipos) {
    if (y + cardH > pageH - margin) {
      doc.addPage()
      y = margin + 10
      col = 0
      drawHeader()
    }

    const x = margin + col * (cardW + gapX)

    doc.setDrawColor(190)
    doc.setLineWidth(0.3)
    doc.roundedRect(x, y, cardW, cardH, 3, 3)

    doc.setFillColor(20, 20, 28)
    doc.roundedRect(x, y, cardW, 9, 3, 3, 'F')
    doc.rect(x, y + 6, cardW, 3, 'F')

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8.2)
    doc.setTextColor(255)
    doc.text(businessName.slice(0, 26), x + 3.5, y + 6)
    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(7.2)
    doc.text(eq.codigoQr || '', x + cardW - 3.5, y + 6, { align: 'right' })

    const qrTarget = eq.publicToken || eq.codigoQr
    const qrDataUrl = await generateQrDataUrl(getPublicQrUrl(qrTarget), 260)
    const qrSize = 31
    doc.addImage(qrDataUrl, 'PNG', x + 3.5, y + 12, qrSize, qrSize)

    const tx = x + 37.5
    const maxW = cardW - 40.5

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(15)
    const nameLines = doc.splitTextToSize(eq.nombre || 'Equipo', maxW).slice(0, 2)
    doc.text(nameLines, tx, y + 15.5)

    let ty = y + 15.5 + nameLines.length * 3.8 + 1
    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(7.4)
    doc.setTextColor(65)
    if (eq.clienteNombre) {
      doc.text(doc.splitTextToSize(eq.clienteNombre, maxW)[0] || '', tx, ty)
      ty += 3.6
    }
    if (eq.ubicacion) {
      doc.text(doc.splitTextToSize(eq.ubicacion, maxW)[0] || '', tx, ty)
      ty += 3.8
    }

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(25)
    const estadoMeta = getOperationalStatusMeta(eq.estadoOperativo)
    const bottomLine = eq.proximoVencimiento
      ? `Próx. revisión: ${formatDateShort(eq.proximoVencimiento)}`
      : `Estado: ${estadoMeta.label}`
    doc.text(bottomLine, tx, y + cardH - 8)

    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(6.8)
    doc.setTextColor(105)
    doc.text(
      businessPhone ? `Escanea el QR · ${businessPhone}` : 'Escanea el QR para ver historial',
      tx,
      y + cardH - 3.5,
    )

    col += 1
    if (col >= cols) {
      col = 0
      y += cardH + gapY
    }
  }

  return {
    doc,
    filename: `Etiquetas-QR-${businessName.replace(/\s+/g, '-')}.pdf`,
  }
}

/**
 * Genera una hoja A4 con etiquetas SKU + QR + precio para productos del catálogo.
 */
export async function buildProductStickersPdf(productos = [], negocio = null) {
  const doc = createPdf('a4')
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 12
  const cols = 3
  const gapX = 5
  const gapY = 5
  const cardW = (pageW - margin * 2 - gapX * (cols - 1)) / cols
  const cardH = 38

  const businessName = negocio?.nombre || 'Salcot'
  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'

  let col = 0
  let y = margin + 10

  const drawHeader = () => {
    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(11)
    doc.setTextColor(25)
    doc.text(`Etiquetas de catálogo y precio — ${businessName}`, margin, margin + 4)
    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.text('Etiquetas con SKU y código QR listas para góndola, cajas o productos.', margin, margin + 8)
  }

  drawHeader()

  for (const prod of productos) {
    if (y + cardH > pageH - margin) {
      doc.addPage()
      y = margin + 10
      col = 0
      drawHeader()
    }

    const x = margin + col * (cardW + gapX)

    doc.setDrawColor(195)
    doc.setLineWidth(0.3)
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5)

    const qrDataUrl = await generateQrDataUrl(`SKU:${prod.sku}|${prod.nombre}`, 220)
    const qrSize = 24
    doc.addImage(qrDataUrl, 'PNG', x + 2.5, y + 7, qrSize, qrSize)

    const tx = x + 28.5
    const maxW = cardW - 30.5

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(7.2)
    doc.setTextColor(95)
    doc.text(prod.sku || 'SKU', tx, y + 7.5)

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8)
    doc.setTextColor(18)
    const nameLines = doc.splitTextToSize(prod.nombre || 'Producto', maxW).slice(0, 2)
    doc.text(nameLines, tx, y + 12.2)

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(10)
    doc.setTextColor(16, 128, 86)
    doc.text(formatMoney(prod.precioVenta, simbolo, moneda), tx, y + cardH - 8)

    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(6.6)
    doc.setTextColor(110)
    doc.text(`${prod.categoria || prod.tipo} · ${prod.unidad || 'und'}`, tx, y + cardH - 3.5)

    col += 1
    if (col >= cols) {
      col = 0
      y += cardH + gapY
    }
  }

  return {
    doc,
    filename: `Etiquetas-Catalogo-${businessName.replace(/\s+/g, '-')}.pdf`,
  }
}

/**
 * Genera un listado en PDF (A4) con los equipos filtrados y su próximo mantenimiento.
 */
export async function buildEquiposListaPdf(equipos = [], negocio = null, filtroLabel = '') {
  const doc = createPdf('a4')
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 12
  const right = pageW - margin
  const contentW = pageW - margin * 2
  const businessName = negocio?.nombre || 'Salcot'
  const logoDataUrl = negocio?.logoUrl ? await resolveLogoForPdf(negocio.logoUrl) : ''

  const drawHeader = (pageNum) => {
    let yTop = 12

    if (pageNum === 1) {
      const logoHeight = drawBusinessLogo(doc, logoDataUrl, margin + 14, yTop - 1, 27, 15)
      const brandX = margin + (logoHeight ? 33 : 0)

      doc.setFont(PDF_FONT, 'bold')
      doc.setFontSize(14)
      doc.setTextColor(22)
      const brandLines = doc.splitTextToSize(businessName, right - brandX - 24)
      doc.text(brandLines, brandX, yTop + 3.5)
      const brandHeight = 4 + brandLines.length * 5.6

      const contacts = [
        negocio?.razonSocial &&
          [negocio.razonSocial, negocio.cedulaJuridica && `Céd. ${negocio.cedulaJuridica}`]
            .filter(Boolean)
            .join(' · '),
        negocio?.telefonoWhatsapp && `Tel. / WhatsApp: ${negocio.telefonoWhatsapp}`,
        negocio?.correo,
        negocio?.direccion,
      ].filter(Boolean)

      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(80)
      const contactLines = contacts.flatMap((val) => doc.splitTextToSize(val, right - brandX))
      if (contactLines.length) {
        doc.text(contactLines, brandX, yTop + brandHeight + 0.5, { lineHeightFactor: 1.25 })
      }

      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8)
      doc.setTextColor(110)
      doc.text(`Pág. ${pageNum}`, right, yTop + 3.5, { align: 'right' })

      yTop += Math.max(logoHeight, brandHeight + contactLines.length * 3.8) + 3
      doc.setDrawColor(40)
      doc.setLineWidth(0.45)
      doc.line(margin, yTop, right, yTop)
      yTop += 7

      doc.setFont(PDF_FONT, 'bold')
      doc.setFontSize(12.5)
      doc.setTextColor(22)
      doc.text('Listado de Equipos', margin, yTop)

      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(95)
      const sub = [
        `${equipos.length} ${equipos.length === 1 ? 'unidad' : 'unidades'}`,
        filtroLabel ? `Filtro: ${filtroLabel}` : null,
        `Generado: ${formatDateShort(new Date().toISOString().slice(0, 10))}`,
      ]
        .filter(Boolean)
        .join(' · ')
      doc.text(sub, right, yTop, { align: 'right' })
      yTop += 6.5
    } else {
      doc.setFont(PDF_FONT, 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(22)
      doc.text(`${businessName} — Listado de Equipos`, margin, yTop + 2)
      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8)
      doc.setTextColor(100)
      doc.text(`Pág. ${pageNum}`, right, yTop + 2, { align: 'right' })
      yTop += 8
    }

    // Encabezado de tabla
    const ty = yTop + 2
    doc.setFillColor(244, 245, 248)
    doc.rect(margin, ty - 4.2, contentW, 6.5, 'F')
    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(55)
    doc.text('CÓDIGO', margin + 2, ty)
    doc.text('EQUIPO / MARCA', margin + 25, ty)
    doc.text('SERIE / PLACA', margin + 88, ty)
    doc.text('CLIENTE / UBICACIÓN', margin + 122, ty)
    doc.text('ESTADO / PRÓX.', margin + 162, ty)
    return ty + 5.5
  }

  let pageNum = 1
  let y = drawHeader(pageNum)

  for (const eq of equipos) {
    const catLabel = getCategoriaMeta(eq.categoria).label
    const opLabel = getOperationalStatusMeta(eq.estadoOperativo).shortLabel
    const nameText = `${eq.nombre || ''} (${catLabel})`
    const nameLines = doc.splitTextToSize(nameText, 59).slice(0, 2)
    const brandLine = eq.marca || eq.capacidad ? [eq.marca, eq.capacidad].filter(Boolean).join(' · ') : ''
    const seriePlaca = [eq.serie && `S:${eq.serie}`, eq.numeroPlaca && `P:${eq.numeroPlaca}`]
      .filter(Boolean)
      .join(' / ') || '—'
    const clientLoc = [eq.clienteNombre, eq.ubicacion].filter(Boolean).join(' — ') || 'Bodega'
    const clientLines = doc.splitTextToSize(clientLoc, 37).slice(0, 2)
    const nextText = eq.proximoVencimiento ? formatDateShort(eq.proximoVencimiento) : 'Sin fecha'

    const rowH = Math.max(nameLines.length * 3.8 + (brandLine ? 3.5 : 0), clientLines.length * 3.8, 8) + 3.5
    if (y + rowH > pageH - 14) {
      doc.addPage()
      pageNum += 1
      y = drawHeader(pageNum)
    }

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8)
    doc.setTextColor(22)
    doc.text(eq.codigoQr || '—', margin + 2, y + 3)

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8)
    doc.text(nameLines, margin + 25, y + 3)
    if (brandLine) {
      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(7)
      doc.setTextColor(105)
      doc.text(doc.splitTextToSize(brandLine, 59)[0] || '', margin + 25, y + 3 + nameLines.length * 3.8)
    }

    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(55)
    doc.text(doc.splitTextToSize(seriePlaca, 31).slice(0, 2), margin + 88, y + 3)
    doc.text(clientLines, margin + 122, y + 3)

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(25)
    doc.text(opLabel, margin + 162, y + 3)
    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(7)
    doc.setTextColor(100)
    doc.text(nextText, margin + 162, y + 6.8)

    doc.setDrawColor(232)
    doc.setLineWidth(0.2)
    doc.line(margin, y + rowH - 1, pageW - margin, y + rowH - 1)
    y += rowH
  }

  return {
    doc,
    filename: `Listado-Equipos-${businessName.replace(/\s+/g, '-')}.pdf`,
  }
}

/**
 * Genera una lista de precios y códigos en PDF (A4) con el encabezado completo del negocio.
 */
export async function buildCatalogoListaPdf(items = [], negocio = null, filtroLabel = '') {
  const doc = createPdf('a4')
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 12
  const right = pageW - margin
  const contentW = pageW - margin * 2
  const businessName = negocio?.nombre || 'Salcot'
  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'
  const logoDataUrl = negocio?.logoUrl ? await resolveLogoForPdf(negocio.logoUrl) : ''

  const drawHeader = (pageNum) => {
    let yTop = 12

    if (pageNum === 1) {
      const logoHeight = drawBusinessLogo(doc, logoDataUrl, margin + 14, yTop - 1, 27, 15)
      const brandX = margin + (logoHeight ? 33 : 0)

      doc.setFont(PDF_FONT, 'bold')
      doc.setFontSize(14)
      doc.setTextColor(22)
      const brandLines = doc.splitTextToSize(businessName, right - brandX - 24)
      doc.text(brandLines, brandX, yTop + 3.5)
      const brandHeight = 4 + brandLines.length * 5.6

      const contacts = [
        negocio?.razonSocial &&
          [negocio.razonSocial, negocio.cedulaJuridica && `Céd. ${negocio.cedulaJuridica}`]
            .filter(Boolean)
            .join(' · '),
        negocio?.telefonoWhatsapp && `Tel. / WhatsApp: ${negocio.telefonoWhatsapp}`,
        negocio?.correo,
        negocio?.direccion,
      ].filter(Boolean)

      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(80)
      const contactLines = contacts.flatMap((val) => doc.splitTextToSize(val, right - brandX))
      if (contactLines.length) {
        doc.text(contactLines, brandX, yTop + brandHeight + 0.5, { lineHeightFactor: 1.25 })
      }

      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8)
      doc.setTextColor(110)
      doc.text(`Pág. ${pageNum}`, right, yTop + 3.5, { align: 'right' })

      yTop += Math.max(logoHeight, brandHeight + contactLines.length * 3.8) + 3
      doc.setDrawColor(40)
      doc.setLineWidth(0.45)
      doc.line(margin, yTop, right, yTop)
      yTop += 7

      doc.setFont(PDF_FONT, 'bold')
      doc.setFontSize(12.5)
      doc.setTextColor(22)
      doc.text('Lista de Precios y Códigos', margin, yTop)

      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(95)
      const sub = [
        `${items.length} ${items.length === 1 ? 'ítem' : 'ítems'}`,
        filtroLabel ? `Filtro: ${filtroLabel}` : null,
        `Generado: ${formatDateShort(new Date().toISOString().slice(0, 10))}`,
      ]
        .filter(Boolean)
        .join(' · ')
      doc.text(sub, right, yTop, { align: 'right' })
      yTop += 6.5
    } else {
      doc.setFont(PDF_FONT, 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(22)
      doc.text(`${businessName} — Lista de Precios`, margin, yTop + 2)
      doc.setFont(PDF_FONT, 'normal')
      doc.setFontSize(8)
      doc.setTextColor(100)
      doc.text(`Pág. ${pageNum}`, right, yTop + 2, { align: 'right' })
      yTop += 8
    }

    const ty = yTop + 2
    doc.setFillColor(244, 245, 248)
    doc.rect(margin, ty - 4.2, contentW, 6.5, 'F')
    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(55)
    doc.text('CÓDIGO', margin + 2, ty)
    doc.text('PRODUCTO / SERVICIO', margin + 28, ty)
    doc.text('CATEGORÍA', margin + 104, ty)
    doc.text('PRECIO', margin + 148, ty)
    doc.text('STOCK', margin + 174, ty)
    return ty + 5.5
  }

  let pageNum = 1
  let y = drawHeader(pageNum)

  for (const item of items) {
    const nameLines = doc.splitTextToSize(item.nombre || '', 72).slice(0, 2)
    const catLines = doc.splitTextToSize(item.categoria || 'General', 40).slice(0, 1)
    const priceText = `${formatMoney(item.precioVenta, simbolo, moneda)} / ${item.unidad || 'und'}`
    const stockText =
      item.tipo === 'SERVICIO'
        ? 'Servicio'
        : item.controlaStock === false
          ? 'Solo precio'
          : String(item.stockActual ?? 0)

    const rowH = Math.max(nameLines.length * 4, 6.5) + 3
    if (y + rowH > pageH - 14) {
      doc.addPage()
      pageNum += 1
      y = drawHeader(pageNum)
    }

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8)
    doc.setTextColor(22)
    doc.text(item.sku || '—', margin + 2, y + 3)

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8)
    doc.text(nameLines, margin + 28, y + 3)

    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(95)
    doc.text(catLines, margin + 104, y + 3)

    doc.setFont(PDF_FONT, 'bold')
    doc.setFontSize(8)
    doc.setTextColor(16, 128, 86)
    doc.text(priceText, margin + 148, y + 3)

    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(80)
    doc.text(stockText, margin + 174, y + 3)

    doc.setDrawColor(232)
    doc.setLineWidth(0.2)
    doc.line(margin, y + rowH - 1, right, y + rowH - 1)
    y += rowH
  }

  return {
    doc,
    filename: `Lista-Precios-${businessName.replace(/\s+/g, '-')}.pdf`,
  }
}
