import { Eye, LayoutTemplate } from 'lucide-react'
import { COLOR_PRESETS } from '../../services/pdfService.js'
import TemplateCarousel from '../TemplateCarousel.jsx'
import YesNoToggle from '../common/YesNoToggle.jsx'

export default function NegocioPlantillaTab({
  form,
  tplConfig,
  patchForm,
  patchTplConfig,
  onPreviewTemplate,
}) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="business-heading">
              <LayoutTemplate aria-hidden="true" />
              Elige tu plantilla fija
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Se aplicará automáticamente en cada nueva cotización. Los campos de la pestaña
              &ldquo;Documento&rdquo; se adaptan a la plantilla que elijas aquí.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPreviewTemplate(form.plantillaPdf)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-900 text-xs font-bold transition cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Probar PDF con mis datos
          </button>
        </div>

        <TemplateCarousel
          value={form.plantillaPdf}
          onChange={(plantillaPdf) => patchForm((prev) => ({ ...prev, plantillaPdf }))}
          negocio={form}
          colorOverride={form.colorPrimario}
          onPreviewPdf={onPreviewTemplate}
        />
      </section>

      <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4">
        <h3 className="text-sm sm:text-base font-bold text-[#131025]">Personalización rápida</h3>

        <div className="grid sm:grid-cols-2 gap-3 sm:gap-5">
          <div>
            <p className="text-xs font-bold text-slate-600 mb-2.5">
              Color de acento:{' '}
              <span className="text-violet-900">
                {COLOR_PRESETS.find((p) => p.value === form.colorPrimario)?.label || 'Nativo'}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {COLOR_PRESETS.map((preset) => {
                const active = form.colorPrimario === preset.value
                return (
                  <button
                    key={preset.label}
                    type="button"
                    title={preset.label}
                    aria-label={`Color ${preset.label}`}
                    onClick={() => patchForm((prev) => ({ ...prev, colorPrimario: preset.value }))}
                    className={`color-swatch-circle w-8 h-8 flex items-center justify-center border-2 transition cursor-pointer ${
                      active
                        ? 'border-violet-700 scale-110 ring-2 ring-violet-500/30'
                        : 'border-black/15 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <span className="color-swatch-circle w-2.5 h-2.5 bg-white shadow-xs" />}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center">
            <div className="w-full flex items-center justify-between gap-3 p-3.5 border border-violet-200/80 bg-violet-50/40">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Columna &ldquo;Precio unitario&rdquo;
                </p>
                <p className="text-xs text-slate-500">
                  Desglosa cantidad × precio unitario en la tabla del PDF.
                </p>
              </div>
              <YesNoToggle
                ariaLabel="Mostrar columna Precio unitario"
                value={tplConfig.mostrarPrecioUnitario}
                onChange={(val) =>
                  patchTplConfig((prev) => ({ ...prev, mostrarPrecioUnitario: val }))
                }
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
