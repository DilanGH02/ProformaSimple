import { Link, useNavigate } from 'react-router-dom'
import { Check, Pencil, Trash2, User } from 'lucide-react'
import { formatDateShort, formatMoney, isCotizacionVencida } from '../../utils/formatters.js'
import StatusBadge from '../StatusBadge.jsx'

export default function HistorialMobileList({
  items,
  simbolo,
  moneda,
  busyId,
  showCreator = false,
  canEdit = true,
  onQuickApprove,
  onDelete,
}) {
  const navigate = useNavigate()

  return (
    <div className="grid gap-2.5 md:hidden">
      {items.map((cot) => {
        const esSaldoReal = cot.estado === 'APROBADA' || cot.estado === 'PAGADA'
        const vencida =
          cot.estado === 'PENDIENTE' && isCotizacionVencida(cot.fechaEmision, cot.validezDias)
        const pct =
          esSaldoReal && cot.total > 0
            ? Math.min(100, Math.round((cot.totalAbonado / cot.total) * 100))
            : 0

        return (
          <div
            key={cot.id}
            onClick={() => navigate(`/cotizaciones/${cot.id}`)}
            className="profab-card p-3.5 flex flex-col justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="tabular-nums text-[11px] font-extrabold text-[var(--salcot-text)] bg-[var(--salcot-surface-2)] px-2 py-0.5 rounded-full">
                    {cot.consecutivoLabel}
                  </span>
                  <StatusBadge estado={cot.estado} />
                  {showCreator && cot.creadoPorNombre && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--salcot-surface-2)] text-[10px] font-bold text-[var(--salcot-text-muted)]">
                      <User className="w-2.5 h-2.5" />
                      {cot.creadoPorNombre}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-[var(--salcot-text)] truncate mt-1.5">
                  {cot.clienteNombre}
                </h3>
                <p className="text-[11px] text-[var(--salcot-text-muted)] mt-0.5">
                  {formatDateShort(cot.fechaEmision)}
                  {esSaldoReal &&
                    cot.cantidadAbonos > 0 &&
                    ` • ${cot.cantidadAbonos} ${cot.cantidadAbonos === 1 ? 'abono' : 'abonos'}`}
                </p>
              </div>

              {canEdit && (
                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    to={`/cotizaciones/${cot.id}/editar`}
                    aria-label={`Editar ${cot.consecutivoLabel}`}
                    className="p-1.5 rounded-lg flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] transition"
                  >
                    <Pencil className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === cot.id}
                    onClick={(e) => onDelete(e, cot)}
                    aria-label={`Eliminar ${cot.consecutivoLabel}`}
                    className="p-1.5 rounded-lg flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {esSaldoReal ? (
              <div className="space-y-2.5 pt-2.5 border-t border-[var(--salcot-border)]">
                <div className="flex items-center gap-2">
                  <div className="grid grid-cols-10 gap-1 flex-1">
                    {Array.from({ length: 10 }).map((_, i) => {
                      const filled =
                        cot.estado === 'PAGADA' ? 10 : Math.round((pct / 100) * 10)
                      const active = i < filled
                      return (
                        <span
                          key={i}
                          className={`h-1 rounded-xs ${
                            active
                              ? cot.estado === 'PAGADA'
                                ? 'bg-emerald-500'
                                : 'bg-[var(--salcot-text)]'
                              : 'bg-[var(--salcot-border-strong)]/60'
                          }`}
                        />
                      )
                    })}
                  </div>
                  <span className="text-[10px] font-bold font-mono-num text-[var(--salcot-text-muted)] shrink-0">
                    {pct}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-[10px] text-[var(--salcot-text-muted)] font-semibold">Saldo</p>
                    <p
                      className={`tabular-nums font-extrabold ${
                        cot.saldoPendiente > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-[var(--salcot-text)]'
                      }`}
                    >
                      {formatMoney(cot.saldoPendiente, simbolo, moneda)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-[var(--salcot-text-muted)] font-semibold">
                      Abonado
                    </p>
                    <p className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      {formatMoney(cot.totalAbonado, simbolo, moneda)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[var(--salcot-text-muted)] font-semibold">Total</p>
                    <p className="tabular-nums font-bold text-[var(--salcot-text)]">
                      {formatMoney(cot.total, simbolo, moneda)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--salcot-border)]">
                <div>
                  <p className="text-[10px] text-[var(--salcot-text-muted)] font-semibold">
                    Monto cotizado
                  </p>
                  <p className="tabular-nums text-base font-extrabold text-[var(--salcot-text)]">
                    {formatMoney(cot.total, simbolo, moneda)}
                  </p>
                </div>
                {canEdit && cot.estado === 'PENDIENTE' && !vencida && (
                  <button
                    type="button"
                    disabled={busyId === cot.id}
                    onClick={(e) => onQuickApprove(e, cot)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--salcot-border-strong)] bg-transparent text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] text-xs font-bold cursor-pointer transition disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Aprobar saldo
                  </button>
                )}
                {vencida && (
                  <span className="text-[11px] font-bold text-rose-500">
                    Validez expirada
                  </span>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
