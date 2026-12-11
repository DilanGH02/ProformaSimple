import { CheckCircle2, Clock, Wallet } from 'lucide-react'
import { formatMoney } from '../../utils/formatters.js'

export default function HistorialKpis({ resumen, simbolo, moneda, onNavigateFilter }) {
  const porCobrar = formatMoney(resumen?.totalPorCobrar ?? 0, simbolo, moneda)
  const cantSaldo = resumen?.cantidadConSaldo ?? 0
  const pendiente = formatMoney(resumen?.cotizadoPendiente ?? 0, simbolo, moneda)
  const cantPend = resumen?.cantidadPendientes ?? 0
  const pagado = formatMoney(resumen?.totalPagado ?? 0, simbolo, moneda)
  const cantPag = resumen?.cantidadPagadas ?? 0

  return (
    <>
      {/* Vista móvil (< md): 1 sola tarjeta compacta con los 3 indicadores */}
      <div className="md:hidden profab-card overflow-hidden">
        <button
          type="button"
          onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'con_saldo' })}
          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-amber-50 border-b border-violet-100 text-left cursor-pointer active:brightness-95 transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-amber-100/80 text-amber-800 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#252039] leading-tight">
                Saldo real por cobrar
              </p>
              <p className="text-[10px] font-semibold text-amber-700 leading-tight mt-0.5">
                {cantSaldo} {cantSaldo === 1 ? 'trabajo con saldo' : 'trabajos con saldo'}
              </p>
            </div>
          </div>
          <p className="text-lg font-extrabold font-mono-num text-[#131025] shrink-0">
            {porCobrar}
          </p>
        </button>

        <div className="grid grid-cols-2 divide-x divide-violet-100 bg-white">
          <button
            type="button"
            onClick={() => onNavigateFilter({ filtro: 'pendientes' })}
            className="px-3 py-2.5 text-left cursor-pointer hover:bg-violet-50/50 transition min-w-0"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
              <Clock className="w-3.5 h-3.5 text-violet-700 shrink-0" />
              <span className="truncate">Sin aprobar</span>
            </div>
            <p className="text-sm font-extrabold font-mono-num text-[#131025] mt-0.5 truncate">
              {pendiente}
            </p>
            <p className="text-[10px] font-semibold text-violet-700 truncate">
              {cantPend} pendientes
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'pagados' })}
            className="px-3 py-2.5 text-left cursor-pointer hover:bg-emerald-50/40 transition min-w-0"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">Pagados</span>
            </div>
            <p className="text-sm font-extrabold font-mono-num text-[#131025] mt-0.5 truncate">
              {pagado}
            </p>
            <p className="text-[10px] font-semibold text-emerald-700 truncate">
              {cantPag} cancelados
            </p>
          </button>
        </div>
      </div>

      {/* Vista escritorio (>= md): 3 cards originales intactos */}
      <div className="hidden md:grid md:grid-cols-3 gap-3">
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
            <p className="history-metric-value">{porCobrar}</p>
            <p className="text-[11px] font-medium text-amber-700 mt-0.5">
              {cantSaldo}{' '}
              {cantSaldo === 1 ? 'trabajo aprobado con saldo' : 'trabajos aprobados con saldo'}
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
            <p className="history-metric-value">{pendiente}</p>
            <p className="text-[11px] font-medium text-violet-700 mt-0.5">
              {cantPend} pendientes (no son saldo aún)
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
            <p className="history-metric-value">{pagado}</p>
            <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
              {cantPag} cancelados al 100%
            </p>
          </div>
        </button>
      </div>
    </>
  )
}
