import { CheckCircle2, Clock, Wallet } from 'lucide-react'
import { formatMoney } from '../../utils/formatters.js'

export default function HistorialKpis({ resumen, simbolo, moneda, onNavigateFilter }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <button
        type="button"
        onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'con_saldo' })}
        className="history-metric history-metric--amber flex items-center gap-4 text-left cursor-pointer hover:brightness-98 transition"
      >
        <div className="history-metric-icon">
          <Wallet className="w-8 h-8" />
        </div>
        <div className="min-w-0 relative z-10">
          <p className="text-sm font-medium text-[#252039]">Saldo real por cobrar</p>
          <p className="history-metric-value">
            {formatMoney(resumen?.totalPorCobrar ?? 0, simbolo, moneda)}
          </p>
          <p className="text-[11px] font-medium text-amber-700 mt-0.5">
            {resumen?.cantidadConSaldo ?? 0}{' '}
            {resumen?.cantidadConSaldo === 1
              ? 'trabajo aprobado con saldo'
              : 'trabajos aprobados con saldo'}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onNavigateFilter({ filtro: 'pendientes' })}
        className="history-metric history-metric--violet flex items-center gap-4 text-left cursor-pointer hover:brightness-98 transition"
      >
        <div className="history-metric-icon">
          <Clock className="w-8 h-8" />
        </div>
        <div className="min-w-0 relative z-10">
          <p className="text-sm font-medium text-[#252039]">Cotizado sin aprobar</p>
          <p className="history-metric-value">
            {formatMoney(resumen?.cotizadoPendiente ?? 0, simbolo, moneda)}
          </p>
          <p className="text-[11px] font-medium text-violet-700 mt-0.5">
            {resumen?.cantidadPendientes ?? 0} pendientes (no son saldo aún)
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'pagados' })}
        className="history-metric history-metric--green flex items-center gap-4 text-left cursor-pointer hover:brightness-98 transition"
      >
        <div className="history-metric-icon">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="min-w-0 relative z-10">
          <p className="text-sm font-medium text-[#252039]">Trabajos pagados</p>
          <p className="history-metric-value">
            {formatMoney(resumen?.totalPagado ?? 0, simbolo, moneda)}
          </p>
          <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
            {resumen?.cantidadPagadas ?? 0} cancelados al 100%
          </p>
        </div>
      </button>
    </div>
  )
}
