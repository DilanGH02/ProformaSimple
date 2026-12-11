import { CreditCard } from 'lucide-react'

export default function NegocioPagosTab({ payment, patchPayment }) {
  return (
    <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4 max-w-3xl">
      <h2 className="business-heading">
        <CreditCard aria-hidden="true" />
        Instrucciones y datos de pago
      </h2>
      <p className="text-xs text-slate-500">
        Esta información se muestra automáticamente en el bloque de pago de tus PDFs.
      </p>

      <fieldset className="border border-violet-200 bg-violet-50/30 p-3 sm:p-4">
        <legend className="px-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-900">
          SINPE Móvil
        </legend>
        <label className="business-label">
          Número de SINPE
          <input
            type="tel"
            className="business-field"
            value={payment.sinpe}
            onChange={(e) => patchPayment({ ...payment, sinpe: e.target.value })}
            placeholder="8888-1234"
          />
        </label>
      </fieldset>

      <fieldset className="border border-violet-200 bg-violet-50/30 p-3 sm:p-4 space-y-2.5 sm:space-y-3">
        <legend className="px-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-900">
          Transferencia bancaria
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <label className="business-label">
            Banco
            <input
              type="text"
              className="business-field"
              value={payment.bank}
              onChange={(e) => patchPayment({ ...payment, bank: e.target.value })}
              placeholder="Banco Nacional / BAC / BCR"
            />
          </label>
          <label className="business-label">
            IBAN o número de cuenta
            <input
              type="text"
              className="business-field"
              value={payment.account}
              onChange={(e) => patchPayment({ ...payment, account: e.target.value })}
              placeholder="CR520150..."
            />
          </label>
        </div>
        <label className="business-label">
          Titular de la cuenta
          <input
            type="text"
            className="business-field"
            value={payment.holder}
            onChange={(e) => patchPayment({ ...payment, holder: e.target.value })}
            placeholder="Nombre del titular o sociedad"
          />
        </label>
      </fieldset>

      <label className="business-label">
        Cheque u otros datos de pago (opcional)
        <textarea
          rows={2}
          className="business-field"
          placeholder="Ej. Favor elaborar cheque a nombre de: DIPAU E.I.R.L&#10;Cédula 3-105-919399"
          value={payment.other}
          onChange={(e) => patchPayment({ ...payment, other: e.target.value })}
        />
      </label>
    </section>
  )
}
