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
    <div className="fixed inset-0 z-50 bg-[#140729]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-h-[90dvh] overflow-y-auto sm:max-w-md shadow-2xl border border-violet-200/80 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">Registrar abono</h3>
            <p className="text-xs text-slate-500">
              Saldo pendiente:{' '}
              <strong className="font-mono-num text-violet-900">
                {formatMoney(saldoPendiente, simbolo, moneda)}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar registro de abono"
            className="p-2 text-slate-400 hover:text-violet-900 hover:bg-violet-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-600">Monto recibido *</label>
              <button
                type="button"
                onClick={() =>
                  setAbonoForm((prev) => ({ ...prev, monto: String(saldoPendiente) }))
                }
                className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                Liquidar saldo total
              </button>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-500">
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
                className="w-full pl-9 pr-4 py-3 border border-violet-200/80 text-lg font-mono-num font-extrabold text-right focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Método de pago</label>
              <select
                value={abonoForm.metodoPago}
                onChange={(e) => setAbonoForm({ ...abonoForm, metodoPago: e.target.value })}
                className="w-full px-3 py-2.5 border border-violet-200/80 text-sm font-medium bg-white"
              >
                {METODOS_PAGO.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Fecha</label>
              <input
                type="date"
                value={abonoForm.fechaPago}
                onChange={(e) => setAbonoForm({ ...abonoForm, fechaPago: e.target.value })}
                className="w-full px-3 py-2.5 border border-violet-200/80 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Referencia / Comprobante (opcional)
            </label>
            <input
              type="text"
              value={abonoForm.referencia}
              onChange={(e) => setAbonoForm({ ...abonoForm, referencia: e.target.value })}
              placeholder="Ej. SINPE-908812"
              className="w-full px-3.5 py-2.5 border border-violet-200/80 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Nota breve (opcional)
            </label>
            <input
              type="text"
              value={abonoForm.nota}
              onChange={(e) => setAbonoForm({ ...abonoForm, nota: e.target.value })}
              placeholder="Ej. Segundo tracto al entregar repuesto"
              className="w-full px-3.5 py-2.5 border border-violet-200/80 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3.5 profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Guardar abono'}
          </button>
        </form>
      </div>
    </div>
  )
}