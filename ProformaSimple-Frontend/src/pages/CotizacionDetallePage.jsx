import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, Download, Loader2, Pencil, Phone, Send, Trash2 } from 'lucide-react'
import StatusBadge from '../components/StatusBadge.jsx'
import Toast from '../components/Toast.jsx'
import AbonoModal from '../components/cotizaciones/AbonoModal.jsx'
import DetalleAbonosPanel from '../components/cotizaciones/DetalleAbonosPanel.jsx'
import DetalleMetricas from '../components/cotizaciones/DetalleMetricas.jsx'
import DetalleTrabajoCard from '../components/cotizaciones/DetalleTrabajoCard.jsx'
import { useAuth } from '../hooks/useAuth.js'
import {
  getTemplateById,
  shareOrDownloadAbonoPdf,
  shareOrDownloadCotizacionPdf,
} from '../services/pdfService.js'
import { cotizacionesApi } from '../services/profabApi.js'
import {
  formatDateShort,
  formatMoney,
  getDocumentTitleMeta,
  todayIsoDate,
} from '../utils/formatters.js'

export default function CotizacionDetallePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { negocio, suscripcion } = useAuth()

  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'

  const [cotizacion, setCotizacion] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  const [showAbonoModal, setShowAbonoModal] = useState(false)
  const [abonoForm, setAbonoForm] = useState({
    monto: '',
    metodoPago: 'SINPE',
    fechaPago: todayIsoDate(),
    referencia: '',
    nota: '',
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  useEffect(() => {
    let active = true
    cotizacionesApi
      .detalle(id)
      .then((data) => {
        if (active) setCotizacion(data)
      })
      .catch((err) => {
        if (active) {
          setToast({ type: 'error', message: err.message || 'Cotización no encontrada.' })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  const handleEstadoChange = async (nuevoEstado) => {
    setBusy(true)
    try {
      const updated = await cotizacionesApi.actualizarEstado(id, nuevoEstado)
      setCotizacion(updated)
      setToast({
        type: 'success',
        message:
          nuevoEstado === 'APROBADA'
            ? 'Cotización aprobada. Ya quedó activa en Saldos por cobrar.'
            : nuevoEstado === 'RECHAZADA'
              ? 'Cotización marcada como rechazada.'
              : 'Estado actualizado a pendiente.',
      })
    } catch (err) {
      setToast({ type: 'error', message: err.message })
    } finally {
      setBusy(false)
    }
  }

  const handleRegistrarAbono = async (e) => {
    e.preventDefault()
    const monto = Number(abonoForm.monto)
    if (!Number.isFinite(monto) || monto <= 0) {
      setToast({ type: 'error', message: 'Ingresa un monto válido mayor a 0.' })
      return
    }
    if (monto > Number(cotizacion.saldoPendiente)) {
      setToast({
        type: 'error',
        message: `El abono no puede superar el saldo pendiente (${formatMoney(cotizacion.saldoPendiente, simbolo, moneda)}).`,
      })
      return
    }

    setBusy(true)
    try {
      const updated = await cotizacionesApi.registrarAbono(id, {
        monto,
        metodoPago: abonoForm.metodoPago,
        fechaPago: abonoForm.fechaPago || todayIsoDate(),
        referencia: abonoForm.referencia.trim() || undefined,
        nota: abonoForm.nota.trim() || undefined,
      })
      setCotizacion(updated)
      setShowAbonoModal(false)
      setAbonoForm({
        monto: '',
        metodoPago: 'SINPE',
        fechaPago: todayIsoDate(),
        referencia: '',
        nota: '',
      })
      setToast({
        type: 'success',
        message:
          updated.estado === 'PAGADA'
            ? '¡Abono registrado! Trabajo cancelado al 100%.'
            : 'Abono registrado correctamente.',
      })
    } catch (err) {
      setToast({ type: 'error', message: err.message })
    } finally {
      setBusy(false)
    }
  }

  const handleAnularAbono = async (abonoId) => {
    if (!window.confirm('¿Anular este abono? El saldo pendiente se recalculará automáticamente.')) {
      return
    }
    setBusy(true)
    try {
      const updated = await cotizacionesApi.anularAbono(id, abonoId)
      setCotizacion(updated)
      setToast({ type: 'success', message: 'Abono anulado y saldos recalculados.' })
    } catch (err) {
      setToast({ type: 'error', message: err.message })
    } finally {
      setBusy(false)
    }
  }

  const handleEliminarCotizacion = async () => {
    if (!window.confirm('¿Archivar/eliminar esta cotización del historial?')) return
    setBusy(true)
    try {
      await cotizacionesApi.eliminar(id)
      navigate('/historial', { replace: true })
    } catch (err) {
      setToast({ type: 'error', message: err.message })
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-violet-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium text-slate-500">Cargando documento...</span>
      </div>
    )
  }

  if (!cotizacion) {
    return (
      <div className="profab-card p-8 text-center space-y-3">
        <p className="text-base font-bold text-slate-900">Cotización no encontrada</p>
        <Link
          to="/historial"
          className="inline-flex items-center gap-2 text-sm font-bold text-violet-700 hover:text-violet-900"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al historial
        </Link>
      </div>
    )
  }

  const docMeta = getDocumentTitleMeta(cotizacion, negocio?.terminoDocumento)
  const snapshotTemplate = getTemplateById(cotizacion.plantillaPdf || negocio?.plantillaPdf)
  const esSaldoActivo = cotizacion.estado === 'APROBADA' || cotizacion.estado === 'PAGADA'
  const pct =
    esSaldoActivo && cotizacion.total > 0
      ? Math.min(100, Math.round((cotizacion.totalAbonado / cotizacion.total) * 100))
      : 0
  const puedeAbonar = cotizacion.estado === 'APROBADA' && cotizacion.saldoPendiente > 0

  return (
    <div className="profab-detail space-y-3.5 md:space-y-5">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="flex items-center justify-between gap-3">
        <Link
          to="/historial"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-800 hover:text-violet-950 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al historial
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to={`/cotizaciones/${cotizacion.id}/editar`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-800 hover:text-violet-950 transition"
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={handleEliminarCotizacion}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-rose-600 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Eliminar
          </button>
        </div>
      </div>

      <section className="space-y-3.5 md:space-y-5" aria-labelledby="quotation-title">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 md:gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="h-12 w-1.5 shrink-0 bg-gradient-to-b from-[#9a58cd] to-[#42136b]"
            />
            <div className="min-w-0 space-y-2">
              <h1
                id="quotation-title"
                className="text-2xl sm:text-4xl font-bold tracking-tight text-[#131025] wrap-break-word"
              >
                {cotizacion.clienteNombre}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-slate-600">
                <span className="tabular-nums text-xs font-bold bg-violet-50 border border-violet-200 text-violet-950 px-2.5 py-1">
                  {cotizacion.consecutivoLabel}
                </span>
                <StatusBadge estado={cotizacion.estado} size="md" />
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-violet-700" />
                  Emitida el {formatDateShort(cotizacion.fechaEmision)} (válida{' '}
                  {cotizacion.validezDias} días)
                </span>
                {cotizacion.clienteTelefono && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-violet-700" />
                    {cotizacion.clienteTelefono}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-600">
                PDF actual: {docMeta.tituloCorto} · Plantilla:{' '}
                <strong className="text-violet-900">{snapshotTemplate.nombre}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => shareOrDownloadCotizacionPdf(cotizacion, negocio, suscripcion, true)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 profab-btn-primary text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Enviar PDF por WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => shareOrDownloadCotizacionPdf(cotizacion, negocio, suscripcion, false)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-violet-50 border border-violet-300 text-violet-900 text-xs font-bold transition cursor-pointer"
              title="Descargar PDF"
              aria-label="Descargar PDF"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">PDF</span>
            </button>
          </div>
        </div>

        <DetalleMetricas
          cotizacion={cotizacion}
          esSaldoActivo={esSaldoActivo}
          pct={pct}
          simbolo={simbolo}
          moneda={moneda}
        />
      </section>

      <div className="grid lg:grid-cols-12 gap-3 md:gap-4 items-start">
        <DetalleAbonosPanel
          cotizacion={cotizacion}
          esSaldoActivo={esSaldoActivo}
          puedeAbonar={puedeAbonar}
          simbolo={simbolo}
          moneda={moneda}
          busy={busy}
          onEstadoChange={handleEstadoChange}
          onOpenAbonoModal={() => {
            setAbonoForm((prev) => ({ ...prev, monto: '', fechaPago: todayIsoDate() }))
            setShowAbonoModal(true)
          }}
          onDownloadAbono={(abono) =>
            shareOrDownloadAbonoPdf(cotizacion, abono, negocio, suscripcion)
          }
          onAnularAbono={handleAnularAbono}
        />

        <DetalleTrabajoCard cotizacion={cotizacion} simbolo={simbolo} moneda={moneda} />
      </div>

      <AbonoModal
        open={showAbonoModal}
        saldoPendiente={cotizacion.saldoPendiente}
        simbolo={simbolo}
        moneda={moneda}
        abonoForm={abonoForm}
        setAbonoForm={setAbonoForm}
        busy={busy}
        onClose={() => setShowAbonoModal(false)}
        onSubmit={handleRegistrarAbono}
      />
    </div>
  )
}