import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Copy, Loader2, Sparkles } from 'lucide-react'
import Toast from '../components/Toast.jsx'
import PdfPreviewDialog from '../components/common/PdfPreviewDialog.jsx'
import CatalogoPickerModal from '../components/cotizaciones/CatalogoPickerModal.jsx'
import ClonarCotizacionModal from '../components/cotizaciones/ClonarCotizacionModal.jsx'
import QuoteClienteSection from '../components/cotizaciones/QuoteClienteSection.jsx'
import QuoteLineasSection from '../components/cotizaciones/QuoteLineasSection.jsx'
import QuoteTotalesSidebar from '../components/cotizaciones/QuoteTotalesSidebar.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useInventoryModules } from '../hooks/useInventoryModules.js'
import {
  DEFAULT_TEMPLATE_ID,
  getTemplateById,
  isTemplateFieldEnabled,
} from '../services/pdf/templateMeta.js'
import { clientesApi, cotizacionesApi } from '../services/profabApi.js'
import { formatConsecutivo, todayIsoDate } from '../utils/formatters.js'

const EMPTY_LINE = {
  descripcion: '',
  cantidad: '1',
  precioUnitario: '',
  catalogoItemId: null,
  equipoId: null,
  unidad: '',
}

function roundMoney(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100
}

function quoteLine(item) {
  const cantidad = Number(item.cantidad)
  const precioUnitario = Number(item.precioUnitario)
  const monto = roundMoney(cantidad * precioUnitario)
  const valid =
    /^\d+(?:\.\d{1,3})?$/.test(item.cantidad) &&
    cantidad >= 0.001 &&
    /^\d+(?:\.\d{1,2})?$/.test(item.precioUnitario) &&
    precioUnitario >= 0.01 &&
    precioUnitario <= 999999999999.99 &&
    monto > 0 &&
    monto <= 999999999999.99
  return {
    catalogoItemId: item.catalogoItemId || null,
    equipoId: item.equipoId || null,
    unidad: item.unidad || '',
    descripcion: item.descripcion.trim(),
    cantidad,
    precioUnitario,
    monto: valid ? monto : 0,
  }
}

