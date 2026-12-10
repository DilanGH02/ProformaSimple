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
    <div className="space-y-4">
      <section className="profab-card p-4 sm:p-6 space-y-4">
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

      <section className="profab-card p-4 sm:p-6 space-y-4">
        <h3 className="text-base font-bold text-[#131025]">Personalización rápida</h3>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <p className="text-xs font-bold text-slate-600 mb-2.5">Color de acento</p>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => {
                const active = form.colorPrimario === preset.value
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => patchForm((prev) => ({ ...prev, colorPrimario: preset.value }))}
                    className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'border-violet-700 bg-violet-50 text-violet-950'
                        : 'border-violet-200/80 bg-white text-slate-700 hover:bg-violet-50/50'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 border border-black/15 shrink-0"
                      style={{ backgroundColor: preset.hex }}
                    />
                    {preset.label}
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
