import { Link, useNavigate } from 'react-router-dom'
import { Check, FileText, Pencil, Trash2, Wallet } from 'lucide-react'
import { formatDateShort, formatMoney } from '../../utils/formatters.js'
import StatusBadge from '../StatusBadge.jsx'

export default function HistorialTable({
  items,
  vista,
  simbolo,
  moneda,
  busyId,
  onQuickApprove,
  onDelete,
}) {
  const navigate = useNavigate()

  return (
    <section className="history-table-panel hidden md:block" aria-labelledby="history-table-title">
      <h2 id="history-table-title" className="flex items-center gap-2.5 px-5 py-4 text-base font-extrabold text-[var(--salcot-text)]">
        {vista === 'saldos' ? (
          <Wallet aria-hidden="true" className="h-5 w-5 text-[var(--salcot-accent-text)]" />
        ) : (
          <FileText aria-hidden="true" className="h-5 w-5 text-[var(--salcot-accent-text)]" />
        )}
        {vista === 'saldos' ? 'Saldos reales por cobrar' : 'Historial de cotizaciones'}
      </h2>

      <div className="overflow-x-auto px-4 pb-4">
        <table className="history-table">
          <thead>
            <tr>
              <th scope="col">N.º</th>
              <th scope="col">Fecha</th>
              <th scope="col">Cliente</th>
              <th scope="col" className="text-right">Total</th>
              {vista === 'saldos' ? (
                <>
                  <th scope="col" className="text-right">Abonado</th>
                  <th scope="col" className="text-right">Saldo</th>
                </>
              ) : (
                <th scope="col" className="text-right">Saldo real</th>
              )}
              <th scope="col">Estado</th>
              <th scope="col" className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((cot) => {
              const detailPath = `/cotizaciones/${cot.id}`
              const editPath = `/cotizaciones/${cot.id}/editar`
              const esSaldoReal = cot.estado === 'APROBADA' || cot.estado === 'PAGADA'

              return (
                <tr key={cot.id} onClick={() => navigate(detailPath)}>
                  <th scope="row">
                    <Link
                      to={detailPath}
                      onClick={(event) => event.stopPropagation()}
                      className="font-bold hover:underline focus-visible:underline"
                    >
                      {cot.consecutivoLabel}
                    </Link>
                  </th>
                  <td>{formatDateShort(cot.fechaEmision)}</td>
                  <td className="w-full">{cot.clienteNombre}</td>
                  <td className="text-right tabular-nums">
                    {formatMoney(cot.total, simbolo, moneda)}
                  </td>
                  {vista === 'saldos' ? (
                    <>
                      <td className="text-right tabular-nums text-emerald-700 font-semibold">
                        {formatMoney(cot.totalAbonado, simbolo, moneda)}
                      </td>
                      <td className="text-right tabular-nums font-bold">
                        {formatMoney(cot.saldoPendiente, simbolo, moneda)}
                      </td>
                    </>
                  ) : (
                    <td className="text-right tabular-nums">
                      {esSaldoReal ? (
                        <span className="font-bold">
                          {formatMoney(cot.saldoPendiente, simbolo, moneda)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  )}
                  <td>
                    <StatusBadge estado={cot.estado} />
                  </td>
                  <td className="text-right">
                    <div
                      className="inline-flex items-center justify-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {cot.estado === 'PENDIENTE' && (
                        <button
                          type="button"
                          disabled={busyId === cot.id}
                          onClick={(e) => onQuickApprove(e, cot)}
                          title="Aprobar y pasar a Saldos"
                          aria-label={`Aprobar cotización ${cot.consecutivoLabel}`}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15 transition cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      <Link
                        to={editPath}
                        title="Editar cotización"
                        aria-label={`Editar cotización ${cot.consecutivoLabel}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-accent-text)] hover:bg-[var(--salcot-accent-soft)] transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === cot.id}
                        onClick={(e) => onDelete(e, cot)}
                        title="Eliminar cotización"
                        aria-label={`Eliminar cotización ${cot.consecutivoLabel}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/15 transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