export default function CrearCotizacionPage() {
  const { id: editId } = useParams()
  const location = useLocation()
  const prefillQuote = !editId ? location.state?.prefillQuote || null : null
  const isEditing = Boolean(editId)
  const { negocio, suscripcion, refreshSession } = useAuth()
  const { modules: invModules } = useInventoryModules()
  const navigate = useNavigate()

  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'
  const [terminoDocumento, setTerminoDocumento] = useState(negocio?.terminoDocumento || 'PROFORMA')
  const [editMeta, setEditMeta] = useState(null)
  const [loadingEdit, setLoadingEdit] = useState(isEditing)

  const siguienteLabel =
    editMeta?.consecutivoLabel || formatConsecutivo(negocio?.siguienteConsecutivo || 1)
  const [fechaEmision, setFechaEmision] = useState(todayIsoDate())

  const [clientes, setClientes] = useState([])
  const [frequentItems, setFrequentItems] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showCloneModal, setShowCloneModal] = useState(false)

  const [clienteId, setClienteId] = useState(null)
  const [clienteNombre, setClienteNombre] = useState(() => prefillQuote?.clienteNombre || '')
  const [clienteCodigo, setClienteCodigo] = useState('')
  const [clienteCompania, setClienteCompania] = useState('')
  const [clienteDireccion, setClienteDireccion] = useState('')
  const [clienteCiudad, setClienteCiudad] = useState('')
  const [clienteCorreo, setClienteCorreo] = useState('')
  const [clienteTelefono, setClienteTelefono] = useState(() => prefillQuote?.clienteTelefono || '')
  const [descripcionGeneral, setDescripcionGeneral] = useState(
    () => prefillQuote?.descripcionGeneral || '',
  )
  const [items, setItems] = useState(() => {
    if (Array.isArray(prefillQuote?.items) && prefillQuote.items.length > 0) {
      return prefillQuote.items.map((it) => ({
        catalogoItemId: it.catalogoItemId || null,
        equipoId: it.equipoId || null,
        unidad: String(it.unidad || ''),
        descripcion: String(it.descripcion || ''),
        cantidad: String(it.cantidad || '1'),
        precioUnitario: String(it.precioUnitario || ''),
      }))
    }
    if (prefillQuote?.itemDescripcion) {
      return [
        {
          ...EMPTY_LINE,
          descripcion: prefillQuote.itemDescripcion,
        },
      ]
    }
    return [EMPTY_LINE]
  })
  const [aplicaImpuesto, setAplicaImpuesto] = useState(Boolean(negocio?.aplicaImpuestoDefecto))
  const [otrosMonto, setOtrosMonto] = useState('')
  const [tieneAdelanto, setTieneAdelanto] = useState(false)
  const [adelantoMonto, setAdelantoMonto] = useState('')
  const [adelantoMetodo, setAdelantoMetodo] = useState('SINPE')
  const [adelantoReferencia, setAdelantoReferencia] = useState('')
  const [validezDias, setValidezDias] = useState(negocio?.validezDiasDefecto ?? 15)
  const [notasGarantia, setNotasGarantia] = useState(negocio?.garantiaDefecto ?? '')

  const [plantillaPdf, setPlantillaPdf] = useState(negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID)
  const [vendedor, setVendedor] = useState(negocio?.vendedorDefecto ?? '')
  const [ordenCompra, setOrdenCompra] = useState(
    negocio?.plantillaConfig?.ordenCompraDefecto ?? '',
  )
  const [medioEnvio, setMedioEnvio] = useState(negocio?.plantillaConfig?.medioEnvioDefecto ?? '')
  const [terminos, setTerminos] = useState(negocio?.plantillaConfig?.terminosDefecto ?? '')
  const [tiempoEntrega, setTiempoEntrega] = useState(
    negocio?.plantillaConfig?.tiempoEntregaDefecto ?? '',
  )
  const [lugarEntrega, setLugarEntrega] = useState(
    negocio?.plantillaConfig?.lugarEntregaDefecto ?? '',
  )
  const [notaLegal, setNotaLegal] = useState(negocio?.notaLegalDefecto ?? '')
  const [showExtraDetails, setShowExtraDetails] = useState(false)

  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [showCatalogPicker, setShowCatalogPicker] = useState(false)
  const previewDialog = useRef(null)

  useEffect(() => {
    if (!editId) return
    let active = true
    cotizacionesApi
      .detalle(editId)
      .then((data) => {
        if (!active) return
        setEditMeta(data)
        setFechaEmision(String(data.fechaEmision || todayIsoDate()).slice(0, 10))
        setClienteId(data.clienteId || null)
        setClienteNombre(data.clienteNombre || '')
        setClienteCodigo(data.clienteCodigo || '')
        setClienteCompania(data.clienteCompania || '')
        setClienteDireccion(data.clienteDireccion || '')
        setClienteCiudad(data.clienteCiudad || '')
        setClienteCorreo(data.clienteCorreo || '')
        setClienteTelefono(data.clienteTelefono || '')
        setDescripcionGeneral(data.descripcionGeneral || '')
        setItems(
          Array.isArray(data.items) && data.items.length > 0
            ? data.items.map((it) => ({
                catalogoItemId: it.catalogoItemId || null,
                equipoId: it.equipoId || null,
                unidad: it.unidad || '',
                descripcion: it.descripcion || '',
                cantidad: String(it.cantidad ?? 1),
                precioUnitario: String(it.precioUnitario ?? it.monto ?? ''),
              }))
            : [EMPTY_LINE],
        )
        setAplicaImpuesto(Boolean(data.aplicaImpuesto))
        setOtrosMonto(Number(data.otrosMonto) > 0 ? String(data.otrosMonto) : '')
        setValidezDias(data.validezDias ?? 15)
        setNotasGarantia(data.notasGarantia || '')
        setPlantillaPdf(data.plantillaPdf || negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID)
        setVendedor(data.vendedor || '')
        setOrdenCompra(data.ordenCompra || '')
        setMedioEnvio(data.medioEnvio || '')
        setTerminos(data.terminos || '')
        setTiempoEntrega(data.datosExtra?.tiempoEntrega || '')
        setLugarEntrega(data.datosExtra?.lugarEntrega || '')
        if (data.datosExtra?.terminoDocumento) {
          setTerminoDocumento(data.datosExtra.terminoDocumento)
        }
        setNotaLegal(data.notaLegal || '')
      })
      .catch((err) => {
        if (active) {
          setToast({ type: 'error', message: err.message || 'No se pudo cargar la cotización.' })
        }
      })
      .finally(() => {
        if (active) setLoadingEdit(false)
      })
    return () => {
      active = false
    }
  }, [editId, negocio?.plantillaPdf])

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    clientesApi
      .listar()
      .then((list) => setClientes(Array.isArray(list) ? list : []))
      .catch(() => {})
    cotizacionesApi
      .itemsFrecuentes()
      .then((list) => setFrequentItems(Array.isArray(list) ? list : []))
      .catch(() => {})
  }, [negocio?.id])

  const filteredClients = useMemo(() => {
    const q = clienteNombre.trim().toLowerCase()
    if (!q) return clientes.slice(0, 5)
    return clientes
      .filter(
        (c) =>
          c.nombre.toLowerCase().includes(q) ||
          (c.telefonoWhatsapp || '').toLowerCase().includes(q),
      )
      .slice(0, 5)
  }, [clientes, clienteNombre])

  const lines = items.map(quoteLine)
  const validItems = lines.filter((item) => item.descripcion && item.monto > 0)
  const subtotal = roundMoney(validItems.reduce((sum, item) => sum + item.monto, 0))
  const impuestoPct = Number(negocio?.impuestoPorcentaje ?? 13)
  const montoImpuesto = aplicaImpuesto ? roundMoney((subtotal * impuestoPct) / 100) : 0
  const otrosNum = Math.max(0, roundMoney(Number(otrosMonto) || 0))
  const total = roundMoney(subtotal + montoImpuesto + otrosNum)
  const adelantoNum = tieneAdelanto ? Math.max(0, roundMoney(Number(adelantoMonto) || 0)) : 0
  const saldo = Math.max(0, roundMoney(total - adelantoNum))
  const activeTemplate = getTemplateById(plantillaPdf)

  const esLimiteAlcanzado =
    !isEditing &&
    suscripcion?.plan !== 'PRO' &&
    suscripcion?.limiteDocumentosMes !== null &&
    Number(suscripcion?.documentosUsadosMes ?? 0) >= Number(suscripcion?.limiteDocumentosMes ?? 5)

  const fieldOn = (key) => isTemplateFieldEnabled(negocio, plantillaPdf, key)

  const handleSelectClient = (client) => {
    setClienteId(client.id)
    setClienteNombre(client.nombre)
    setClienteCodigo(client.codigoCliente || '')
    setClienteCompania(client.compania || '')
    setClienteDireccion(client.direccion || '')
    setClienteCiudad(client.ciudad || '')
    setClienteCorreo(client.correo || '')
    setClienteTelefono(client.telefonoWhatsapp || '')
    setShowSuggestions(false)
  }

  const handlePreview = async () => {
    try {
      const { buildCotizacionPdf, prepareNegocioForPdf } = await import('../services/pdfService.js')
      const pdfNegocio = await prepareNegocioForPdf(negocio)
      const { doc } = buildCotizacionPdf(
        {
          consecutivo: editMeta?.consecutivo || negocio?.siguienteConsecutivo || 1,
          consecutivoLabel: siguienteLabel,
          plantillaPdf,
          clienteNombre: clienteNombre.trim(),
          clienteCodigo: clienteCodigo.trim(),
          clienteCompania: clienteCompania.trim(),
          clienteDireccion: clienteDireccion.trim(),
          clienteCiudad: clienteCiudad.trim(),
          clienteCorreo: clienteCorreo.trim(),
          clienteTelefono: clienteTelefono.trim(),
          vendedor: fieldOn('vendedor') ? vendedor.trim() : '',
          ordenCompra: fieldOn('ordenCompra') ? ordenCompra.trim() : '',
          medioEnvio: fieldOn('medioEnvio') ? medioEnvio.trim() : '',
          terminos: fieldOn('terminos') ? terminos.trim() : '',
          fechaEmision,
          validezDias: Number(validezDias || 15),
          descripcionGeneral: descripcionGeneral.trim(),
          notasGarantia: fieldOn('garantia') ? notasGarantia.trim() : '',
          notaLegal: fieldOn('notaLegal') ? notaLegal.trim() : '',
          datosExtra: {
            terminoDocumento,
            ...(fieldOn('tiempoEntrega') && tiempoEntrega.trim()
              ? { tiempoEntrega: tiempoEntrega.trim() }
              : {}),
            ...(fieldOn('lugarEntrega') && lugarEntrega.trim()
              ? { lugarEntrega: lugarEntrega.trim() }
              : {}),
          },
          items: validItems,
          subtotal,
          aplicaImpuesto,
          impuestoNombre: negocio?.impuestoNombre || 'IVA',
          impuestoPorcentaje: impuestoPct,
          montoImpuesto,
          otrosMonto: otrosNum,
          total,
          totalAbonado: isEditing ? Number(editMeta?.totalAbonado ?? 0) : adelantoNum,
          saldoPendiente: isEditing
            ? Math.max(0, roundMoney(total - Number(editMeta?.totalAbonado ?? 0)))
            : saldo,
          cantidadAbonos: isEditing ? Number(editMeta?.cantidadAbonos ?? 0) : adelantoNum > 0 ? 1 : 0,
          abonos: isEditing
            ? editMeta?.abonos || []
            : adelantoNum > 0
              ? [
                  {
                    monto: adelantoNum,
                    fechaPago: fechaEmision,
                    metodoPago: adelantoMetodo,
                    referencia: adelantoReferencia.trim(),
                    nota: 'Adelanto inicial',
                  },
                ]
              : [],
        },
        pdfNegocio,
        suscripcion,
        { templateId: plantillaPdf },
      )
      const blob = doc.output('blob')
      previewDialog.current?.showModal()
      setPreviewUrl(URL.createObjectURL(blob))
    } catch {
      setToast({ type: 'error', message: 'No se pudo generar la vista previa del PDF.' })
    }
  }

  const handleCloneQuote = (full) => {
    if (!full) return
    setClienteId(full.clienteId || null)
    setClienteNombre(full.clienteNombre || '')
    setClienteCodigo(full.clienteCodigo || '')
    setClienteCompania(full.clienteCompania || '')
    setClienteDireccion(full.clienteDireccion || '')
    setClienteCiudad(full.clienteCiudad || '')
    setClienteCorreo(full.clienteCorreo || '')
    setClienteTelefono(full.clienteTelefono || '')
    setDescripcionGeneral(full.descripcionGeneral || '')
    if (full.notasGarantia != null) setNotasGarantia(full.notasGarantia)
    setAplicaImpuesto(Boolean(full.aplicaImpuesto))
    setOtrosMonto(full.otrosMonto ? String(full.otrosMonto) : '')
    if (full.validezDias) setValidezDias(full.validezDias)
    if (Array.isArray(full.items) && full.items.length > 0) {
      setItems(
        full.items.map((it) => ({
          catalogoItemId: it.catalogoItemId || null,
          equipoId: it.equipoId || null,
          unidad: String(it.unidad || ''),
          descripcion: String(it.descripcion || ''),
          cantidad: String(it.cantidad || '1'),
          precioUnitario: String(it.precioUnitario || ''),
        })),
      )
    }
    setToast({
      type: 'success',
      message: `${full.consecutivoLabel} clonada. Ajusta lo que necesites y guárdala.`,
    })
  }

  const handleSave = async (openWhatsApp, options = {}) => {
    if (!clienteNombre.trim()) {
      setToast({ type: 'error', message: 'Escribe el nombre del cliente para continuar.' })
      return
    }

    const invalidIndex = items.findIndex(
      (item, index) =>
        (item.descripcion.trim() || item.precioUnitario || item.cantidad !== '1') &&
        (!lines[index].descripcion || lines[index].monto <= 0),
    )
    if (invalidIndex !== -1) {
      setToast({
        type: 'error',
        message:
          'Revisa la descripción, la cantidad y el precio unitario de la línea ' +
          (invalidIndex + 1) +
          '.',
      })
      return
    }

    if (validItems.length === 0) {
      setToast({
        type: 'error',
        message: 'Agrega al menos una línea con descripción, cantidad y precio unitario.',
      })
      return
    }

    if (!isEditing && tieneAdelanto && adelantoNum > total) {
      setToast({
        type: 'error',
        message: 'El adelanto inicial no puede ser mayor al total de la cotización.',
      })
      return
    }

    const commonPayload = {
      clienteId: clienteId || undefined,
      clienteNombre: clienteNombre.trim(),
      clienteCodigo: clienteCodigo.trim() || undefined,
      clienteCompania: clienteCompania.trim() || undefined,
      clienteDireccion: clienteDireccion.trim() || undefined,
      clienteCiudad: clienteCiudad.trim() || undefined,
      clienteCorreo: clienteCorreo.trim() || undefined,
      clienteTelefono: clienteTelefono.trim() || undefined,
      vendedor: fieldOn('vendedor') ? vendedor.trim() : '',
      ordenCompra: fieldOn('ordenCompra') ? ordenCompra.trim() : '',
      medioEnvio: fieldOn('medioEnvio') ? medioEnvio.trim() : '',
      terminos: fieldOn('terminos') ? terminos.trim() : '',
      fechaEmision,
      validezDias: Number(validezDias || 15),
      descripcionGeneral: descripcionGeneral.trim() || undefined,
      notasGarantia: fieldOn('garantia') ? notasGarantia.trim() || undefined : undefined,
      notaLegal: fieldOn('notaLegal') ? notaLegal.trim() : '',
      datosExtra: {
        terminoDocumento,
        ...(fieldOn('tiempoEntrega') && tiempoEntrega.trim()
          ? { tiempoEntrega: tiempoEntrega.trim() }
          : {}),
        ...(fieldOn('lugarEntrega') && lugarEntrega.trim()
          ? { lugarEntrega: lugarEntrega.trim() }
          : {}),
      },
      aplicaImpuesto,
      impuestoNombre: negocio?.impuestoNombre || 'IVA',
      impuestoPorcentaje: impuestoPct,
      otrosMonto: otrosNum > 0 ? otrosNum : 0,
      items: validItems.map(
        ({ catalogoItemId, equipoId, unidad, descripcion, cantidad, precioUnitario }) => ({
          ...(catalogoItemId ? { catalogoItemId } : {}),
          ...(equipoId ? { equipoId } : {}),
          ...(unidad ? { unidad } : {}),
          descripcion,
          cantidad,
          precioUnitario,
        }),
      ),
    }

    setSaving(true)
    try {
      if (isEditing) {
        const updated = await cotizacionesApi.actualizar(editId, commonPayload)
        if (openWhatsApp !== null) {
          const { shareOrDownloadCotizacionPdf } = await import('../services/pdfService.js')
          await shareOrDownloadCotizacionPdf(updated, negocio, suscripcion, openWhatsApp)
        }
        setToast({
          type: 'success',
          message: `Documento ${updated.consecutivoLabel} actualizado correctamente.`,
        })
        setTimeout(() => navigate(`/cotizaciones/${updated.id}`), 550)
      } else {
        const created = await cotizacionesApi.crear({
          ...commonPayload,
          plantillaPdf,
          adelantoMonto: tieneAdelanto && adelantoNum > 0 ? adelantoNum : undefined,
          adelantoMetodoPago: tieneAdelanto && adelantoNum > 0 ? adelantoMetodo : undefined,
          adelantoReferencia:
            tieneAdelanto && adelantoNum > 0 && adelantoReferencia.trim()
              ? adelantoReferencia.trim()
              : undefined,
        })
        if (options.mobileSaveOnly) {
          await refreshSession()
          setToast({
            type: 'success',
            message: `Documento ${created.consecutivoLabel} guardado con éxito.`,
          })
          setTimeout(() => navigate('/historial'), 950)
        } else {
          const { shareOrDownloadCotizacionPdf } = await import('../services/pdfService.js')
          await shareOrDownloadCotizacionPdf(created, negocio, suscripcion, openWhatsApp)
          await refreshSession()
          setToast({
            type: 'success',
            message: `Documento ${created.consecutivoLabel} guardado y PDF generado.`,
          })
          setTimeout(() => navigate(`/cotizaciones/${created.id}`), 650)
        }
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'No se pudo guardar la cotización.' })
    } finally {
      setSaving(false)
    }
  }

  if (loadingEdit) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-violet-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium text-slate-500">Cargando cotización para editar...</span>
      </div>
    )
  }

  return (
    <div className="profab-quote space-y-3 md:space-y-5">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <PdfPreviewDialog
        dialogRef={previewDialog}
        title="Vista previa del PDF"
        previewUrl={previewUrl}
        onClose={() => setPreviewUrl('')}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--salcot-text)] truncate">
              {isEditing
                ? `Editar ${siguienteLabel}`
                : terminoDocumento === 'PRESUPUESTO'
                  ? 'Nuevo presupuesto'
                  : terminoDocumento === 'COTIZACION'
                    ? 'Nueva cotización'
                    : 'Nueva proforma'}
            </h1>
            {!isEditing && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold font-mono-num bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-[var(--salcot-text-2)]">
                {siguienteLabel}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] truncate mt-0.5">
            {isEditing
              ? 'Actualiza los datos o líneas del documento'
              : `Plantilla ${activeTemplate.nombre}`}
          </p>
        </div>
        {isEditing ? (
          <Link
            to={`/cotizaciones/${editId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full salcot-btn-secondary text-xs font-bold shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setShowCloneModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full salcot-btn-secondary text-xs font-bold shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />
            <span>Clonar</span>
            <span className="hidden sm:inline">cotización</span>
          </button>
        )}
      </div>

      {esLimiteAlcanzado && (
        <div className="rounded-2xl bg-amber-500/12 border border-amber-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[var(--salcot-text)]">
                Llegaste al límite mensual del Plan Gratis ({suscripcion.limiteDocumentosMes}{' '}
                documentos)
              </p>
              <p className="text-xs text-[var(--salcot-text-2)] mt-0.5">
                Pasa a Plan Pro para emitir cotizaciones ilimitadas y sin marca de agua.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/suscripcion')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full profab-btn-primary text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Ver Plan Pro
          </button>
        </div>
      )}

      <div className="quote-grid grid gap-3.5 sm:gap-5 items-start">
        <div className="space-y-3.5 sm:space-y-5 min-w-0">
          <div className="profab-card overflow-visible">
            <QuoteClienteSection
              terminoDocumento={terminoDocumento}
              setTerminoDocumento={setTerminoDocumento}
              validezDias={validezDias}
              setValidezDias={setValidezDias}
              clienteId={clienteId}
              setClienteId={setClienteId}
              clienteNombre={clienteNombre}
              setClienteNombre={setClienteNombre}
              clienteTelefono={clienteTelefono}
              setClienteTelefono={setClienteTelefono}
              clienteCodigo={clienteCodigo}
              setClienteCodigo={setClienteCodigo}
              clienteCompania={clienteCompania}
              setClienteCompania={setClienteCompania}
              clienteDireccion={clienteDireccion}
              setClienteDireccion={setClienteDireccion}
              clienteCiudad={clienteCiudad}
              setClienteCiudad={setClienteCiudad}
              clienteCorreo={clienteCorreo}
              setClienteCorreo={setClienteCorreo}
              descripcionGeneral={descripcionGeneral}
              setDescripcionGeneral={setDescripcionGeneral}
              showSuggestions={showSuggestions}
              setShowSuggestions={setShowSuggestions}
              filteredClients={filteredClients}
              onSelectClient={handleSelectClient}
              showExtraDetails={showExtraDetails}
              setShowExtraDetails={setShowExtraDetails}
              activeTemplate={activeTemplate}
              fieldOn={fieldOn}
              vendedor={vendedor}
              setVendedor={setVendedor}
              ordenCompra={ordenCompra}
              setOrdenCompra={setOrdenCompra}
              medioEnvio={medioEnvio}
              setMedioEnvio={setMedioEnvio}
              terminos={terminos}
              setTerminos={setTerminos}
              tiempoEntrega={tiempoEntrega}
              setTiempoEntrega={setTiempoEntrega}
              lugarEntrega={lugarEntrega}
              setLugarEntrega={setLugarEntrega}
              otrosMonto={otrosMonto}
              setOtrosMonto={setOtrosMonto}
              notaLegal={notaLegal}
              setNotaLegal={setNotaLegal}
              simbolo={simbolo}
            />
          </div>

          <div className="profab-card overflow-visible">
            <QuoteLineasSection
              items={items}
              lines={lines}
              simbolo={simbolo}
              moneda={moneda}
              frequentItems={frequentItems}
              onSelectFrequentItem={(index, freq) =>
                setItems((prev) =>
                  prev.map((row, i) =>
                    i === index
                      ? {
                          ...row,
                          descripcion: freq.descripcion,
                          precioUnitario: String(freq.precioUnitario ?? ''),
                          catalogoItemId: freq.catalogoItemId || row.catalogoItemId || null,
                        }
                      : row,
                  ),
                )
              }
              onAddLine={() => setItems((prev) => [...prev, EMPTY_LINE])}
              onOpenCatalog={invModules.catalogoStock ? () => setShowCatalogPicker(true) : undefined}
              onUpdateLine={(index, field, value) =>
                setItems((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
              }
              onRemoveLine={(index) =>
                setItems((prev) => (prev.length === 1 ? [EMPTY_LINE] : prev.filter((_, i) => i !== index)))
              }
              showGarantia={fieldOn('garantia')}
              notasGarantia={notasGarantia}
              setNotasGarantia={setNotasGarantia}
            />
          </div>
        </div>

        <QuoteTotalesSidebar
          isEditing={isEditing}
          simbolo={simbolo}
          moneda={moneda}
          subtotal={subtotal}
          impuestoNombre={negocio?.impuestoNombre}
          impuestoPct={impuestoPct}
          aplicaImpuesto={aplicaImpuesto}
          setAplicaImpuesto={setAplicaImpuesto}
          montoImpuesto={montoImpuesto}
          otrosNum={otrosNum}
          total={total}
          tieneAdelanto={tieneAdelanto}
          setTieneAdelanto={setTieneAdelanto}
          adelantoMonto={adelantoMonto}
          setAdelantoMonto={setAdelantoMonto}
          adelantoMetodo={adelantoMetodo}
          setAdelantoMetodo={setAdelantoMetodo}
          adelantoReferencia={adelantoReferencia}
          setAdelantoReferencia={setAdelantoReferencia}
          adelantoNum={adelantoNum}
          saldo={saldo}
          saving={saving}
          esLimiteAlcanzado={esLimiteAlcanzado}
          onSave={handleSave}
          onPreview={handlePreview}
        />
      </div>

      <CatalogoPickerModal
        key={showCatalogPicker ? 'catalog-open' : 'catalog-closed'}
        open={showCatalogPicker}
        simbolo={simbolo}
        moneda={moneda}
        onClose={() => setShowCatalogPicker(false)}
        onSelect={(prod) => {
          const newLine = {
            catalogoItemId: prod.id,
            equipoId: null,
            unidad: prod.unidad || '',
            descripcion: `${prod.nombre}${prod.sku ? ` (${prod.sku})` : ''}`,
            cantidad: '1',
            precioUnitario: String(prod.precioVenta || ''),
          }
          setItems((prev) => {
            if (prev.length === 1 && !prev[0].descripcion.trim() && !prev[0].precioUnitario) {
              return [newLine]
            }
            return [...prev, newLine]
          })
        }}
      />
      <ClonarCotizacionModal
        key={showCloneModal ? 'clone-open' : 'clone-closed'}
        open={showCloneModal}
        simbolo={simbolo}
        moneda={moneda}
        onClose={() => setShowCloneModal(false)}
        onSelectQuote={handleCloneQuote}
      />
    </div>
  )
}
