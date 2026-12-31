import { useEffect, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FilePlus2,
  Loader2,
  MapPin,
  Pencil,
  Printer,
  QrCode,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
} from 'lucide-react'
import { formatDateShort, todayIsoDate } from '../../utils/formatters.js'
import {
  ESTADOS_OPERATIVOS,
  getCategoriaMeta,
  getEquipoEstado,
  getMantenimientoTipos,
  getOperationalStatusMeta,
  getPropiedadLabel,
  getPublicQrUrl,
} from '../../data/inventarioDemo.js'
import { generateQrDataUrl } from '../../services/qrService.js'

function nextYearIso(baseIso) {
  const d = new Date(`${baseIso || todayIsoDate()}T00:00:00`)
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

export default function EquipoDetailModal({
  equipo,
  defaultTecnicoNombre = '',
  canUpdateEquipo = true,
  canDeleteEquipo = false,
  canQuote = true,
  busy = false,
  onClose,
  onEditEquipo,
  onAddMaintenance,
  onUpdateMaintenance,
  onDeleteMaintenance,
  onDeleteEquipo,
  onPrintSticker,
  onOpenPublic,
  onQuoteRecharge,
}) {
  const [qrUrl, setQrUrl] = useState('')
  const [showMaintForm, setShowMaintForm] = useState(false)
  const [editingHistId, setEditingHistId] = useState(null)
  const [histTipo, setHistTipo] = useState('')
  const [histFecha, setHistFecha] = useState('')
  const [histTecnico, setHistTecnico] = useState('')
  const [histNota, setHistNota] = useState('')

  const tipos = getMantenimientoTipos(equipo?.categoria)
  const [tipo, setTipo] = useState(() => tipos[0])
  const [estadoOperativo, setEstadoOperativo] = useState(
    () => equipo?.estadoOperativo || 'EN_CLIENTE',
  )
  const [clienteNombre, setClienteNombre] = useState(() => equipo?.clienteNombre || '')
  const [ubicacion, setUbicacion] = useState(() => equipo?.ubicacion || '')
  const [tecnico, setTecnico] = useState(() => defaultTecnicoNombre || '')
  const [proximoVencimiento, setProximoVencimiento] = useState(() =>
    equipo?.proximoVencimiento ? nextYearIso(todayIsoDate()) : '',
  )
  const [nota, setNota] = useState('')

  useEffect(() => {
    if (!equipo) return
    let active = true
    const qrTarget = equipo.publicToken || equipo.codigoQr
    generateQrDataUrl(getPublicQrUrl(qrTarget), 280)
      .then((url) => {
        if (active) setQrUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [equipo])

  if (!equipo) return null

  const estado = getEquipoEstado(equipo.proximoVencimiento)
  const opMeta = getOperationalStatusMeta(equipo.estadoOperativo)
  const catMeta = getCategoriaMeta(equipo.categoria)
  const publicIdentifier = equipo.publicToken || equipo.codigoQr

  const badgeClass =
    estado.code === 'VENCIDO'
      ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
      : estado.code === 'POR_VENCER'
        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'

  const opClass =
    equipo.estadoOperativo === 'EN_BODEGA'
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : equipo.estadoOperativo === 'EN_PRESTAMO'
        ? 'bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)] border-[var(--salcot-accent)]/30'
        : equipo.estadoOperativo === 'EN_TALLER'
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
          : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] border-[var(--salcot-border-strong)]'

  const handleOpenMaint = () => {
    if (!showMaintForm) {
      setTipo(getMantenimientoTipos(equipo.categoria)[0])
      setEstadoOperativo(equipo.estadoOperativo || 'EN_CLIENTE')
      setClienteNombre(equipo.clienteNombre || '')
      setUbicacion(equipo.ubicacion || '')
      setTecnico(defaultTecnicoNombre || '')
      setProximoVencimiento(equipo.proximoVencimiento ? nextYearIso(todayIsoDate()) : '')
    }
    setShowMaintForm((v) => !v)
  }

  const handleSaveMaintenance = async (e) => {
    e.preventDefault()
    await onAddMaintenance(equipo.id, {
      fecha: todayIsoDate(),
      tipo,
      estadoOperativo,
      clienteNombre: estadoOperativo === 'EN_BODEGA' ? '' : clienteNombre.trim(),
      ubicacion: ubicacion.trim() || equipo.ubicacion,
      tecnico: tecnico.trim() || defaultTecnicoNombre || undefined,
      nota: nota.trim() || `${tipo} registrada.`,
      proximoVencimiento: proximoVencimiento || undefined,
    })
    setNota('')
    setShowMaintForm(false)
  }

  const handleStartEditHist = (h) => {
    setEditingHistId(h.id)
    setHistTipo(h.tipo || '')
    setHistFecha(h.fecha || todayIsoDate())
    setHistTecnico(h.tecnico || '')
    setHistNota(h.nota || '')
  }

  const handleSaveEditHist = async (e) => {
    e.preventDefault()
    if (!editingHistId || !onUpdateMaintenance) return
    await onUpdateMaintenance(equipo.id, editingHistId, {
      tipo: histTipo.trim() || undefined,
      fecha: histFecha || undefined,
      tecnico: histTecnico.trim(),
      nota: histNota.trim(),
    })
    setEditingHistId(null)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipo-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-2xl"
      >
        {/* Header fijo */}
        <div className="shrink-0 px-5 pt-4 pb-3 sm:px-6 sm:pt-5 border-b border-[var(--salcot-border)] bg-[var(--salcot-surface)]">
          <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto mb-3" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-[11px] font-extrabold font-mono-num text-[var(--salcot-text)]">
                  <QrCode className="w-3 h-3 text-[var(--salcot-accent-text)]" />
                  {equipo.codigoQr}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${opClass}`}
                >
                  {opMeta.label}
                </span>
                {equipo.proximoVencimiento && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${badgeClass}`}
                  >
                    {estado.code === 'AL_DIA' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <ShieldAlert className="w-3 h-3" />
                    )}
                    {estado.label}
                  </span>
                )}
              </div>
              <h2
                id="equipo-detail-title"
                className="text-lg font-extrabold text-[var(--salcot-text)] leading-tight pt-0.5"
              >
                {equipo.nombre}
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                {catMeta.label} · {equipo.clienteNombre || 'En inventario propio'} ·{' '}
                {getPropiedadLabel(equipo.propiedad)}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {canUpdateEquipo && onEditEquipo && (
                <button
                  type="button"
                  onClick={() => onEditEquipo(equipo)}
                  title="Editar unidad"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-accent-text)] hover:bg-[var(--salcot-accent-soft)] cursor-pointer transition"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
              {canDeleteEquipo && (
                <button
                  type="button"
                  onClick={() => onDeleteEquipo?.(equipo)}
                  title="Eliminar unidad"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar detalle"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">

        {/* Bloque QR + datos clave */}
        <div className="rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] p-3.5 flex items-center gap-4">
          <div className="w-24 h-24 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center border border-[var(--salcot-border)]">
            {qrUrl ? (
              <img src={qrUrl} alt={`QR ${equipo.codigoQr}`} className="w-full h-full object-contain" />
            ) : (
              <QrCode className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5 text-xs">
            <p className="flex items-start gap-1.5 text-[var(--salcot-text)] font-semibold">
              <MapPin className="w-3.5 h-3.5 text-[var(--salcot-text-muted)] shrink-0 mt-0.5" />
              <span>{equipo.ubicacion || 'Sin ubicación registrada'}</span>
            </p>
            {(equipo.marca || equipo.capacidad) && (
              <p className="text-[var(--salcot-text-muted)]">
                {[equipo.marca, equipo.capacidad].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="text-[var(--salcot-text-muted)]">
              Serie: <strong className="text-[var(--salcot-text)] font-mono-num">{equipo.serie || '—'}</strong>
              {equipo.numeroPlaca ? (
                <>
                  {' · '}Placa:{' '}
                  <strong className="text-[var(--salcot-text)] font-mono-num">
                    {equipo.numeroPlaca}
                  </strong>
                </>
              ) : null}
            </p>
            {equipo.fechaFabricacion && (
              <p className="text-[var(--salcot-text-muted)]">
                Fabricación:{' '}
                <strong className="text-[var(--salcot-text)]">
                  {formatDateShort(equipo.fechaFabricacion)}
                </strong>
              </p>
            )}
            {equipo.proximoVencimiento && (
              <p className="text-[var(--salcot-text-muted)]">
                Próx. revisión:{' '}
                <strong className="text-[var(--salcot-text)]">
                  {formatDateShort(equipo.proximoVencimiento)}
                </strong>
                {equipo.proximaAccion ? ` (${equipo.proximaAccion})` : ''}
              </p>
            )}
            {equipo.pruebaHidrostatica && (
              <p className="text-[var(--salcot-text-muted)]">
                Hidrostática:{' '}
                <strong className="text-[var(--salcot-text)]">
                  {formatDateShort(equipo.pruebaHidrostatica)}
                </strong>
              </p>
            )}
          </div>
        </div>

        {/* Acciones principales */}
        <div className="space-y-2">
          {canUpdateEquipo && (
            <button
              type="button"
              onClick={handleOpenMaint}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl profab-btn-primary text-white text-sm font-extrabold cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              <span>{showMaintForm ? 'Cancelar registro' : 'Registrar movimiento o servicio'}</span>
            </button>
          )}

          <div className={`grid gap-2 ${canQuote ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <button
              type="button"
              onClick={() => onOpenPublic(publicIdentifier)}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl salcot-btn-secondary text-[11px] font-bold cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[var(--salcot-accent-text)]" />
              <span>Vista QR</span>
            </button>
            <button
              type="button"
              onClick={() => onPrintSticker(equipo)}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl salcot-btn-secondary text-[11px] font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[var(--salcot-text-2)]" />
              <span>Etiqueta PDF</span>
            </button>
            {canQuote && (
              <button
                type="button"
                onClick={() => onQuoteRecharge(equipo)}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl salcot-btn-secondary text-[11px] font-bold cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4 text-emerald-500" />
                <span>Cotizar</span>
              </button>
            )}
          </div>
        </div>

        {/* Formulario inline para registrar movimiento / mantenimiento / cambio de estado */}
        {canUpdateEquipo && showMaintForm && (
          <form
            onSubmit={handleSaveMaintenance}
            className="rounded-2xl border border-[var(--salcot-accent)]/40 bg-[var(--salcot-surface-2)]/60 p-3.5 space-y-3"
          >
            <p className="text-xs font-extrabold text-[var(--salcot-text)] flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-[var(--salcot-accent-text)]" />
              Actualizar estado o registrar servicio
            </p>
            <div className="salcot-group">
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Tipo de evento</span>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value)}
                    className="salcot-cell-input"
                  >
                    {tipos.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Estado operativo</span>
                  <select
                    value={estadoOperativo}
                    onChange={(e) => setEstadoOperativo(e.target.value)}
                    className="salcot-cell-input"
                  >
                    {ESTADOS_OPERATIVOS.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {estadoOperativo !== 'EN_BODEGA' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
                  <label className="salcot-cell">
                    <span className="salcot-cell-label">Cliente asignado</span>
                    <input
                      type="text"
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      className="salcot-cell-input"
                    />
                  </label>
                  <label className="salcot-cell">
                    <span className="salcot-cell-label">Ubicación</span>
                    <input
                      type="text"
                      value={ubicacion}
                      onChange={(e) => setUbicacion(e.target.value)}
                      className="salcot-cell-input"
                    />
                  </label>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Próx. revisión / devolución</span>
                  <input
                    type="date"
                    value={proximoVencimiento}
                    onChange={(e) => setProximoVencimiento(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Responsable</span>
                  <input
                    type="text"
                    value={tecnico}
                    onChange={(e) => setTecnico(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
              </div>
              <label className="salcot-cell">
                <span className="salcot-cell-label">Observación</span>
                <input
                  type="text"
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  className="salcot-cell-input"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Guardar actualización en historial</span>
            </button>
          </form>
        )}

        {/* Historial */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Historial ({equipo.historial?.length || 0})
          </h3>
          <div className="space-y-2">
            {(equipo.historial || []).map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/50 p-3 space-y-1.5"
              >
                {editingHistId === h.id ? (
                  <form onSubmit={handleSaveEditHist} className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={histTipo}
                        onChange={(e) => setHistTipo(e.target.value)}
                        placeholder="Tipo de servicio"
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-xs font-bold text-[var(--salcot-text)]"
                      />
                      <input
                        type="date"
                        value={histFecha}
                        onChange={(e) => setHistFecha(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-xs text-[var(--salcot-text)]"
                      />
                    </div>
                    <input
                      type="text"
                      value={histTecnico}
                      onChange={(e) => setHistTecnico(e.target.value)}
                      placeholder="Responsable / técnico"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-xs text-[var(--salcot-text)]"
                    />
                    <input
                      type="text"
                      value={histNota}
                      onChange={(e) => setHistNota(e.target.value)}
                      placeholder="Detalle o nota"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-xs text-[var(--salcot-text)]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingHistId(null)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[var(--salcot-text-muted)] hover:bg-[var(--salcot-surface)] cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-60"
                      >
                        Guardar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[var(--salcot-text)]">{h.tipo}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono-num text-[var(--salcot-text-muted)]">
                          {formatDateShort(h.fecha)}
                        </span>
                        {canUpdateEquipo && onUpdateMaintenance && (
                          <button
                            type="button"
                            onClick={() => handleStartEditHist(h)}
                            title="Editar registro"
                            className="p-1 rounded text-[var(--salcot-text-muted)] hover:text-[var(--salcot-accent-text)] hover:bg-[var(--salcot-surface)] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                        {canUpdateEquipo && onDeleteMaintenance && (
                          <button
                            type="button"
                            onClick={() => onDeleteMaintenance(equipo.id, h.id)}
                            title="Eliminar registro"
                            className="p-1 rounded text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[var(--salcot-text-2)]">{h.nota}</p>
                    {h.tecnico && (
                      <p className="text-[10px] font-semibold text-[var(--salcot-text-muted)]">
                        Responsable: {h.tecnico}
                      </p>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}
