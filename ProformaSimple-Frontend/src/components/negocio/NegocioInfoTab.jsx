import { Camera, Globe2, Loader2, Mail, MapPin, Phone, Store, Trash2, Upload } from 'lucide-react'
import { MAX_LOGO_SIZE_MB } from '../../config/logo.js'
import { COUNTRY_PRESETS, CURRENCY_PRESETS } from '../../utils/formatters.js'

export default function NegocioInfoTab({
  form,
  patchForm,
  onSelectCountry,
  onLogoUpload,
  onLogoRemove,
  uploadingLogo = false,
}) {
  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Tarjeta de logo limpia (sin banner degradado) */}
      <section className="profab-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3.5 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <label
              htmlFor="business-logo"
              className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border border-[var(--salcot-border-strong)] bg-[var(--salcot-surface-2)] flex items-center justify-center overflow-hidden cursor-pointer group shrink-0"
            >
              <span className="sr-only">Seleccionar archivo de logo</span>
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Logo del negocio"
                  className="h-full w-full object-contain p-1.5 bg-white"
                />
              ) : (
                <Upload aria-hidden="true" className="w-5 h-5 text-[var(--salcot-text-muted)]" />
              )}
              <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                <Camera className="w-4 h-4" />
              </span>
            </label>

            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--salcot-text)] truncate">
                {form.nombre || 'Logo de tu negocio'}
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5 truncate">
                {form.moneda} ({form.simboloMoneda}) · PNG, JPG o WebP (máx. {MAX_LOGO_SIZE_MB} MB)
              </p>
              <div className="flex items-center gap-2 mt-2">
                <label
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full profab-btn-primary text-xs font-extrabold text-white cursor-pointer transition ${
                    uploadingLogo ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {uploadingLogo ? (
                    <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  {uploadingLogo ? 'Subiendo...' : form.logoUrl ? 'Cambiar logo' : 'Subir logo'}
                  <input
                    id="business-logo"
                    type="file"
                    disabled={uploadingLogo}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={onLogoUpload}
                    className="sr-only"
                  />
                </label>
                {form.logoUrl && (
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={onLogoRemove}
                    aria-label="Quitar logo"
                    title="Quitar logo"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-bold text-rose-600 dark:text-rose-400 transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Quitar</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Formulario agrupado estilo Apple Settings / Revolut / Notion */}
      <section className="profab-card p-4 sm:p-6 space-y-4">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-[var(--salcot-text)]">
          <Store className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span>Identidad y contacto</span>
        </h3>

        {/* Grupo 1: Identidad */}
        <div className="salcot-group">
          <label className="salcot-cell salcot-group-row" htmlFor="business-name">
            <span className="salcot-cell-label">Nombre comercial del negocio *</span>
            <input
              type="text"
              required
              id="business-name"
              placeholder="Ej. Servicios Técnicos del Norte"
              value={form.nombre}
              onChange={(e) => patchForm({ ...form, nombre: e.target.value })}
              className="salcot-cell-input"
            />
          </label>

          <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)]">
            <label className="salcot-cell">
              <span className="salcot-cell-label">Razón social</span>
              <input
                type="text"
                maxLength={150}
                placeholder="Ej. Mi Empresa S.R.L."
                className="salcot-cell-input"
                value={form.razonSocial}
                onChange={(e) => patchForm({ ...form, razonSocial: e.target.value })}
              />
            </label>
            <label className="salcot-cell">
              <span className="salcot-cell-label">Cédula jurídica / física</span>
              <input
                type="text"
                maxLength={40}
                placeholder="Ej. 3-101-000000"
                className="salcot-cell-input font-mono-num"
                value={form.cedulaJuridica}
                onChange={(e) => patchForm({ ...form, cedulaJuridica: e.target.value })}
              />
            </label>
          </div>
        </div>

        {/* Grupo 2: Contacto y ubicación */}
        <div className="salcot-group">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
            <label className="salcot-cell">
              <span className="salcot-cell-label">
                <Phone className="w-3 h-3" /> Teléfono / WhatsApp
              </span>
              <input
                type="tel"
                autoComplete="tel"
                maxLength={25}
                placeholder={form.pais === 'CR' ? '+506 8888-1234' : '+código y número'}
                value={form.telefonoWhatsapp}
                onChange={(e) => patchForm({ ...form, telefonoWhatsapp: e.target.value })}
                className="salcot-cell-input font-mono-num"
              />
            </label>
            <label className="salcot-cell">
              <span className="salcot-cell-label">
                <Mail className="w-3 h-3" /> Correo comercial
              </span>
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="contacto@minegocio.com"
                className="salcot-cell-input"
                value={form.correo}
                onChange={(e) => patchForm({ ...form, correo: e.target.value })}
              />
            </label>
          </div>

          <label className="salcot-cell">
            <span className="salcot-cell-label">
              <MapPin className="w-3 h-3" /> Dirección comercial (opcional)
            </span>
            <input
              type="text"
              autoComplete="street-address"
              maxLength={255}
              placeholder="Cantón, provincia, país"
              className="salcot-cell-input"
              value={form.direccion}
              onChange={(e) => patchForm({ ...form, direccion: e.target.value })}
            />
          </label>
        </div>

        {/* Grupo 3: País y Moneda */}
        <div className="salcot-group">
          <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)]">
            <label className="salcot-cell">
              <span className="salcot-cell-label">
                <Globe2 className="w-3 h-3" /> País
              </span>
              <select
                className="salcot-cell-input"
                value={form.pais}
                onChange={(e) => {
                  const preset = COUNTRY_PRESETS.find(({ pais }) => pais === e.target.value)
                  if (preset) onSelectCountry(preset)
                }}
              >
                {!COUNTRY_PRESETS.some(({ pais }) => pais === form.pais) && (
                  <option value={form.pais}>{form.pais}</option>
                )}
                {COUNTRY_PRESETS.map((preset) => (
                  <option key={preset.pais} value={preset.pais}>
                    {preset.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="salcot-cell">
              <span className="salcot-cell-label">Moneda</span>
              <select
                className="salcot-cell-input"
                value={form.moneda}
                onChange={(e) => {
                  const preset = CURRENCY_PRESETS.find(({ moneda }) => moneda === e.target.value)
                  if (preset) {
                    patchForm((prev) => ({
                      ...prev,
                      moneda: preset.moneda,
                      simboloMoneda: preset.simbolo,
                    }))
                  }
                }}
              >
                {!CURRENCY_PRESETS.some(({ moneda }) => moneda === form.moneda) && (
                  <option value={form.moneda}>
                    {form.moneda} ({form.simboloMoneda})
                  </option>
                )}
                {CURRENCY_PRESETS.map((preset) => (
                  <option key={preset.moneda} value={preset.moneda}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>
    </div>
  )
}
