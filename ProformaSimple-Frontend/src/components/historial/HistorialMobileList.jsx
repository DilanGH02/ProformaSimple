import { Link, useNavigate } from 'react-router-dom'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { formatDateShort, formatMoney } from '../../utils/formatters.js'
import StatusBadge from '../StatusBadge.jsx'

export default function HistorialMobileList({
  items,
  simbolo,
  moneda,
  busyId,
  onQuickApprove,
  onDelete,
}) {
  const navigate = useNavigate()

  return (
    <div className="grid gap-2.5 md:hidden">
      {items.map((cot) => {
        const esSaldoReal = cot.estado === 'APROBADA' || cot.estado === 'PAGADA'
        const pct =
          esSaldoReal && cot.total > 0
            ? Math.min(100, Math.round((cot.totalAbonado / cot.total) * 100))
            : 0

        return (
          <div
            key={cot.id}
            onClick={() => navigate(`/cotizaciones/${cot.id}`)}
            className="profab-card px-3.5 py-3.5 flex flex-col justify-between gap-2.5 cursor-pointer hover:border-violet-400 transition"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-xs font-extrabold text-violet-800 bg-violet-100/80 px-2 py-0.5">
                    {cot.consecutivoLabel}
                  </span>
                  <StatusBadge estado={cot.estado} />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 truncate mt-2">
                  {cot.clienteNombre}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatDateShort(cot.fechaEmision)}
                  {esSaldoReal &&
                    cot.cantidadAbonos > 0 &&
                    ` • ${cot.cantidadAbonos} ${cot.cantidadAbonos === 1 ? 'abono' : 'abonos'}`}
                </p>
              </div>

              <div
                className="flex items-center gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <Link
                  to={`/cotizaciones/${cot.id}/editar`}
                  aria-label={`Editar ${cot.consecutivoLabel}`}
                  className="p-2 border border-violet-200 bg-violet-50 text-violet-900"
                >
                  <Pencil className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  disabled={busyId === cot.id}
                  onClick={(e) => onDelete(e, cot)}
                  aria-label={`Eliminar ${cot.consecutivoLabel}`}
                  className="p-2 border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {esSaldoReal ? (
              <div className="space-y-2">
                <div className="h-2 bg-violet-100/80 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      cot.estado === 'PAGADA'
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-violet-600 to-purple-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-400 font-medium">Total</p>
                    <p className="tabular-nums font-bold text-slate-800">
                      {formatMoney(cot.total, simbolo, moneda)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400 font-medium">Abonado</p>
                    <p className="tabular-nums font-bold text-emerald-700">
                      {formatMoney(cot.totalAbonado, simbolo, moneda)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400 font-medium">Saldo</p>
                    <p
                      className={`tabular-nums font-extrabold ${
                        cot.saldoPendiente > 0 ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {formatMoney(cot.saldoPendiente, simbolo, moneda)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-violet-100">
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Monto cotizado</p>
                  <p className="tabular-nums text-base font-extrabold text-slate-900">
                    {formatMoney(cot.total, simbolo, moneda)}
                  </p>
                </div>
                {cot.estado === 'PENDIENTE' && (
                  <button
                    type="button"
                    disabled={busyId === cot.id}
                    onClick={(e) => onQuickApprove(e, cot)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Aprobar saldo
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
