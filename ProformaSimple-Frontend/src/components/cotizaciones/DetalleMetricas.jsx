import { formatMoney } from '../../utils/formatters.js'

const SEGMENTS = 10

function SegmentedProgress({ pct, pagadoTotal }) {
  const filled = pagadoTotal ? SEGMENTS : Math.round((Math.min(100, Math.max(0, pct)) / 100) * SEGMENTS)

  return (
    <div
      role="progressbar"
      aria-label="Porcentaje abonado"
      aria-valuenow={pct}
      className="grid grid-cols-10 gap-1"
    >
      {Array.from({ length: SEGMENTS }).map((_, i) => {
        const active = i < filled
        return (
          <span
            key={i}
            className={`h-1 rounded-xs transition-colors duration-200 ${
              active
                ? pagadoTotal
                  ? 'bg-emerald-500'
                  : 'bg-[var(--salcot-text)]'
                : 'bg-[var(--salcot-border-strong)]/60'
            }`}
          />
        )
      })}
    </div>
  )
}

export default function DetalleMetricas({ cotizacion, esSaldoActivo, pct, simbolo, moneda }) {
  if (!esSaldoActivo) {
    const esRechazada = cotizacion.estado === 'RECHAZADA'
    return (
      <div className="profab-card overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-[var(--salcot-border)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
              Monto cotizado
            </span>
            <span
              className={`text-xs font-semibold ${
                esRechazada
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {esRechazada ? 'Rechazada' : 'Pendiente de aprobación'}
            </span>
          </div>
          <p className="text-[28px] sm:text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1">
            {formatMoney(cotizacion.total, simbolo, moneda)}
          </p>
        </div>

        <div className="px-4 py-2.5 sm:px-5 flex items-center justify-between gap-2 text-xs text-[var(--salcot-text-muted)]">
          <span>
            {esRechazada ? 'No genera saldo por cobrar' : 'No suma a saldos hasta aprobarse'}
          </span>
          <span className="font-semibold text-[var(--salcot-text-2)] shrink-0">
            Saldo: No aplica
          </span>
        </div>
      </div>
    )
  }

  const pagadoTotal = Number(cotizacion.saldoPendiente ?? 0) <= 0

  return (
    <div className="space-y-3">
      {/* Móvil (< md): tarjeta sobria con progreso segmentado */}
      <div className="md:hidden profab-card overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--salcot-border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
              Saldo pendiente
            </span>
            <span
              className={`text-xs font-semibold font-mono-num ${
                pagadoTotal
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--salcot-text-2)]'
              }`}
            >
              {pagadoTotal ? '100% cancelado' : `${pct}% abonado`}
            </span>
          </div>

          <p className="text-[28px] font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight">
            {formatMoney(cotizacion.saldoPendiente, simbolo, moneda)}
          </p>

          <SegmentedProgress pct={pct} pagadoTotal={pagadoTotal} />
        </div>

        <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)]">
          <div className="px-4 py-3 min-w-0">
            <p className="text-xs font-medium text-[var(--salcot-text-muted)]">Total</p>
            <p className="text-base font-bold font-mono-num text-[var(--salcot-text)] mt-0.5 truncate">
              {formatMoney(cotizacion.total, simbolo, moneda)}
            </p>
          </div>

          <div className="px-4 py-3 min-w-0">
            <p className="text-xs font-medium text-[var(--salcot-text-muted)]">Abonado</p>
            <p className="text-base font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
              {formatMoney(cotizacion.totalAbonado, simbolo, moneda)}
            </p>
          </div>
        </div>
      </div>

      {/* Escritorio (>= md): 3 cards limpios + medidor segmentado */}
      <div className="hidden md:block space-y-3">
        <div className="grid gap-3.5 md:grid-cols-3">
          <div className="profab-card p-5">
            <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">Saldo pendiente</p>
            <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5 truncate">
              {formatMoney(cotizacion.saldoPendiente, simbolo, moneda)}
            </p>
            <p
              className={`text-xs font-medium mt-1 ${
                pagadoTotal
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--salcot-text-muted)]'
              }`}
            >
              {pagadoTotal ? 'Cancelado al 100%' : `${pct}% abonado`}
            </p>
          </div>

          <div className="profab-card p-5">
            <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">Total</p>
            <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5 truncate">
              {formatMoney(cotizacion.total, simbolo, moneda)}
            </p>
          </div>

          <div className="profab-card p-5">
            <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">Abonado</p>
            <p className="text-3xl font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400 leading-tight mt-1.5 truncate">
              {formatMoney(cotizacion.totalAbonado, simbolo, moneda)}
            </p>
            <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
              {pct}% del total
            </p>
          </div>
        </div>

        <SegmentedProgress pct={pct} pagadoTotal={pagadoTotal} />
      </div>
    </div>
  )
}
