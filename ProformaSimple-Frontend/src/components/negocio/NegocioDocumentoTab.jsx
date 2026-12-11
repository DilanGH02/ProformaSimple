import { Coins, FileText, SlidersHorizontal } from 'lucide-react'
import { formatConsecutivo } from '../../utils/formatters.js'
import YesNoToggle from '../common/YesNoToggle.jsx'

export default function NegocioDocumentoTab({
  form,
  tplConfig,
  negocio,
  selectedTemplate,
  templateFields,
  isFieldActive,
  setFieldActive,
  patchForm,
  patchTplConfig,
  onGoToTemplates,
}) {
  return (
    <div className="business-grid grid items-start gap-3.5 sm:gap-4">
      <div className="space-y-3.5 sm:space-y-4 min-w-0">
        <section className="profab-card p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
                <SlidersHorizontal className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
                <span>Campos y valores prellenados</span>
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
                Activa solo los campos que usa tu negocio en el PDF y al cotizar.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToTemplates}
              className="text-xs font-semibold rounded-md border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] hover:text-[var(--salcot-text)] px-2.5 py-1 cursor-pointer transition"
            >
              {selectedTemplate.nombre}
            </button>
          </div>

          <div className="divide-y divide-[var(--salcot-border)] rounded-2xl border border-[var(--salcot-border)] overflow-hidden">
            {templateFields.map((field) => {
              const active = isFieldActive(field.key)
              const currentVal =
                field.storage === 'form'
                  ? form[field.formKey] || ''
                  : tplConfig[field.configKey] || ''

              const handleFieldChange = (val) => {
                if (field.storage === 'form') {
                  patchForm((prev) => ({ ...prev, [field.formKey]: val }))
                } else {
                  patchTplConfig((prev) => ({ ...prev, [field.configKey]: val }))
                }
              }

              return (
                <div key={field.key} className="p-3.5 space-y-2.5 bg-[var(--salcot-surface)]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--salcot-text)]">{field.label}</p>
                      <p className="text-[11px] text-[var(--salcot-text-muted)]">
                        {active ? field.hint : 'Oculto en la plantilla y en cotizaciones nuevas'}
                      </p>
                    </div>

                    <YesNoToggle
                      ariaLabel={`Mostrar ${field.label}`}
                      value={active}
                      onChange={(enabled) => setFieldActive(field.key, enabled)}
                    />
                  </div>

                  {active && (
                    <div>
                      {field.type === 'textarea' ? (
                        <textarea
                          rows={2}
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                          value={currentVal}
                          onChange={(e) => handleFieldChange(e.target.value)}
                          className="business-field"
                        />
                      ) : (
                        <input
                          type="text"
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                          value={currentVal}
                          onChange={(e) => handleFieldChange(e.target.value)}
                          className="business-field"
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="space-y-3.5 sm:space-y-4 min-w-0">
        <section className="profab-card p-4 sm:p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
            <FileText className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
            <span>Numeración y vigencia</span>
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <label className="business-label">
              Validez (días)
              <input
                type="number"
                min="1"
                max="365"
                id="business-validity"
                value={form.validezDiasDefecto}
                onChange={(e) => patchForm({ ...form, validezDiasDefecto: e.target.value })}
                className="business-field font-mono-num"
              />
            </label>

            <div>
              <p className="business-label">Próximo consecutivo</p>
              <p className="profab-readonly font-extrabold font-mono-num">
                {formatConsecutivo(negocio?.siguienteConsecutivo || 1)}
              </p>
            </div>
          </div>
        </section>

        <section className="profab-card p-4 sm:p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
            <Coins className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
            <span>Impuesto por defecto</span>
          </h2>

          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]">
            <span className="text-sm font-bold text-[var(--salcot-text)]">
              Aplicar impuesto automáticamente
            </span>
            <YesNoToggle
              ariaLabel="Aplicar impuesto automáticamente"
              value={form.aplicaImpuestoDefecto}
              onChange={(val) => patchForm({ ...form, aplicaImpuestoDefecto: val })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="business-label">
              Nombre
              <input
                type="text"
                id="business-tax-name"
                value={form.impuestoNombre}
                onChange={(e) => patchForm({ ...form, impuestoNombre: e.target.value })}
                className="business-field"
              />
            </label>
            <label className="business-label">
              Porcentaje (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                id="business-tax-rate"
                value={form.impuestoPorcentaje}
                onChange={(e) => patchForm({ ...form, impuestoPorcentaje: e.target.value })}
                className="business-field font-mono-num"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  )
}
