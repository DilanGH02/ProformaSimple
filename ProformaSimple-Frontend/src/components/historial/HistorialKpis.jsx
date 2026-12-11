import { ChevronRight } from 'lucide-react'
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
      {/* Vista móvil (< md): tarjeta limpia y sobria sin degradados ni ruido */}
      <div className="md:hidden profab-card overflow-hidden">
        <button
          type="button"
          onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'con_saldo' })}
          className="w-full px-4 py-3.5 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition border-b border-[var(--salcot-border)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
              Saldo por cobrar
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--salcot-text-muted)]">
              {cantSaldo} {cantSaldo === 1 ? 'activo' : 'activos'}
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-[28px] font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1">
            {porCobrar}
          </p>
        </button>

        <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)]">
          <button
            type="button"
            onClick={() => onNavigateFilter({ filtro: 'pendientes' })}
            className="px-4 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
          >
            <p className="text-xs font-medium text-[var(--salcot-text-muted)] truncate">
              Sin aprobar
            </p>
            <p className="text-base font-bold font-mono-num text-[var(--salcot-text)] mt-0.5 truncate">
              {pendiente}
            </p>
            <p className="text-[11px] text-[var(--salcot-text-muted)] mt-0.5 truncate">
              {cantPend} {cantPend === 1 ? 'pendiente' : 'pendientes'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'pagados' })}
            className="px-4 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
          >
            <p className="text-xs font-medium text-[var(--salcot-text-muted)] truncate">
              Pagados
            </p>
            <p className="text-base font-bold font-mono-num text-[var(--salcot-text)] mt-0.5 truncate">
              {pagado}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 truncate">
              {cantPag} {cantPag === 1 ? 'cancelado' : 'cancelados'}
            </p>
          </button>
        </div>
      </div>

      {/* Vista escritorio (>= md): 3 cards limpios estilo YouTube Studio / Stripe */}
      <div className="hidden md:grid md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'con_saldo' })}
          className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
        >
          <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
            Saldo por cobrar
          </p>
          <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5 truncate">
            {porCobrar}
          </p>
          <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
            {cantSaldo} {cantSaldo === 1 ? 'trabajo con saldo' : 'trabajos con saldo'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateFilter({ filtro: 'pendientes' })}
          className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
        >
          <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
            Cotizado sin aprobar
          </p>
          <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5 truncate">
            {pendiente}
          </p>
          <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
            {cantPend} {cantPend === 1 ? 'pendiente' : 'pendientes'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateFilter({ vista: 'saldos', filtro: 'pagados' })}
          className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
        >
          <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
            Trabajos pagados
          </p>
          <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5 truncate">
            {pagado}
          </p>
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-1">
            {cantPag} cancelados al 100%
          </p>
        </button>
      </div>
    </>
  )
}
