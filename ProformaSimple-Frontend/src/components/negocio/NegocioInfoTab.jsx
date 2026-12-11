import { Loader2, Store, Trash2, Upload } from 'lucide-react'
import { MAX_LOGO_SIZE_MB } from '../../config/logo.js'
import { COUNTRY_PRESETS } from '../../utils/formatters.js'

export default function NegocioInfoTab({
  form,
  patchForm,
  onSelectCountry,
  onLogoUpload,
  onLogoRemove,
  uploadingLogo = false,
}) {
  return (
    <div className="business-grid grid items-start gap-3 sm:gap-4">
      <section className="profab-card p-3 sm:p-6 space-y-3 sm:space-y-4">
        <h2 className="business-heading">
          <Store aria-hidden="true" />
          Identidad y contacto
        </h2>

        <div className="space-y-2.5 sm:space-y-3.5">
          <label className="business-label">
            Nombre comercial del negocio *
            <input
              type="text"
              required
              id="business-name"
              placeholder="Ej. Extintores Siquirres"
              value={form.nombre}
              onChange={(e) => patchForm({ ...form, nombre: e.target.value })}
              className="business-field"
            />
          </label>

          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <label className="business-label">
              Razón social (opcional)
              <input
                type="text"
                maxLength={150}
                placeholder="Ej. DIPAU E.I.R.L"
                className="business-field"
                value={form.razonSocial}
                onChange={(e) => patchForm({ ...form, razonSocial: e.target.value })}
              />
            </label>
            <label className="business-label">
              Cédula jurídica / física
              <input
                type="text"
                maxLength={40}
                placeholder="Ej. 3-105-919399"
                className="business-field"
                value={form.cedulaJuridica}
                onChange={(e) => patchForm({ ...form, cedulaJuridica: e.target.value })}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <label className="business-label">
              Teléfono / WhatsApp
              <input
                type="tel"
                autoComplete="tel"
                maxLength={25}
                placeholder={form.pais === 'CR' ? '+506 8888-1234' : '+código y número'}
                value={form.telefonoWhatsapp}
                onChange={(e) => patchForm({ ...form, telefonoWhatsapp: e.target.value })}
                className="business-field"
              />
            </label>
            <label className="business-label">
              Correo comercial
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="contacto@minegocio.com"
                className="business-field"
                value={form.correo}
                onChange={(e) => patchForm({ ...form, correo: e.target.value })}
              />
            </label>
          </div>

          <label className="business-label">
            Dirección comercial (opcional)
            <input
              type="text"
              autoComplete="street-address"
              maxLength={255}
              placeholder="Cantón, provincia, país"
              className="business-field"
              value={form.direccion}
              onChange={(e) => patchForm({ ...form, direccion: e.target.value })}
            />
          </label>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="business-label">
              País
              <select
                className="business-field"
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
            <div>
              <p className="business-label">Moneda</p>
              <p className="profab-readonly font-semibold text-slate-800">
                {form.moneda} ({form.simboloMoneda})
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="profab-card p-3 sm:p-6 space-y-2.5 sm:space-y-4">
        <h2 className="business-heading">
          <Upload aria-hidden="true" />
          Logo del negocio
        </h2>
        <p className="hidden sm:block text-xs text-slate-500">
          Aparece en el encabezado de tus proformas, estados de cuenta y recibos.
        </p>

        <div className="flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-3 sm:gap-4 p-3 sm:p-5 border-2 border-dashed border-violet-200 bg-violet-50/35 text-left sm:text-center">
          <label
            htmlFor="business-logo"
            className="flex w-16 h-14 sm:w-40 sm:h-28 cursor-pointer items-center justify-center border border-violet-200 bg-white text-violet-600 hover:bg-violet-50 overflow-hidden p-1.5 sm:p-2 shrink-0"
          >
            <span className="sr-only">Seleccionar archivo de logo</span>
            {form.logoUrl ? (
              <img src={form.logoUrl} alt="Logo" className="h-full w-full object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-1 sm:gap-1.5 text-violet-500">
                <Upload aria-hidden="true" className="w-5 h-5 sm:w-7 sm:h-7" />
                <span className="hidden sm:inline text-[11px] font-bold">Tocar para subir</span>
              </div>
            )}
          </label>

          <div className="flex flex-col sm:items-center gap-1.5 sm:gap-2 min-w-0 flex-1 sm:flex-none">
            <div className="flex flex-wrap items-center sm:justify-center gap-2">
              <label
                className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-violet-700 hover:bg-violet-800 text-xs font-bold text-white cursor-pointer transition ${
                  uploadingLogo ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                {uploadingLogo ? (
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload aria-hidden="true" className="h-4 w-4" />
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
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 sm:py-2.5 border border-rose-200 bg-white text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Quitar
                </button>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500">
              PNG, JPG o WebP · Máximo {MAX_LOGO_SIZE_MB} MB
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
