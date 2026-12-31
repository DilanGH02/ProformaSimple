import { useEffect, useMemo, useState } from 'react'
import { Copy, Loader2, Search, X } from 'lucide-react'
import { cotizacionesApi } from '../../services/profabApi.js'
import { formatDateShort, formatMoney } from '../../utils/formatters.js'
import StatusBadge from '../StatusBadge.jsx'

export default function ClonarCotizacionModal({
  open,
  simbolo = '₡',
  moneda = 'CRC',
  onClose,
  onSelectQuote,
}) {
  const [search, setSearch] = useState('')
  const [cotizaciones, setCotizaciones] = useState(null)
  const [loadingId, setLoadingId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    let active = true
    cotizacionesApi
      .listar('todos')
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : []
        setCotizaciones(rows)
      })
      .catch(() => {
        if (active) setCotizaciones([])
      })
    return () => {
      active = false
    }
  }, [open])

  const loading = open && cotizaciones === null
  const safeList = useMemo(() => cotizaciones || [], [cotizaciones])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return safeList
    return safeList.filter((c) =>
      `${c.consecutivoLabel || ''} ${c.clienteNombre || ''}`.toLowerCase().includes(q),
    )
  }, [safeList, search])

  const handlePick = async (cot) => {
    if (loadingId) return
    setError('')
    setLoadingId(cot.id)
    try {
      const full = await cotizacionesApi.detalle(cot.id)
      onSelectQuote(full)
      onClose()
    } catch (err) {
      setError(err?.message || 'No se pudo cargar esa cotización para clonar.')
    } finally {
      setLoadingId(null)
    }
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clonar-cot-title"
      onClick={() => !loadingId && onClose()}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="clonar-cot-title"
              className="text-base sm:text-lg font-extrabold text-[var(--salcot-text)]"
            >
              Clonar cotización anterior
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)]">
              Elige una cotización para copiar sus líneas, notas y datos como base
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(loadingId)}
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--salcot-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente o #0001..."
            className="salcot-input pl-10"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/12 border border-rose-500/25 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-[var(--salcot-text-muted)]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--salcot-accent-text)]" />
              <span className="text-xs font-medium">Cargando cotizaciones...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <Copy className="w-7 h-7 text-[var(--salcot-text-muted)] mx-auto" />
              <p className="text-sm font-bold text-[var(--salcot-text)]">
                No hay cotizaciones disponibles
              </p>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Cuando crees tu primera cotización, podrás clonarla aquí en un toque.
              </p>
            </div>
          ) : (
            filtered.slice(0, 40).map((cot) => {
              const busyRow = loadingId === cot.id
              return (
                <button
                  key={cot.id}
                  type="button"
                  disabled={Boolean(loadingId)}
                  onClick={() => handlePick(cot)}
                  className="w-full text-left rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/40 hover:bg-[var(--salcot-surface-2)] hover:border-[var(--salcot-border-strong)] p-3 flex items-center justify-between gap-3 transition cursor-pointer disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="tabular-nums text-[11px] font-extrabold text-[var(--salcot-text)] bg-[var(--salcot-surface)] border border-[var(--salcot-border)] px-2 py-0.5 rounded-full">
                        {cot.consecutivoLabel}
                      </span>
                      <StatusBadge estado={cot.estado} />
                      <span className="text-[11px] text-[var(--salcot-text-muted)]">
                        {formatDateShort(cot.fechaEmision)}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-[var(--salcot-text)] truncate mt-1">
                      {cot.clienteNombre}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="tabular-nums text-sm font-extrabold text-[var(--salcot-text)]">
                      {formatMoney(cot.total, simbolo, moneda)}
                    </span>
                    {busyRow ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--salcot-accent-text)]" />
                    ) : (
                      <Copy className="w-4 h-4 text-[var(--salcot-accent-text)]" />
                    )}
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
