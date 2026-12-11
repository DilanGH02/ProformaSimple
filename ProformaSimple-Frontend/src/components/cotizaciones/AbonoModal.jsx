import { Loader2, X } from 'lucide-react'
import { formatMoney, METODOS_PAGO } from '../../utils/formatters.js'

export default function AbonoModal({
  open,
  saldoPendiente,
  simbolo,
  moneda,
  abonoForm,
  setAbonoForm,
  busy,
  onClose,
  onSubmit,
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[var(--salcot-surface)] w-full max-h-[90dvh] overflow-y-auto sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[var(--salcot-border-strong)] p-5 sm:p-6 space-y-5">
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1 mb-1" />

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold text-[var(--salcot-text)]">Registrar abono</h3>
            <p className="text-xs text-[var(--salcot-text-muted)]">
              Saldo pendiente:{' '}
              <strong className="font-mono-num text-[var(--salcot-text)]">
                {formatMoney(saldoPendiente, simbolo, moneda)}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar registro de abono"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="business-label">Monto recibido *</label>
              <button
                type="button"
                onClick={() =>
                  setAbonoForm((prev) => ({ ...prev, monto: String(saldoPendiente) }))
                }
                className="text-[11px] font-extrabold text-[var(--salcot-accent-text)] hover:underline cursor-pointer"
              >
                Liquidar saldo total
              </button>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[var(--salcot-accent-text)]">
                {simbolo}
              </span>
              <input
                type="number"
                required
                min="0.01"
                max={saldoPendiente}
                step="any"
                inputMode="decimal"
                value={abonoForm.monto}
                onChange={(e) => setAbonoForm({ ...abonoForm, monto: e.target.value })}
                placeholder="0"
                className="salcot-input pl-9 pr-4 py-3 text-lg font-mono-num font-extrabold text-right"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="business-label">
              Método de pago
              <select
                value={abonoForm.metodoPago}
                onChange={(e) => setAbonoForm({ ...abonoForm, metodoPago: e.target.value })}
                className="business-field"
              >
                {METODOS_PAGO.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="business-label">
              Fecha
              <input
                type="date"
                value={abonoForm.fechaPago}
                onChange={(e) => setAbonoForm({ ...abonoForm, fechaPago: e.target.value })}
                className="business-field"
              />
            </label>
          </div>

          <label className="business-label">
            Referencia / Comprobante (opcional)
            <input
              type="text"
              value={abonoForm.referencia}
              onChange={(e) => setAbonoForm({ ...abonoForm, referencia: e.target.value })}
              placeholder="Ej. SINPE-908812"
              className="business-field"
            />
          </label>

          <label className="business-label">
            Nota breve (opcional)
            <input
              type="text"
              value={abonoForm.nota}
              onChange={(e) => setAbonoForm({ ...abonoForm, nota: e.target.value })}
              placeholder="Ej. Segundo tracto al entregar repuesto"
              className="business-field"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3.5 profab-btn-primary disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Guardar abono'}
          </button>
        </form>
      </div>
    </div>
  )
}
