import { Calculator, Clock, Download, Eye, Loader2, Save, Send } from 'lucide-react'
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
      <section className="profab-card p-4 sm:p-5 space-y-2.5 sm:space-y-3" aria-labelledby="quote-totals">
        <h2
          id="quote-totals"
          className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[var(--salcot-text)]"
        >
          <Calculator className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span>Resumen y totales</span>
        </h2>

        <div className="divide-y divide-[var(--salcot-border)] text-sm">
          <div className="quote-total-row text-[var(--salcot-text-2)]">
            <span>Subtotal</span>
            <strong className="text-[var(--salcot-text)]">{formatMoney(subtotal, simbolo, moneda)}</strong>
          </div>

          <div className="quote-total-row text-[var(--salcot-text-2)]">
            <div className="flex items-center gap-2.5">
              <span id="quote-tax-label">
                {impuestoNombre || 'IVA'} ({impuestoPct}%)
              </span>
              <button
                type="button"
                role="switch"
                aria-labelledby="quote-tax-label"
                aria-checked={aplicaImpuesto}
                onClick={() => setAplicaImpuesto((v) => !v)}
                className={`quote-switch ${
                  aplicaImpuesto
                    ? 'bg-[var(--salcot-accent)]'
                    : 'bg-[var(--salcot-surface-2)] border border-[var(--salcot-border-strong)]'
                }`}
              >
                <span
                  className={`quote-switch-thumb ${aplicaImpuesto ? 'translate-x-5' : 'translate-x-1'}`}
                />
              </button>
            </div>
            <strong className="text-[var(--salcot-text)]">{formatMoney(montoImpuesto, simbolo, moneda)}</strong>
          </div>

          {otrosNum > 0 && (
            <div className="quote-total-row text-[var(--salcot-text-2)]">
              <span>Otros cargos</span>
              <strong className="text-[var(--salcot-text)]">{formatMoney(otrosNum, simbolo, moneda)}</strong>
            </div>
          )}
        </div>

        {/* Caja destacada de Total (sobria, sin fondo lila pastel) */}
        <div className="rounded-xl px-4 py-3 bg-[var(--salcot-surface-2)] border border-[var(--salcot-border-strong)] flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--salcot-text-muted)]">
            Total
          </span>
          <span className="text-xl sm:text-2xl font-extrabold font-mono-num text-[var(--salcot-text)]">
            {formatMoney(total, simbolo, moneda)}
          </span>
        </div>

        {!isEditing && (
          <div className="pt-2.5 border-t border-[var(--salcot-border)] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--salcot-text)]">Registrar adelanto inicial</p>
                <p className="text-xs text-[var(--salcot-text-muted)]">
                  Actívalo solo si el cliente ya aprobó y dio adelanto hoy.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={tieneAdelanto}
                aria-label="Registrar adelanto inicial"
                onClick={() => setTieneAdelanto((v) => !v)}
                className={`quote-switch shrink-0 ${
                  tieneAdelanto
                    ? 'bg-[var(--salcot-accent)]'
                    : 'bg-[var(--salcot-surface-2)] border border-[var(--salcot-border-strong)]'
                }`}
              >
                <span
                  className={`quote-switch-thumb ${tieneAdelanto ? 'translate-x-5' : 'translate-x-1'}`}
                />
              </button>
            </div>

            {tieneAdelanto && (
              <div className="grid grid-cols-2 md:grid-cols-1 gap-2.5 rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] p-3.5">
                <div className="relative">
                  <label
                    className="block text-[11px] font-bold text-[var(--salcot-text-muted)] mb-1"
                    htmlFor="quote-deposit-amount"
                  >
                    Monto adelanto
                  </label>
                  <span className="absolute left-3 bottom-2.5 text-xs font-bold text-[var(--salcot-text-muted)]">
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
                    className="salcot-input pl-8 pr-3 font-mono-num font-bold text-right"
                  />
                </div>
                <div>
                  <label
                    className="block text-[11px] font-bold text-[var(--salcot-text-muted)] mb-1"
                    htmlFor="quote-deposit-method"
                  >
                    Método
                  </label>
                  <select
                    id="quote-deposit-method"
                    value={adelantoMetodo}
                    onChange={(e) => setAdelantoMetodo(e.target.value)}
                    className="salcot-input"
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
                    className="block text-[11px] font-bold text-[var(--salcot-text-muted)] mb-1"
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
                    className="salcot-input"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {!isEditing && adelantoNum > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="quote-total-row text-sm text-emerald-600 dark:text-emerald-400">
              <span>Adelanto ({adelantoMetodo})</span>
              <strong>- {formatMoney(adelantoNum, simbolo, moneda)}</strong>
            </div>
            <div className="rounded-xl px-3.5 py-2.5 bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] flex items-center justify-between text-sm font-bold text-[var(--salcot-text)]">
              <span className="flex items-center gap-2">
                <Clock aria-hidden="true" className="h-4 w-4 text-amber-500" /> Saldo pendiente
              </span>
              <strong className="font-mono-num">{formatMoney(saldo, simbolo, moneda)}</strong>
            </div>
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          {isEditing ? (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSave(null)}
                className="w-full flex items-center justify-center gap-2 py-3 md:py-3.5 px-4 profab-btn-primary disabled:opacity-50 text-white text-sm font-extrabold cursor-pointer"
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
              <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSave(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 salcot-btn-secondary disabled:opacity-50 text-xs md:text-sm font-bold cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0 text-[var(--salcot-text-2)]" />
                  <span className="truncate">
                    <span className="md:hidden">Reenviar PDF</span>
                    <span className="hidden md:inline">Guardar y reenviar PDF</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onPreview}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 salcot-btn-secondary text-xs md:text-sm font-bold cursor-pointer"
                >
                  <Eye aria-hidden="true" className="w-4 h-4 shrink-0 text-[var(--salcot-text-2)]" />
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
                className="w-full flex items-center justify-center gap-2 py-3 md:py-3.5 px-4 profab-btn-primary disabled:opacity-50 text-white text-sm font-extrabold cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Guardar y enviar por WhatsApp</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                {/* En móvil: Vista previa a la izquierda y Guardar (sin descargar PDF) a la derecha. En PC: Guardar y descargar PDF arriba y Vista previa abajo */}
                <button
                  type="button"
                  onClick={onPreview}
                  className="order-1 md:order-2 w-full flex items-center justify-center gap-1.5 py-2.5 px-3 salcot-btn-secondary text-xs md:text-sm font-bold cursor-pointer"
                >
                  <Eye aria-hidden="true" className="w-4 h-4 shrink-0 text-[var(--salcot-text-2)]" />
                  <span className="truncate">
                    <span className="md:hidden">Vista previa</span>
                    <span className="hidden md:inline">Vista previa del PDF</span>
                  </span>
                </button>

                {/* Móvil: Guardar (solo guarda, muestra éxito y lleva a Saldos) */}
                <button
                  type="button"
                  disabled={saving || esLimiteAlcanzado}
                  onClick={() => onSave(false, { mobileSaveOnly: true })}
                  className="md:hidden order-2 w-full flex items-center justify-center gap-1.5 py-2.5 px-3 salcot-btn-secondary disabled:opacity-50 text-xs font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4 shrink-0 text-[var(--salcot-text-2)]" />
                  <span className="truncate">Guardar</span>
                </button>

                {/* PC: Guardar y descargar PDF (comportamiento original de escritorio) */}
                <button
                  type="button"
                  disabled={saving || esLimiteAlcanzado}
                  onClick={() => onSave(false)}
                  className="hidden md:flex order-1 w-full items-center justify-center gap-1.5 py-2.5 px-3 salcot-btn-secondary disabled:opacity-50 text-sm font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0 text-[var(--salcot-text-2)]" />
                  <span className="truncate">Guardar y descargar PDF</span>
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </aside>
  )
}
