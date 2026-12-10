import { createElement } from 'react'
import { Clock, Coins, FileText, Wallet } from 'lucide-react'
import { formatMoney } from '../../utils/formatters.js'

export default function DetalleMetricas({ cotizacion, esSaldoActivo, pct, simbolo, moneda }) {
  if (!esSaldoActivo) {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <div className="history-metric history-metric--violet flex items-center gap-4">
          <div className="history-metric-icon">
            <FileText aria-hidden="true" className="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#252039]">Monto cotizado</p>
            <p className="history-metric-value">
              {formatMoney(cotizacion.total, simbolo, moneda)}
            </p>
            <p className="text-xs font-medium text-violet-700">
              No suma a saldos por cobrar hasta que el cliente apruebe
            </p>
          </div>
        </div>

        <div className="history-metric history-metric--amber flex items-center gap-4">
          <div className="history-metric-icon">
            <Clock aria-hidden="true" className="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#252039]">Estado comercial</p>
            <p className="text-xl font-extrabold text-[#131025] mt-1">
              {cotizacion.estado === 'RECHAZADA'
                ? 'Cotización rechazada'
                : 'Pendiente de aprobación'}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Saldo por cobrar: <strong>No aplica</strong>
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="grid gap-3 md:grid-cols-3">
        {[
          { label: 'Total', value: cotizacion.total, icon: FileText, accent: 'violet' },
          {
            label: 'Abonado',
            value: cotizacion.totalAbonado,
            icon: Coins,
            accent: 'green',
            note: pct + '% del total',
          },
          {
            label: 'Saldo pendiente',
            value: cotizacion.saldoPendiente,
            icon: Wallet,
            accent: 'amber',
          },
        ].map(({ label, value, icon, accent, note }) => (
          <div
            key={label}
            className={`history-metric history-metric--${accent} flex items-center gap-4`}
          >
            <div className="history-metric-icon">
              {createElement(icon, { 'aria-hidden': true, className: 'h-8 w-8' })}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#252039]">{label}</p>
              <p className="history-metric-value">{formatMoney(value, simbolo, moneda)}</p>
              {note && <p className="text-xs font-medium text-emerald-800">{note}</p>}
            </div>
          </div>
        ))}
      </div>

      <div
        role="progressbar"
        aria-label="Porcentaje abonado"
        aria-valuenow={pct}
        className="h-1.5 bg-violet-100 overflow-hidden"
      >
        <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </>
  )
}