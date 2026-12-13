import { createElement } from 'react'
import { Building2, CreditCard, FileCheck2, Smartphone } from 'lucide-react'
import YesNoToggle from '../common/YesNoToggle.jsx'

function PaymentMethodCard({ icon, title, subtitle, enabled, onToggle, children }) {
  return (
    <div
      className={`rounded-2xl border transition-colors ${
        enabled
          ? 'border-[var(--salcot-accent)]/40 bg-[var(--salcot-surface-2)]/55'
          : 'border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/30'
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-3.5 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              enabled
                ? 'border-[var(--salcot-accent)]/35 bg-[var(--salcot-accent)]/12 text-[var(--salcot-accent)]'
                : 'border-[var(--salcot-border)] bg-[var(--salcot-surface)] text-[var(--salcot-text-muted)]'
            }`}
          >
            {createElement(icon, { className: 'w-4 h-4' })}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[var(--salcot-text)] leading-tight">
              {title}
            </p>
            <p className="text-[11px] text-[var(--salcot-text-muted)] leading-snug mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>
        <YesNoToggle ariaLabel={`Activar ${title}`} value={enabled} onChange={onToggle} />
      </div>

      {enabled && <div className="px-3 pb-3">{children}</div>}
    </div>
  )
}

export function PaymentMethodsFields({ payment, patchPayment }) {
  const sinpeEnabled = Boolean(payment.sinpeEnabled)
  const bankEnabled = Boolean(payment.bankEnabled)
  const checkEnabled = Boolean(payment.checkEnabled)

  return (
    <div className="space-y-3">
      {/* 1. SINPE Móvil */}
      <PaymentMethodCard
        icon={Smartphone}
        title="SINPE Móvil"
        subtitle="Número y titular para pagos rápidos por teléfono."
        enabled={sinpeEnabled}
        onToggle={(val) => patchPayment({ ...payment, sinpeEnabled: val })}
      >
        <div className="salcot-group">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)]">
            <label className="salcot-cell cursor-text">
              <span className="salcot-cell-label">Número de SINPE</span>
              <input
                type="tel"
                className="salcot-cell-input font-mono-num"
                value={payment.sinpe || ''}
                onChange={(e) => patchPayment({ ...payment, sinpe: e.target.value })}
                placeholder="8888-8888"
              />
            </label>
            <label className="salcot-cell cursor-text">
              <span className="salcot-cell-label">Nombre del titular SINPE</span>
              <input
                type="text"
                className="salcot-cell-input"
                value={payment.sinpeName || ''}
                onChange={(e) => patchPayment({ ...payment, sinpeName: e.target.value })}
              />
            </label>
          </div>
        </div>
      </PaymentMethodCard>

      {/* 2. Transferencia bancaria */}
      <PaymentMethodCard
        icon={Building2}
        title="Transferencia bancaria"
        subtitle="Banco, cuenta IBAN y nombre del titular."
        enabled={bankEnabled}
        onToggle={(val) => patchPayment({ ...payment, bankEnabled: val })}
      >
        <div className="salcot-group">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
            <label className="salcot-cell cursor-text">
              <span className="salcot-cell-label">Banco</span>
              <input
                type="text"
                className="salcot-cell-input"
                value={payment.bank || ''}
                onChange={(e) => patchPayment({ ...payment, bank: e.target.value })}
                placeholder="BN / BAC / BCR"
              />
            </label>
            <label className="salcot-cell cursor-text">
              <span className="salcot-cell-label">IBAN / Cuenta</span>
              <input
                type="text"
                className="salcot-cell-input font-mono-num"
                value={payment.account || ''}
                onChange={(e) => patchPayment({ ...payment, account: e.target.value })}
                placeholder="CR00 0000 0000..."
              />
            </label>
          </div>
          <label className="salcot-cell cursor-text">
            <span className="salcot-cell-label">Titular de la cuenta</span>
            <input
              type="text"
              className="salcot-cell-input"
              value={payment.holder || ''}
              onChange={(e) => patchPayment({ ...payment, holder: e.target.value })}
            />
          </label>
        </div>
      </PaymentMethodCard>

      {/* 3. Cheque */}
      <PaymentMethodCard
        icon={FileCheck2}
        title="Cheque"
        subtitle="Beneficiario y cédula para emisión de cheques."
        enabled={checkEnabled}
        onToggle={(val) => patchPayment({ ...payment, checkEnabled: val })}
      >
        <div className="salcot-group">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)]">
            <label className="salcot-cell cursor-text">
              <span className="salcot-cell-label">Emitir cheque a nombre de</span>
              <input
                type="text"
                className="salcot-cell-input"
                value={payment.checkPayee || ''}
                onChange={(e) => patchPayment({ ...payment, checkPayee: e.target.value })}
              />
            </label>
            <label className="salcot-cell cursor-text">
              <span className="salcot-cell-label">Cédula o detalle (opcional)</span>
              <input
                type="text"
                className="salcot-cell-input font-mono-num"
                value={payment.checkNote || ''}
                onChange={(e) => patchPayment({ ...payment, checkNote: e.target.value })}
                placeholder="3-101-000000"
              />
            </label>
          </div>
        </div>
      </PaymentMethodCard>

      {/* Compatibilidad: solo se muestra si el usuario ya tenía texto libre antiguo */}
      {Boolean(payment.other) && (
        <div className="salcot-group">
          <label className="salcot-cell cursor-text">
            <span className="salcot-cell-label">Otras instrucciones guardadas</span>
            <textarea
              rows={2}
              className="salcot-cell-input resize-none"
              value={payment.other}
              onChange={(e) => patchPayment({ ...payment, other: e.target.value })}
            />
          </label>
        </div>
      )}
    </div>
  )
}

export default function NegocioPagosTab({ payment, patchPayment }) {
  return (
    <section className="profab-card p-4 sm:p-6 space-y-4 max-w-3xl">
      <div>
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
          <CreditCard className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span>Formas de pago</span>
        </h2>
        <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
          Activa los métodos que aceptas para mostrarlos automáticamente en tus PDFs.
        </p>
      </div>

      <PaymentMethodsFields payment={payment} patchPayment={patchPayment} />
    </section>
  )
}
