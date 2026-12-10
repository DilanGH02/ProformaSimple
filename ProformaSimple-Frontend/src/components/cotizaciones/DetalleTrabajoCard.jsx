import { Link } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { formatMoney, formatQuantity } from '../../utils/formatters.js'

export default function DetalleTrabajoCard({ cotizacion, simbolo, moneda }) {
  return (
    <section className="lg:col-span-5 profab-card min-w-0 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#131025]">Detalle del trabajo</h2>
        <Link
          to={`/cotizaciones/${cotizacion.id}/editar`}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-violet-50 border border-violet-200 text-xs font-bold text-violet-900 hover:bg-violet-100 transition"
        >
          <Pencil className="w-3.5 h-3.5" />
          Editar
        </Link>
      </div>

      {cotizacion.descripcionGeneral && (
        <div className="bg-violet-50/60 border border-violet-100 p-3 space-y-1">
          <h3 className="text-xs font-bold text-violet-900">Descripción general</h3>
          <p className="text-sm text-slate-700 whitespace-pre-line wrap-break-word">
            {cotizacion.descripcionGeneral}
          </p>
        </div>
      )}

      <div className="divide-y divide-violet-100/80">
        {cotizacion.items.map((item) => (
          <div key={item.id} className="py-3 flex items-start justify-between gap-3 text-sm">
            <div className="min-w-0 space-y-1">
              <p className="wrap-break-word text-slate-700 leading-snug">{item.descripcion}</p>
              <p className="text-xs text-slate-500">
                {formatQuantity(item.cantidad)} ×{' '}
                {formatMoney(item.precioUnitario ?? item.monto, simbolo, moneda)}
              </p>
            </div>
            <span className="font-mono-num font-bold text-slate-900 shrink-0">
              {formatMoney(item.monto, simbolo, moneda)}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-violet-100 space-y-1.5 text-sm">
        <div className="flex justify-between text-slate-500">
          <span>Subtotal</span>
          <span className="font-mono-num font-semibold text-slate-900">
            {formatMoney(cotizacion.subtotal, simbolo, moneda)}
          </span>
        </div>
        {cotizacion.aplicaImpuesto && (
          <div className="flex justify-between text-slate-500">
            <span>
              {cotizacion.impuestoNombre || 'IVA'} ({cotizacion.impuestoPorcentaje}%)
            </span>
            <span className="font-mono-num font-semibold text-slate-900">
              {formatMoney(cotizacion.montoImpuesto, simbolo, moneda)}
            </span>
          </div>
        )}
        {Number(cotizacion.otrosMonto) > 0 && (
          <div className="flex justify-between text-slate-500">
            <span>Otros cargos</span>
            <span className="font-mono-num font-semibold text-slate-900">
              {formatMoney(cotizacion.otrosMonto, simbolo, moneda)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-base font-extrabold text-[#2E1065] pt-1.5 border-t border-violet-100">
          <span>Total</span>
          <span className="font-mono-num">{formatMoney(cotizacion.total, simbolo, moneda)}</span>
        </div>
      </div>

      {(cotizacion.vendedor ||
        cotizacion.ordenCompra ||
        cotizacion.medioEnvio ||
        cotizacion.terminos) && (
        <div className="bg-slate-50 border border-violet-100 p-3 grid grid-cols-2 gap-2 text-xs">
          {cotizacion.vendedor && (
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Preparado por
              </span>
              <span className="font-semibold text-slate-800">{cotizacion.vendedor}</span>
            </div>
          )}
          {cotizacion.ordenCompra && (
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Orden de compra
              </span>
              <span className="font-semibold text-slate-800">{cotizacion.ordenCompra}</span>
            </div>
          )}
          {cotizacion.medioEnvio && (
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Medio de envío
              </span>
              <span className="font-semibold text-slate-800">{cotizacion.medioEnvio}</span>
            </div>
          )}
          {cotizacion.terminos && (
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Términos</span>
              <span className="font-semibold text-slate-800">{cotizacion.terminos}</span>
            </div>
          )}
        </div>
      )}

      {cotizacion.notasGarantia && (
        <div className="bg-violet-50/60 border border-violet-100 p-3.5 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-violet-600">
            Notas y garantía
          </p>
          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
            {cotizacion.notasGarantia}
          </p>
        </div>
      )}

      {cotizacion.notaLegal && (
        <div className="bg-rose-50/70 border border-rose-200/80 p-3.5 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Nota legal</p>
          <p className="text-xs text-rose-900 leading-relaxed whitespace-pre-line">
            {cotizacion.notaLegal}
          </p>
        </div>
      )}
    </section>
  )
}