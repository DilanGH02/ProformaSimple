import { useState } from 'react'
import { Boxes, ListChecks, Minus, Plus, Trash2 } from 'lucide-react'
import { formatMoney } from '../../utils/formatters.js'

export default function QuoteLineasSection({
  items,
  lines,
  simbolo,
  moneda,
  frequentItems = [],
  onSelectFrequentItem,
  onAddLine,
  onOpenCatalog,
  onUpdateLine,
  onRemoveLine,
  showGarantia,
  notasGarantia,
  setNotasGarantia,
}) {
  const [activeSuggestIdx, setActiveSuggestIdx] = useState(null)

  const getFilteredFrequent = (text) => {
    const q = String(text || '').trim().toLowerCase()
    return frequentItems
      .filter((it) => {
        const desc = (it.descripcion || '').toLowerCase()
        if (!q) return true
        return desc.includes(q) && desc !== q
      })
      .slice(0, 6)
  }
  const stepQuantity = (idx, currentVal, delta) => {
    const parsed = parseInt(String(currentVal || '1'), 10)
    const base = Number.isFinite(parsed) && parsed > 0 ? parsed : 1
    const next = Math.max(1, base + delta)
    onUpdateLine(idx, 'cantidad', String(next))
  }

  return (
    <section className="p-4 sm:p-5 space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[var(--salcot-text)] truncate">
          <ListChecks className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span className="truncate">Líneas de cotización</span>
        </h2>
        <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
          {items.length} {items.length === 1 ? 'ítem' : 'ítems'}
        </span>
      </div>

      <div>
        <div className="quote-line quote-line-header" aria-hidden="true">
          <span className="text-center">#</span>
          <span>Descripción</span>
          <span className="text-center">Cantidad</span>
          <span className="text-right">Precio unit.</span>
          <span className="text-right">Total</span>
        </div>

        {items.map((item, idx) => {
          const qtyNum = parseInt(String(item.cantidad || '1'), 10)
          const canDecrement = Number.isFinite(qtyNum) ? qtyNum > 1 : false

          return (
            <div key={idx} className="quote-line last:border-b-0">
              <span aria-hidden="true" className="quote-line-number">
                {idx + 1}
              </span>

              <div className="quote-line-description min-w-0 relative">
                <input
                  type="text"
                  aria-label={`Descripción de la línea ${idx + 1}`}
                  maxLength={255}
                  value={item.descripcion}
                  onFocus={() => setActiveSuggestIdx(idx)}
                  onBlur={() => setTimeout(() => setActiveSuggestIdx(null), 160)}
                  onChange={(e) => {
                    onUpdateLine(idx, 'descripcion', e.target.value)
                    setActiveSuggestIdx(idx)
                  }}
                  placeholder={`Descripción #${idx + 1}`}
                  className="salcot-input"
                />

                {activeSuggestIdx === idx &&
                  onSelectFrequentItem &&
                  (() => {
                    const matches = getFilteredFrequent(item.descripcion)
                    if (matches.length === 0) return null
                    return (
                      <div className="absolute left-0 right-0 top-full mt-1 rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-xl z-30 overflow-hidden">
                        <p className="px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] bg-[var(--salcot-surface-2)] border-b border-[var(--salcot-border)]">
                          Ítems usados anteriormente
                        </p>
                        {matches.map((freq, mIdx) => (
                          <button
                            key={`${freq.descripcion}-${mIdx}`}
                            type="button"
                            onMouseDown={() => {
                              onSelectFrequentItem(idx, freq)
                              setActiveSuggestIdx(null)
                            }}
                            className="w-full px-3.5 py-2 text-left hover:bg-[var(--salcot-surface-2)] flex items-center justify-between gap-2.5 transition cursor-pointer"
                          >
                            <span className="text-xs sm:text-sm font-semibold text-[var(--salcot-text)] truncate">
                              {freq.descripcion}
                            </span>
                            <span className="text-xs font-mono-num font-bold text-[var(--salcot-accent-text)] shrink-0">
                              {formatMoney(freq.precioUnitario, simbolo, moneda)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )
                  })()}
              </div>

              <label className="min-w-0">
                <span className="quote-mobile-label">Cantidad</span>
                <div className="salcot-stepper">
                  <button
                    type="button"
                    disabled={!canDecrement}
                    onClick={() => stepQuantity(idx, item.cantidad, -1)}
                    aria-label={`Disminuir cantidad de línea ${idx + 1}`}
                    className="salcot-stepper-btn"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={'Cantidad de la línea ' + (idx + 1)}
                    value={item.cantidad}
                    onChange={(e) => {
                      if (/^\d{0,9}$/.test(e.target.value)) {
                        onUpdateLine(idx, 'cantidad', e.target.value)
                      }
                    }}
                    className="salcot-stepper-input"
                  />
                  <button
                    type="button"
                    onClick={() => stepQuantity(idx, item.cantidad, 1)}
                    aria-label={`Aumentar cantidad de línea ${idx + 1}`}
                    className="salcot-stepper-btn"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </label>

              <label className="min-w-0">
                <span className="quote-mobile-label">Precio unitario</span>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--salcot-text-muted)] pointer-events-none">
                    {simbolo}
                  </span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    aria-label={'Precio unitario de la línea ' + (idx + 1)}
                    value={item.precioUnitario}
                    onChange={(e) => onUpdateLine(idx, 'precioUnitario', e.target.value)}
                    placeholder="0.00"
                    className="quote-number pl-6 pr-2.5 text-right"
                  />
                </div>
              </label>

              <div className="min-w-0 text-right">
                <span className="quote-mobile-label">Total</span>
                <output className="block px-1 text-sm font-extrabold text-[var(--salcot-text)] tabular-nums wrap-break-word">
                  {formatMoney(lines[idx].monto, simbolo, moneda)}
                </output>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onRemoveLine(idx)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                  aria-label="Quitar línea"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className={`grid gap-2 ${onOpenCatalog ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          onClick={onAddLine}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-dashed border-[var(--salcot-border-strong)] bg-[var(--salcot-surface-2)] hover:border-[var(--salcot-accent)] hover:bg-[var(--salcot-accent-soft)] text-xs font-bold text-[var(--salcot-text)] hover:text-[var(--salcot-accent-text)] transition cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">Agregar línea</span>
        </button>

        {onOpenCatalog && (
          <button
            type="button"
            onClick={onOpenCatalog}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl salcot-btn-secondary text-xs font-bold cursor-pointer"
          >
            <Boxes className="w-4 h-4 text-[var(--salcot-accent-text)] shrink-0" />
            <span className="truncate">Del catálogo</span>
          </button>
        )}
      </div>

      {showGarantia && (
        <div className="salcot-group">
          <label className="salcot-cell" htmlFor="quote-notes">
            <span className="salcot-cell-label">Notas / Garantía</span>
            <textarea
              id="quote-notes"
              rows={2}
              value={notasGarantia}
              onChange={(e) => setNotasGarantia(e.target.value)}
              className="salcot-cell-input resize-none"
            />
          </label>
        </div>
      )}
    </section>
  )
}
