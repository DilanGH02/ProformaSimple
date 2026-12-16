import { Eye, LayoutTemplate, Palette } from 'lucide-react'
import { COLOR_PRESETS } from '../../services/pdf/templateMeta.js'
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
    <div className="space-y-3.5 sm:space-y-4">
      <section className="profab-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
              <LayoutTemplate className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
              <span>Elige tu plantilla fija</span>
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
              Se aplicará en cada nueva cotización. Los campos de &ldquo;Documento&rdquo; se
              adaptan a tu selección.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPreviewTemplate(form.plantillaPdf)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full salcot-btn-secondary text-xs font-bold cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[var(--salcot-text-2)]" />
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
        <h3 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
          <Palette className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span>Personalización rápida</span>
        </h3>

        <div className="grid sm:grid-cols-2 gap-4 items-center">
          <div>
            <p className="text-xs font-bold text-[var(--salcot-text-muted)] mb-2.5">
              Color de acento:{' '}
              <span className="text-[var(--salcot-text)]">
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
                        ? 'border-white scale-110 ring-2 ring-[var(--salcot-accent)]'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <span className="color-swatch-circle w-2.5 h-2.5 bg-white shadow-xs" />}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--salcot-text)]">
                Columna &ldquo;Precio unitario&rdquo;
              </p>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Desglosa cantidad × precio unitario en la tabla del PDF.
              </p>
            </div>
            <YesNoToggle
              ariaLabel="Mostrar columna Precio unitario"
              value={tplConfig.mostrarPrecioUnitario !== false}
              onChange={(val) =>
                patchTplConfig((prev) => ({ ...prev, mostrarPrecioUnitario: val }))
              }
            />
          </div>
        </div>
      </section>
    </div>
  )
}
