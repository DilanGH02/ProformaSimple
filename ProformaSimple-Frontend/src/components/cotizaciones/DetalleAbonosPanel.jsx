import { CheckCircle2, Clock, Plus, Receipt, Trash2, XCircle } from 'lucide-react'
import { formatDateShort, formatMoney } from '../../utils/formatters.js'

export default function DetalleAbonosPanel({
  cotizacion,
  esSaldoActivo,
  puedeAbonar,
  simbolo,
  moneda,
  busy,
  onEstadoChange,
  onOpenAbonoModal,
  onDownloadAbono,
  onAnularAbono,
}) {
  return (
    <section className="lg:col-span-7 profab-card min-w-0 p-4 sm:p-5 space-y-4">
      {!esSaldoActivo ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#131025]">
              {cotizacion.estado === 'RECHAZADA'
                ? 'Cotización rechazada'
                : 'Aprobación del cliente'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {cotizacion.estado === 'RECHAZADA'
                ? 'Esta cotización fue marcada como rechazada y no genera saldo por cobrar. Puedes volver a aprobarla si el cliente retoma el trabajo.'
                : 'Mientras esta cotización esté pendiente, solo se guarda en el historial y no crea un saldo por cobrar. Cuando el cliente acepte el servicio, apruébala aquí para activar los abonos.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onEstadoChange('APROBADA')}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 profab-btn-primary text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              Aprobar cotización (activar saldo)
            </button>

            {cotizacion.estado !== 'RECHAZADA' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onEstadoChange('RECHAZADA')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Marcar como rechazada
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => onEstadoChange('PENDIENTE')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-violet-50 border border-violet-300 text-violet-900 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Clock className="w-4 h-4" />
                Volver a pendiente
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#131025]">Historial de abonos</h2>
              <p className="text-xs text-slate-500">
                Cada abono genera su propio comprobante en PDF.
              </p>
            </div>

            {puedeAbonar && (
              <button
                type="button"
                onClick={onOpenAbonoModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 profab-btn-primary text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Registrar abono
              </button>
            )}
          </div>

          {cotizacion.estado === 'PAGADA' && (
            <div className="bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-emerald-900 text-xs font-bold">
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
              Este trabajo está 100% cancelado. El PDF se emite como Recibo de Dinero.
            </div>
          )}

          {cotizacion.abonos.length === 0 ? (
            <div className="bg-violet-50/40 border border-dashed border-violet-200 p-6 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-700">Aún no hay abonos registrados</p>
              <p className="text-xs text-slate-500">
                Cuando el cliente te haga un adelanto o pago parcial, regístralo aquí para
                actualizar el saldo.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cotizacion.abonos.map((abono, index) => (
                <div
                  key={abono.id}
                  className="border border-violet-100 bg-violet-50/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-violet-500">#{index + 1}</span>
                      <span className="font-mono-num text-xl font-bold text-[#131025]">
                        {formatMoney(abono.monto, simbolo, moneda)}
                      </span>
                      <span className="text-[11px] font-bold bg-white border border-violet-200/80 text-violet-900 px-2 py-0.5">
                        {abono.metodoPago}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatDateShort(abono.fechaPago)}
                      {abono.referencia && ` • Ref: ${abono.referencia}`}
                    </p>
                    {abono.nota && (
                      <p className="text-xs text-slate-600 italic wrap-break-word">{abono.nota}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDownloadAbono(abono)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-violet-50 border border-violet-200/80 text-xs font-bold text-violet-900 transition cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Recibo
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onAnularAbono(abono.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Anular abono"
                      aria-label="Anular abono"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cotizacion.estado === 'APROBADA' && cotizacion.abonos.length === 0 && (
            <div className="pt-4 border-t border-violet-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-500">Cambiar estado:</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('PENDIENTE')}
                  className="px-3 py-1.5 text-xs font-bold border bg-white text-slate-600 border-violet-200 hover:bg-violet-50 cursor-pointer"
                >
                  Devolver a pendiente
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEstadoChange('RECHAZADA')}
                  className="px-3 py-1.5 text-xs font-bold border bg-white text-rose-700 border-rose-200 hover:bg-rose-50 cursor-pointer"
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