import { CheckCircle2, Clock, Plus, Receipt, Trash2, Wallet, XCircle } from 'lucide-react'
import { formatDateShort, formatMoney, isCotizacionVencida } from '../../utils/formatters.js'

export default function DetalleAbonosPanel({
  cotizacion,
  esSaldoActivo,
  puedeAbonar,
  canChangeEstado = true,
  canVoidAbono = true,
  simbolo,
  moneda,
  busy,
  onEstadoChange,
  onOpenAbonoModal,
  onDownloadAbono,
  onAnularAbono,
}) {
  const vencida =
    (cotizacion.estado === 'PENDIENTE' || cotizacion.estado === 'RECHAZADA') &&
    isCotizacionVencida(cotizacion.fechaEmision, cotizacion.validezDias)

  return (
    <section className="lg:col-span-7 profab-card min-w-0 p-4 sm:p-5 space-y-4">
      {!esSaldoActivo ? (
        <div className="space-y-4">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[var(--salcot-text)]">
              <Clock className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
              <span>
                {cotizacion.estado === 'RECHAZADA'
                  ? 'Cotización rechazada'
                  : vencida
                    ? 'Cotización vencida'
                    : 'Aprobación del cliente'}
              </span>
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)] mt-1 leading-relaxed">
              {vencida
                ? `Esta cotización superó sus ${cotizacion.validezDias} días de validez y ya no puede aprobarse. Edita la fecha o validez si deseas reactivarla.`
                : cotizacion.estado === 'RECHAZADA'
                  ? 'Esta cotización fue marcada como rechazada y no genera saldo por cobrar. Puedes volver a aprobarla si el cliente retoma el trabajo.'
                  : 'Mientras esté pendiente no crea saldo por cobrar. Cuando el cliente acepte, apruébala aquí para empezar a registrar abonos.'}
            </p>
          </div>

          {canChangeEstado && (
            <div className="flex flex-wrap gap-2">
              {!vencida && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('APROBADA')}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl profab-btn-primary text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Aprobar y activar saldo
                </button>
              )}

              {cotizacion.estado !== 'RECHAZADA' ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('RECHAZADA')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl salcot-btn-secondary text-xs font-bold text-[var(--salcot-text-2)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer disabled:opacity-50 transition"
                >
                  <XCircle className="w-4 h-4" />
                  Marcar rechazada
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('PENDIENTE')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl salcot-btn-secondary text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Clock className="w-4 h-4" />
                  Volver a pendiente
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[var(--salcot-text)]">
                <Wallet className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
                <span>Historial de abonos</span>
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Cada abono genera su propio comprobante en PDF.
              </p>
            </div>

            {puedeAbonar && (
              <button
                type="button"
                onClick={onOpenAbonoModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Registrar abono
              </button>
            )}
          </div>

          {cotizacion.estado === 'PAGADA' && (
            <div className="rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] px-4 py-3 flex items-center gap-2.5 text-[var(--salcot-text)] text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[var(--salcot-accent-text)] shrink-0" />
              Este trabajo está 100% cancelado. El PDF se emite como Recibo de Dinero.
            </div>
          )}

          {cotizacion.abonos.length === 0 ? (
            <div className="rounded-xl bg-[var(--salcot-surface-2)] border border-dashed border-[var(--salcot-border-strong)] p-6 text-center space-y-1.5">
              <p className="text-sm font-bold text-[var(--salcot-text)]">
                Aún no hay abonos registrados
              </p>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Cuando el cliente te haga un adelanto o pago parcial, regístralo aquí para
                actualizar el saldo.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--salcot-border)] rounded-xl border border-[var(--salcot-border)] overflow-hidden">
              {cotizacion.abonos.map((abono, index) => (
                <div
                  key={abono.id}
                  className="bg-[var(--salcot-surface)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[var(--salcot-text-muted)]">
                        #{index + 1}
                      </span>
                      <span className="font-mono-num text-lg font-extrabold text-[var(--salcot-text)]">
                        {formatMoney(abono.monto, simbolo, moneda)}
                      </span>
                      <span className="text-[11px] font-semibold rounded-md bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-[var(--salcot-text-2)] px-2 py-0.5">
                        {abono.metodoPago}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--salcot-text-muted)]">
                      {formatDateShort(abono.fechaPago)}
                      {abono.referencia && ` • Ref: ${abono.referencia}`}
                    </p>
                    {abono.nota && (
                      <p className="text-xs text-[var(--salcot-text-2)] italic wrap-break-word">
                        {abono.nota}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDownloadAbono(abono)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg salcot-btn-secondary text-xs font-bold cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5 text-[var(--salcot-text-2)]" />
                      Recibo
                    </button>
                    {canVoidAbono && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onAnularAbono(abono.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-[var(--salcot-surface-2)] transition cursor-pointer"
                        title="Anular abono"
                        aria-label="Anular abono"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {canChangeEstado && cotizacion.estado === 'APROBADA' && cotizacion.abonos.length === 0 && (
            <div className="pt-3.5 border-t border-[var(--salcot-border)] flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-xs font-bold text-[var(--salcot-text-muted)]">
                Cambiar estado:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('PENDIENTE')}
                  className="px-3 py-1.5 rounded-lg salcot-btn-secondary text-xs font-bold cursor-pointer"
                >
                  Devolver a pendiente
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('RECHAZADA')}
                  className="px-3 py-1.5 rounded-lg salcot-btn-secondary text-xs font-bold text-[var(--salcot-text-2)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition"
                >
                  Marcar rechazada
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
