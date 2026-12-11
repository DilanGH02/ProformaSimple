import { Plus, Trash2 } from 'lucide-react'
import { formatMoney } from '../../utils/formatters.js'

export default function QuoteLineasSection({
  items,
  lines,
  simbolo,
  moneda,
  onAddLine,
  onUpdateLine,
  onRemoveLine,
  showGarantia,
  notasGarantia,
  setNotasGarantia,
}) {
  return (
    <section className="p-3 sm:p-5 space-y-2.5 sm:space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-xl font-bold text-[#131025]">Líneas de la cotización</h2>
        <span className="text-xs font-semibold text-violet-600">
          {items.length} {items.length === 1 ? 'línea' : 'líneas'}
        </span>
      </div>

      <div>
        <div className="quote-line quote-line-header" aria-hidden="true">
          <span>#</span>
          <span>Descripción</span>
          <span>Cantidad</span>
          <span className="text-right">Precio unitario</span>
          <span className="text-right">Total</span>
        </div>

        {items.map((item, idx) => (
          <div key={idx} className="quote-line">
            <span aria-hidden="true" className="quote-line-number">
              {idx + 1}
            </span>
            <div className="quote-line-description min-w-0">
              <input
                type="text"
                aria-label={`Descripción de la línea ${idx + 1}`}
                maxLength={255}
                value={item.descripcion}
                onChange={(e) => onUpdateLine(idx, 'descripcion', e.target.value)}
                placeholder={`Trabajo o repuesto #${idx + 1}`}
                className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-white border border-violet-200/80 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <label className="min-w-0">
              <span className="quote-mobile-label">Cantidad</span>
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
                className="quote-number"
              />
            </label>
            <label className="min-w-0">
              <span className="quote-mobile-label">Precio unitario</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                aria-label={'Precio unitario de la línea ' + (idx + 1)}
                value={item.precioUnitario}
                onChange={(e) => onUpdateLine(idx, 'precioUnitario', e.target.value)}
                placeholder="0.00"
                className="quote-number"
              />
            </label>
            <div className="min-w-0 text-right">
              <span className="quote-mobile-label">Total</span>
              <output className="block px-1 text-sm font-bold tabular-nums wrap-break-word">
                {formatMoney(lines[idx].monto, simbolo, moneda)}
              </output>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onRemoveLine(idx)}
                className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                aria-label="Quitar línea"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAddLine}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-violet-50 border border-violet-200 hover:border-violet-600 hover:bg-violet-100/60 text-xs font-bold text-violet-800 transition cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Agregar línea
      </button>

      {showGarantia && (
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="quote-notes">
            Notas / Garantía
          </label>
          <textarea
            id="quote-notes"
            rows={2}
            value={notasGarantia}
            onChange={(e) => setNotasGarantia(e.target.value)}
            placeholder="Garantía, tiempo de entrega o condiciones..."
            className="w-full px-3 sm:px-3.5 py-2 sm:py-2.5 border border-violet-200/80 text-sm"
          />
        </div>
      )}
    </section>
  )
}
