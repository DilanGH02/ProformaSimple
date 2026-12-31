import { useEffect, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  FilePlus2,
  Loader2,
  MapPin,
  Pencil,
  Printer,
  QrCode,
  Trash2,
  Wrench,
  X,
} from 'lucide-react'
import {
  getProductoStockEstado,
  STOCK_MOVIMIENTO_MOTIVOS,
} from '../../data/inventarioDemo.js'
import { generateQrDataUrl } from '../../services/qrService.js'
import { formatDateShort, formatMoney, todayIsoDate } from '../../utils/formatters.js'

export default function ProductoDetailModal({
  producto,
  simbolo = '₡',
  moneda = 'CRC',
  canEditCatalog = true,
  canAdjustStock = true,
  canQuote = true,
  busy = false,
  onClose,
  onAdjustStock,
  onEditProduct,
  onDeleteProduct,
  onQuoteProduct,
  onPrintTag,
}) {
  const [qrUrl, setQrUrl] = useState('')
  const [showMoveForm, setShowMoveForm] = useState(false)
  const [movTipo, setMovTipo] = useState('ENTRADA')
  const [cantidad, setCantidad] = useState('1')
  const [motivo, setMotivo] = useState(STOCK_MOVIMIENTO_MOTIVOS[0])
  const [nota, setNota] = useState('')

  useEffect(() => {
    if (!producto) return
    let active = true
    generateQrDataUrl(`SKU:${producto.sku}|${producto.nombre}`, 240)
      .then((url) => {
        if (active) setQrUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [producto])

  if (!producto) return null

  const esServicio = producto.tipo === 'SERVICIO' || producto.controlaStock === false
  const stockMeta = getProductoStockEstado(producto)
  const margen =
    !esServicio && producto.costo > 0 && producto.precioVenta > 0
      ? Math.round(((producto.precioVenta - producto.costo) / producto.precioVenta) * 100)
      : null

  const badgeClass =
    stockMeta.code === 'AGOTADO'
      ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
      : stockMeta.code === 'BAJO'
        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
        : stockMeta.code === 'SERVICIO'
          ? 'bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)] border-[var(--salcot-accent)]/30'
          : stockMeta.code === 'SOLO_PRECIO'
            ? 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] border-[var(--salcot-border-strong)]'
            : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'

  const handleSaveMove = async (e) => {
    e.preventDefault()
    const qty = Math.max(0.001, Number(cantidad || '1') || 1)
    await onAdjustStock(producto.id, {
      fecha: todayIsoDate(),
      tipo: movTipo,
      cantidad: qty,
      motivo,
      nota: nota.trim() || undefined,
    })
    setCantidad('1')
    setNota('')
    setShowMoveForm(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="producto-detail-title"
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
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-[11px] font-extrabold font-mono-num text-[var(--salcot-text)]">
                  {esServicio ? <Wrench className="w-3 h-3" /> : <Boxes className="w-3 h-3" />}
                  {producto.sku}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${badgeClass}`}
                >
                  {stockMeta.label}
                </span>
              </div>
              <h2
                id="producto-detail-title"
                className="text-lg font-extrabold text-[var(--salcot-text)] leading-tight"
              >
                {producto.nombre}
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                {producto.categoria} · Por {producto.unidad}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {canEditCatalog && (
                <>
                  <button
                    type="button"
                    onClick={() => onEditProduct?.(producto)}
                    title="Editar ítem"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-2)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct?.(producto)}
                    title="Eliminar ítem"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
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

        {/* Precio + QR + datos */}
        <div className="rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] p-3.5 flex items-center gap-4">
          <div className="w-20 h-20 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center border border-[var(--salcot-border)]">
            {qrUrl ? (
              <img src={qrUrl} alt={`QR ${producto.sku}`} className="w-full h-full object-contain" />
            ) : (
              <QrCode className="w-7 h-7 text-slate-400" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--salcot-text-muted)]">
              Precio de venta
            </p>
            <p className="text-2xl font-extrabold text-[var(--salcot-text)] font-mono-num leading-none">
              {formatMoney(producto.precioVenta, simbolo, moneda)}
            </p>
            <div className="flex items-center gap-3 flex-wrap pt-1 text-xs text-[var(--salcot-text-muted)]">
              {!esServicio && (
                <span>
                  Stock:{' '}
                  <strong className="text-[var(--salcot-text)] font-mono-num">
                    {producto.stockActual}
                  </strong>{' '}
                  (mín. {producto.stockMinimo})
                </span>
              )}
              {canEditCatalog && margen !== null && (
                <span>
                  Margen: <strong className="text-emerald-500 font-mono-num">{margen}%</strong>
                </span>
              )}
            </div>
            {producto.ubicacion && (
              <p className="flex items-center gap-1 text-[11px] text-[var(--salcot-text-muted)] pt-0.5">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{producto.ubicacion}</span>
              </p>
            )}
          </div>
        </div>

        {producto.notas && (
          <p className="text-xs text-[var(--salcot-text-2)] bg-[var(--salcot-surface-2)]/60 border border-[var(--salcot-border)] rounded-xl px-3.5 py-2.5">
            {producto.notas}
          </p>
        )}

        {/* Acciones */}
        <div className="space-y-2">
          {canQuote && (
            <button
              type="button"
              onClick={() => onQuoteProduct(producto)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl profab-btn-primary text-white text-sm font-extrabold cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Cotizar este {esServicio ? 'servicio' : 'producto'}</span>
            </button>
          )}

          <div
            className={`grid gap-2 ${
              esServicio || !canAdjustStock ? 'grid-cols-1' : 'grid-cols-2'
            }`}
          >
            {!esServicio && canAdjustStock && (
              <button
                type="button"
                onClick={() => setShowMoveForm((v) => !v)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl salcot-btn-secondary text-xs font-bold cursor-pointer"
              >
                <Boxes className="w-4 h-4 text-[var(--salcot-accent-text)]" />
                <span>{showMoveForm ? 'Cancelar ajuste' : 'Entrada / Salida'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onPrintTag(producto)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl salcot-btn-secondary text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[var(--salcot-text-2)]" />
              <span>Etiqueta QR PDF</span>
            </button>
          </div>
        </div>

        {/* Formulario rápido de movimiento de stock */}
        {!esServicio && canAdjustStock && showMoveForm && (
          <form
            onSubmit={handleSaveMove}
            className="rounded-2xl border border-[var(--salcot-accent)]/40 bg-[var(--salcot-surface-2)]/60 p-3.5 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMovTipo('ENTRADA')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  movTipo === 'ENTRADA'
                    ? 'bg-emerald-600 text-white border-transparent'
                    : 'bg-[var(--salcot-surface)] text-[var(--salcot-text-2)] border-[var(--salcot-border)]'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Entrada (+ stock)
              </button>
              <button
                type="button"
                onClick={() => setMovTipo('SALIDA')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  movTipo === 'SALIDA'
                    ? 'bg-rose-600 text-white border-transparent'
                    : 'bg-[var(--salcot-surface)] text-[var(--salcot-text-2)] border-[var(--salcot-border)]'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Salida (- stock)
              </button>
            </div>

            <div className="salcot-group">
              <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Cantidad *</span>
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    required
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    className="salcot-cell-input font-mono-num"
                  />
                </label>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Motivo</span>
                  <select
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    className="salcot-cell-input"
                  >
                    {STOCK_MOVIMIENTO_MOTIVOS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="salcot-cell">
                <span className="salcot-cell-label">Nota</span>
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
              <span>Aplicar movimiento de inventario</span>
            </button>
          </form>
        )}

        {/* Historial de movimientos */}
        {!esServicio && (
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
              Movimientos recientes ({producto.movimientos?.length || 0})
            </h3>
            {producto.movimientos?.length ? (
              <div className="space-y-2">
                {producto.movimientos.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/50 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[var(--salcot-text)]">{m.motivo}</p>
                      <p className="text-[11px] text-[var(--salcot-text-2)] truncate">{m.nota}</p>
                      <p className="text-[10px] font-mono-num text-[var(--salcot-text-muted)] mt-0.5">
                        {formatDateShort(m.fecha)}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-extrabold font-mono-num shrink-0 ${
                        m.tipo === 'ENTRADA'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {m.tipo === 'ENTRADA' ? `+${m.cantidad}` : `-${m.cantidad}`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Aún no hay entradas o salidas registradas para este producto.
              </p>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  )
}
