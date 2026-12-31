import { Boxes, QrCode, SlidersHorizontal } from 'lucide-react'
import YesNoToggle from '../common/YesNoToggle.jsx'
import { useInventoryModules } from '../../hooks/useInventoryModules.js'

export default function ModulosConfigCard({
  compact = false,
  modules: controlledModules = null,
  onChangeModule = null,
}) {
  const { modules: ctxModules, updateModule } = useInventoryModules()
  const modules = controlledModules || ctxModules
  const handleChange = onChangeModule || updateModule

  return (
    <section className={compact ? 'space-y-3' : 'profab-card p-4 sm:p-5 space-y-3.5'}>
      {!compact && (
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[var(--salcot-accent-text)]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-[var(--salcot-text)] leading-tight">
              Módulos de inventario
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
              Activa solo lo que usa tu negocio. Lo que apagues desaparece de la app para no hacer ruido.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <div
          className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
            modules.catalogoStock
              ? 'border-[var(--salcot-accent)]/40 bg-[var(--salcot-surface-2)]/55'
              : 'border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/25'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                modules.catalogoStock
                  ? 'border-[var(--salcot-accent)]/35 bg-[var(--salcot-accent)]/12 text-[var(--salcot-accent)]'
                  : 'border-[var(--salcot-border)] bg-[var(--salcot-surface)] text-[var(--salcot-text-muted)]'
              }`}
            >
              <Boxes className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[var(--salcot-text)] leading-tight">
                Catálogo y Stock
              </p>
              <p className="text-[11px] text-[var(--salcot-text-muted)] leading-snug mt-0.5">
                Productos por cantidad, servicios con precio y botón rápido al cotizar.
              </p>
            </div>
          </div>
          <YesNoToggle
            ariaLabel="Activar Catálogo y Stock"
            value={modules.catalogoStock}
            onChange={(val) => handleChange('catalogoStock', val)}
          />
        </div>

        <div
          className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
            modules.equiposQr
              ? 'border-[var(--salcot-accent)]/40 bg-[var(--salcot-surface-2)]/55'
              : 'border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/25'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                modules.equiposQr
                  ? 'border-[var(--salcot-accent)]/35 bg-[var(--salcot-accent)]/12 text-[var(--salcot-accent)]'
                  : 'border-[var(--salcot-border)] bg-[var(--salcot-surface)] text-[var(--salcot-text-muted)]'
              }`}
            >
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[var(--salcot-text)] leading-tight">
                Control de Equipos QR
              </p>
              <p className="text-[11px] text-[var(--salcot-text-muted)] leading-snug mt-0.5">
                Unidades 1 a 1 con sticker QR, préstamos/alquiler, taller y vencimientos.
              </p>
            </div>
          </div>
          <YesNoToggle
            ariaLabel="Activar Control de Equipos QR"
            value={modules.equiposQr}
            onChange={(val) => handleChange('equiposQr', val)}
          />
        </div>
      </div>
    </section>
  )
}
