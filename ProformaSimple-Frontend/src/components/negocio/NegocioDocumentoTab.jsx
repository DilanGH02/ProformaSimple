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
    <div className="business-grid grid items-start gap-3 sm:gap-4">
      <div className="space-y-3 sm:space-y-4 min-w-0">
        <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="business-heading">
                <SlidersHorizontal aria-hidden="true" />
                Campos y valores prellenados
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Activa solo los campos que usa tu negocio. Si pones un campo en{' '}
                <strong>No</strong>, no aparecerá en tu PDF ni al cotizar.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToTemplates}
              className="text-xs font-bold bg-violet-50 border border-violet-200 text-violet-900 px-2.5 py-1 hover:bg-violet-100 cursor-pointer"
            >
              Plantilla: {selectedTemplate.nombre}
            </button>
          </div>

          <div className="divide-y divide-violet-100 border border-violet-200/80">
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
                <div key={field.key} className="p-2.5 sm:p-3.5 space-y-2 sm:space-y-2.5 bg-white">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{field.label}</p>
                      <p className="text-[11px] text-slate-500">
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

      <div className="space-y-3 sm:space-y-4 min-w-0">
        <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4">
          <h2 className="business-heading">
            <FileText aria-hidden="true" />
            Numeración y vigencia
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
              <p className="profab-readonly font-bold text-violet-950">
                {formatConsecutivo(negocio?.siguienteConsecutivo || 1)}
              </p>
            </div>
          </div>
        </section>

        <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4">
          <h2 className="business-heading">
            <Coins aria-hidden="true" />
            Impuesto por defecto
          </h2>
          <div className="flex items-center justify-between gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 border border-violet-200/80 bg-violet-50/40">
            <span className="text-sm font-semibold text-slate-700">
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
