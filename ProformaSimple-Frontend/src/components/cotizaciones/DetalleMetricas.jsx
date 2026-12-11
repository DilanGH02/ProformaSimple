import { createElement } from 'react'
import { Clock, Coins, FileText, Wallet } from 'lucide-react'
import { formatMoney } from '../../utils/formatters.js'

export default function DetalleMetricas({ cotizacion, esSaldoActivo, pct, simbolo, moneda }) {
  if (!esSaldoActivo) {
    return (
      <>
        {/* Móvil (< md): 1 sola tarjeta compacta */}
        <div className="md:hidden profab-card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-violet-50/70 border-b border-violet-100">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                <FileText aria-hidden="true" className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#252039]">Monto cotizado</p>
                <p className="text-[10px] text-violet-700 truncate">Sin aprobar aún</p>
              </div>
            </div>
            <p className="text-lg font-extrabold font-mono-num text-[#131025] shrink-0">
              {formatMoney(cotizacion.total, simbolo, moneda)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-white text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <Clock aria-hidden="true" className="w-3.5 h-3.5 text-amber-600" />
              {cotizacion.estado === 'RECHAZADA'
                ? 'Cotización rechazada'
                : 'Pendiente de aprobación'}
            </span>
            <span className="text-[11px] text-slate-500">Saldo: No aplica</span>
          </div>
        </div>

        {/* Escritorio (>= md): 2 cards originales intactos */}
        <div className="hidden md:grid gap-3 md:grid-cols-2">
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
      </>
    )
  }

  const pagadoTotal = Number(cotizacion.saldoPendiente ?? 0) <= 0

  return (
    <>
      {/* Móvil (< md): 1 sola tarjeta compacta con Saldo, Total, Abonado y barra */}
      <div className="md:hidden profab-card overflow-hidden">
        <div
          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 border-b border-violet-100 ${
            pagadoTotal ? 'bg-emerald-50' : 'bg-amber-50'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 flex items-center justify-center shrink-0 ${
                pagadoTotal
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100/80 text-amber-800'
              }`}
            >
              <Wallet aria-hidden="true" className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#252039] leading-tight">
                Saldo pendiente
              </p>
              <p
                className={`text-[10px] font-semibold leading-tight mt-0.5 ${
                  pagadoTotal ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {pagadoTotal ? 'Cancelado al 100%' : `${pct}% abonado`}
              </p>
            </div>
          </div>
          <p className="text-lg font-extrabold font-mono-num text-[#131025] shrink-0">
            {formatMoney(cotizacion.saldoPendiente, simbolo, moneda)}
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-violet-100 bg-white">
          <div className="px-3 py-2 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
              <FileText aria-hidden="true" className="w-3.5 h-3.5 text-violet-700 shrink-0" />
              <span>Total</span>
            </div>
            <p className="text-sm font-extrabold font-mono-num text-[#131025] mt-0.5 truncate">
              {formatMoney(cotizacion.total, simbolo, moneda)}
            </p>
          </div>

          <div className="px-3 py-2 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
              <Coins aria-hidden="true" className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Abonado</span>
            </div>
            <p className="text-sm font-extrabold font-mono-num text-emerald-800 mt-0.5 truncate">
              {formatMoney(cotizacion.totalAbonado, simbolo, moneda)}
            </p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Porcentaje abonado"
          aria-valuenow={pct}
          className="h-1.5 bg-violet-100 overflow-hidden"
        >
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Escritorio (>= md): 3 cards originales + barra intactos */}
      <div className="hidden md:grid gap-3 md:grid-cols-3">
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
        className="hidden md:block h-1.5 bg-violet-100 overflow-hidden"
      >
        <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </>
  )
}
