import { Building2, CreditCard, Smartphone } from 'lucide-react'

export default function NegocioPagosTab({ payment, patchPayment }) {
  return (
    <section className="profab-card p-4 sm:p-6 space-y-4 max-w-3xl">
      <div>
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
          <CreditCard className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span>Instrucciones y datos de pago</span>
        </h2>
        <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
          Esta información aparece automáticamente en el bloque de pago de tus PDFs.
        </p>
      </div>

      {/* Grupo 1: SINPE Móvil */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--salcot-text-muted)]">
          <Smartphone className="w-3.5 h-3.5" />
          <span>SINPE Móvil</span>
        </div>
        <div className="salcot-group">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)]">
            <label className="salcot-cell">
              <span className="salcot-cell-label">Número de SINPE</span>
              <input
                type="tel"
                className="salcot-cell-input font-mono-num"
                value={payment.sinpe}
                onChange={(e) => patchPayment({ ...payment, sinpe: e.target.value })}
                placeholder="8888-1234"
              />
            </label>
            <label className="salcot-cell">
              <span className="salcot-cell-label">Nombre del titular SINPE</span>
              <input
                type="text"
                className="salcot-cell-input"
                value={payment.sinpeName || ''}
                onChange={(e) => patchPayment({ ...payment, sinpeName: e.target.value })}
                placeholder="Ej. Andrés Solís"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Grupo 2: Transferencia bancaria */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--salcot-text-muted)]">
          <Building2 className="w-3.5 h-3.5" />
          <span>Transferencia bancaria</span>
        </div>
        <div className="salcot-group">
          <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
            <label className="salcot-cell">
              <span className="salcot-cell-label">Banco</span>
              <input
                type="text"
                className="salcot-cell-input"
                value={payment.bank}
                onChange={(e) => patchPayment({ ...payment, bank: e.target.value })}
                placeholder="BN / BAC / BCR"
              />
            </label>
            <label className="salcot-cell">
              <span className="salcot-cell-label">IBAN / Cuenta</span>
              <input
                type="text"
                className="salcot-cell-input font-mono-num"
                value={payment.account}
                onChange={(e) => patchPayment({ ...payment, account: e.target.value })}
                placeholder="CR520150..."
              />
            </label>
          </div>
          <label className="salcot-cell">
            <span className="salcot-cell-label">Titular de la cuenta</span>
            <input
              type="text"
              className="salcot-cell-input"
              value={payment.holder}
              onChange={(e) => patchPayment({ ...payment, holder: e.target.value })}
              placeholder="Nombre del titular o sociedad"
            />
          </label>
        </div>
      </div>

      {/* Grupo 3: Otros datos */}
      <div className="salcot-group">
        <label className="salcot-cell">
          <span className="salcot-cell-label">Cheque u otros datos de pago (opcional)</span>
          <textarea
            rows={2}
            className="salcot-cell-input resize-none"
            placeholder="Ej. Favor emitir pago a nombre de: Mi Empresa S.R.L.&#10;Cédula 3-101-000000"
            value={payment.other}
            onChange={(e) => patchPayment({ ...payment, other: e.target.value })}
          />
        </label>
      </div>
    </section>
  )
}
