import { Clock, Download, Eye, Loader2, Save, Send } from 'lucide-react'
import { formatMoney, METODOS_PAGO } from '../../utils/formatters.js'

export default function QuoteTotalesSidebar({
  isEditing,
  simbolo,
  moneda,
  subtotal,
  impuestoNombre,
  impuestoPct,
  aplicaImpuesto,
  setAplicaImpuesto,
  montoImpuesto,
  otrosNum,
  total,
  tieneAdelanto,
  setTieneAdelanto,
  adelantoMonto,
  setAdelantoMonto,
  adelantoMetodo,
  setAdelantoMetodo,
  adelantoReferencia,
  setAdelantoReferencia,
  adelantoNum,
  saldo,
  saving,
  esLimiteAlcanzado,
  onSave,
  onPreview,
}) {
  return (
    <aside className="min-w-0 space-y-3 md:space-y-4">
      <section className="profab-card p-3 sm:p-5 space-y-1.5 sm:space-y-3" aria-labelledby="quote-totals">
        <h2 id="quote-totals" className="text-sm sm:text-xl font-bold text-[#131025]">
          Totales
        </h2>

        <div className="quote-total-row border-t border-violet-100 py-1 md:py-2 text-xs md:text-base">
          <span>Subtotal</span>
          <strong>{formatMoney(subtotal, simbolo, moneda)}</strong>
        </div>

        <div className="quote-total-row border-t border-violet-100 py-1 md:py-2 text-xs md:text-base">
          <div className="flex items-center gap-2">
            <span id="quote-tax-label">
              {impuestoNombre || 'IVA'} ({impuestoPct}%)
            </span>
            <button
              type="button"
              role="switch"
              aria-labelledby="quote-tax-label"
              aria-checked={aplicaImpuesto}
              onClick={() => setAplicaImpuesto((v) => !v)}
              className={`quote-switch ${aplicaImpuesto ? 'bg-violet-700' : 'bg-slate-300'}`}
            >
              <span
                className={`quote-switch-thumb ${aplicaImpuesto ? 'translate-x-5' : 'translate-x-1'}`}
              />
            </button>
          </div>
          <strong>{formatMoney(montoImpuesto, simbolo, moneda)}</strong>
        </div>

        {otrosNum > 0 && (
          <div className="quote-total-row border-t border-violet-100 py-1 md:py-2 text-xs md:text-base">
            <span>Otros cargos</span>
            <strong>{formatMoney(otrosNum, simbolo, moneda)}</strong>
          </div>
        )}

        <div className="quote-total-row bg-[#eee6fa] px-2.5 py-1.5 md:px-3.5 md:py-2 text-base md:text-xl font-extrabold text-[#421365]">
          <span>Total</span>
          <span>{formatMoney(total, simbolo, moneda)}</span>
        </div>

        {!isEditing && (
          <div className="pt-3 border-t border-violet-100 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">Registrar adelanto inicial</p>
                <p className="text-xs text-slate-500">
                  Solo si el cliente ya aprobó y dio adelanto hoy (activa el saldo real).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={tieneAdelanto}
                aria-label="Registrar adelanto inicial"
                onClick={() => setTieneAdelanto((v) => !v)}
                className={`relative inline-flex h-7 w-12 items-center transition cursor-pointer ${
                  tieneAdelanto ? 'bg-emerald-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform bg-white shadow transition ${
                    tieneAdelanto ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {tieneAdelanto && (
              <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-2.5 bg-emerald-50/70 border border-emerald-200/80 p-2.5 md:p-3.5">
                <div className="relative">
                  <label
                    className="block text-[11px] font-bold text-emerald-900 mb-1"
                    htmlFor="quote-deposit-amount"
                  >
                    Monto adelanto
                  </label>
                  <span className="absolute left-3 bottom-2 text-xs font-bold text-emerald-700">
                    {simbolo}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    id="quote-deposit-amount"
                    value={adelantoMonto}
                    onChange={(e) => setAdelantoMonto(e.target.value)}
                    placeholder="0"
                    className="w-full pl-8 pr-3 py-1.5 md:py-2 bg-white border border-emerald-200 text-sm font-mono-num font-bold text-right"
                  />
                </div>
                <div>
                  <label
                    className="block text-[11px] font-bold text-emerald-900 mb-1"
                    htmlFor="quote-deposit-method"
                  >
                    Método
                  </label>
                  <select
                    id="quote-deposit-method"
                    value={adelantoMetodo}
                    onChange={(e) => setAdelantoMetodo(e.target.value)}
                    className="w-full px-2.5 md:px-3 py-1.5 md:py-2 bg-white border border-emerald-200 text-sm font-medium"
                  >
                    {METODOS_PAGO.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label
                    className="block text-[11px] font-bold text-emerald-900 mb-1"
                    htmlFor="quote-deposit-reference"
                  >
                    Referencia (opcional)
                  </label>
                  <input
                    type="text"
                    id="quote-deposit-reference"
                    value={adelantoReferencia}
                    onChange={(e) => setAdelantoReferencia(e.target.value)}
                    placeholder="# comprobante"
                    className="w-full px-2.5 md:px-3 py-1.5 md:py-2 bg-white border border-emerald-200 text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {!isEditing && adelantoNum > 0 && (
          <>
            <div className="quote-total-row text-emerald-800">
              <span>Adelanto ({adelantoMetodo})</span>
              <strong>- {formatMoney(adelantoNum, simbolo, moneda)}</strong>
            </div>
            <div className="quote-total-row bg-[#f5f2fa] px-3.5 text-[#421365]">
              <span className="flex items-center gap-2">
                <Clock aria-hidden="true" className="h-4 w-4" /> Saldo pendiente
              </span>
              <strong>{formatMoney(saldo, simbolo, moneda)}</strong>
            </div>
          </>
        )}

        <div className="space-y-2 md:space-y-2.5 pt-1">
          {isEditing ? (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSave(null)}
                className="w-full flex items-center justify-center gap-2 py-2.5 md:py-3.5 px-4 md:px-5 profab-btn-primary hover:brightness-110 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Guardar cambios</span>
                  </>
                )}
              </button>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSave(true)}
                  className="w-full flex items-center justify-center gap-1.5 md:gap-2 py-2.5 md:py-3 px-2.5 md:px-4 bg-white hover:bg-violet-50 disabled:opacity-50 text-violet-900 border border-violet-300 text-xs md:text-sm font-bold transition cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    <span className="md:hidden">Reenviar PDF</span>
                    <span className="hidden md:inline">Guardar y reenviar PDF</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onPreview}
                  className="w-full flex items-center justify-center gap-1.5 md:gap-2 py-2.5 md:py-3 px-2.5 md:px-4 bg-white hover:bg-violet-50 text-violet-900 border border-violet-300 text-xs md:text-sm font-bold transition cursor-pointer"
                >
                  <Eye aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    <span className="md:hidden">Vista previa</span>
                    <span className="hidden md:inline">Vista previa del PDF</span>
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={saving || esLimiteAlcanzado}
                onClick={() => onSave(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 md:py-3.5 px-4 md:px-5 profab-btn-primary hover:brightness-110 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Guardar y enviar PDF por WhatsApp</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-2.5">
                <button
                  type="button"
                  disabled={saving || esLimiteAlcanzado}
                  onClick={() => onSave(false)}
                  className="w-full flex items-center justify-center gap-1.5 md:gap-2 py-2.5 md:py-3 px-2.5 md:px-4 bg-white hover:bg-violet-50 disabled:opacity-50 text-violet-900 border border-violet-300 text-xs md:text-sm font-bold transition cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    <span className="md:hidden">Descargar PDF</span>
                    <span className="hidden md:inline">Guardar y solo descargar PDF</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onPreview}
                  className="w-full flex items-center justify-center gap-1.5 md:gap-2 py-2.5 md:py-3 px-2.5 md:px-4 bg-white hover:bg-violet-50 text-violet-900 border border-violet-300 text-xs md:text-sm font-bold transition cursor-pointer"
                >
                  <Eye aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    <span className="md:hidden">Vista previa</span>
                    <span className="hidden md:inline">Vista previa del PDF</span>
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </aside>
  )
}
