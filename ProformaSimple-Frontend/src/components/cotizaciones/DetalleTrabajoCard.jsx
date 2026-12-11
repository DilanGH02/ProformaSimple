import { Link } from 'react-router-dom'
import { FileText, Pencil } from 'lucide-react'
import { formatMoney, formatQuantity } from '../../utils/formatters.js'

export default function DetalleTrabajoCard({ cotizacion, simbolo, moneda }) {
  return (
    <section className="lg:col-span-5 profab-card min-w-0 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[var(--salcot-text)]">
          <FileText className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span>Detalle del trabajo</span>
        </h2>
        <Link
          to={`/cotizaciones/${cotizacion.id}/editar`}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full salcot-btn-secondary text-xs font-bold"
        >
          <Pencil className="w-3.5 h-3.5 text-[var(--salcot-text-2)]" />
          Editar
        </Link>
      </div>

      {cotizacion.descripcionGeneral && (
        <div className="rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] p-3.5 space-y-1">
          <h3 className="text-[11px] font-bold text-[var(--salcot-text-muted)]">
            Descripción general
          </h3>
          <p className="text-sm text-[var(--salcot-text-2)] whitespace-pre-line wrap-break-word">
            {cotizacion.descripcionGeneral}
          </p>
        </div>
      )}

      <div className="divide-y divide-[var(--salcot-border)]">
        {cotizacion.items.map((item) => (
          <div key={item.id} className="py-3 flex items-start justify-between gap-3 text-sm">
            <div className="min-w-0 space-y-0.5">
              <p className="wrap-break-word text-[var(--salcot-text)] font-medium leading-snug">
                {item.descripcion}
              </p>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                {formatQuantity(item.cantidad)} ×{' '}
                {formatMoney(item.precioUnitario ?? item.monto, simbolo, moneda)}
              </p>
            </div>
            <span className="font-mono-num font-bold text-[var(--salcot-text)] shrink-0">
              {formatMoney(item.monto, simbolo, moneda)}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-[var(--salcot-border)] space-y-1.5 text-sm">
        <div className="flex justify-between text-[var(--salcot-text-muted)]">
          <span>Subtotal</span>
          <span className="font-mono-num font-semibold text-[var(--salcot-text)]">
            {formatMoney(cotizacion.subtotal, simbolo, moneda)}
          </span>
        </div>
        {cotizacion.aplicaImpuesto && (
          <div className="flex justify-between text-[var(--salcot-text-muted)]">
            <span>
              {cotizacion.impuestoNombre || 'IVA'} ({cotizacion.impuestoPorcentaje}%)
            </span>
            <span className="font-mono-num font-semibold text-[var(--salcot-text)]">
              {formatMoney(cotizacion.montoImpuesto, simbolo, moneda)}
            </span>
          </div>
        )}
        {Number(cotizacion.otrosMonto) > 0 && (
          <div className="flex justify-between text-[var(--salcot-text-muted)]">
            <span>Otros cargos</span>
            <span className="font-mono-num font-semibold text-[var(--salcot-text)]">
              {formatMoney(cotizacion.otrosMonto, simbolo, moneda)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-base font-extrabold text-[var(--salcot-text)] pt-2 border-t border-[var(--salcot-border)]">
          <span>Total</span>
          <span className="font-mono-num">{formatMoney(cotizacion.total, simbolo, moneda)}</span>
        </div>
      </div>

      {(cotizacion.vendedor ||
        cotizacion.ordenCompra ||
        cotizacion.medioEnvio ||
        cotizacion.terminos) && (
        <div className="rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] p-3.5 grid grid-cols-2 gap-2.5 text-xs">
          {cotizacion.vendedor && (
            <div>
              <span className="text-[10px] font-bold uppercase text-[var(--salcot-text-muted)] block">
                Preparado por
              </span>
              <span className="font-semibold text-[var(--salcot-text)]">{cotizacion.vendedor}</span>
            </div>
          )}
          {cotizacion.ordenCompra && (
            <div>
              <span className="text-[10px] font-bold uppercase text-[var(--salcot-text-muted)] block">
                Orden de compra
              </span>
              <span className="font-semibold text-[var(--salcot-text)]">
                {cotizacion.ordenCompra}
              </span>
            </div>
          )}
          {cotizacion.medioEnvio && (
            <div>
              <span className="text-[10px] font-bold uppercase text-[var(--salcot-text-muted)] block">
                Medio de envío
              </span>
              <span className="font-semibold text-[var(--salcot-text)]">
                {cotizacion.medioEnvio}
              </span>
            </div>
          )}
          {cotizacion.terminos && (
            <div>
              <span className="text-[10px] font-bold uppercase text-[var(--salcot-text-muted)] block">
                Términos
              </span>
              <span className="font-semibold text-[var(--salcot-text)]">{cotizacion.terminos}</span>
            </div>
          )}
        </div>
      )}

      {cotizacion.notasGarantia && (
        <div className="rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] p-3.5 space-y-1">
          <p className="text-[11px] font-bold text-[var(--salcot-text-muted)]">
            Notas y garantía
          </p>
          <p className="text-xs text-[var(--salcot-text-2)] leading-relaxed whitespace-pre-line">
            {cotizacion.notasGarantia}
          </p>
        </div>
      )}

      {cotizacion.notaLegal && (
        <div className="rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] p-3.5 space-y-1">
          <p className="text-[11px] font-bold text-[var(--salcot-text-muted)]">Nota legal</p>
          <p className="text-xs text-[var(--salcot-text-2)] leading-relaxed whitespace-pre-line">
            {cotizacion.notaLegal}
          </p>
        </div>
      )}
    </section>
  )
}
