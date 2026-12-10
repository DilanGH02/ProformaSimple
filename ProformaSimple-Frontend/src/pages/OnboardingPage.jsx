import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Loader2, Upload, ArrowRight, Store } from 'lucide-react'
import TemplateCarousel from '../components/TemplateCarousel.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { MAX_LOGO_SIZE_BYTES, MAX_LOGO_SIZE_MB } from '../config/logo.js'
import { DEFAULT_TEMPLATE_ID } from '../services/pdf/registry.js'
import { negocioApi } from '../services/profabApi.js'
import { COUNTRY_PRESETS, TERMINOS_DOCUMENTO } from '../utils/formatters.js'

export default function OnboardingPage() {
  const { negocio, updateNegocioState } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    nombre: negocio?.nombre && negocio.nombre !== 'Mi Taller' ? negocio.nombre : '',
    razonSocial: negocio?.razonSocial || '',
    cedulaJuridica: negocio?.cedulaJuridica || '',
    telefonoWhatsapp: negocio?.telefonoWhatsapp || '',
    vendedorDefecto: negocio?.vendedorDefecto || '',
    pais: negocio?.pais || 'CR',
    moneda: negocio?.moneda || 'CRC',
    simboloMoneda: negocio?.simboloMoneda || '₡',
    terminoDocumento: negocio?.terminoDocumento || 'PROFORMA',
    plantillaPdf: negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID,
    impuestoNombre: negocio?.impuestoNombre || 'IVA',
    impuestoPorcentaje: negocio?.impuestoPorcentaje ?? 13,
    aplicaImpuestoDefecto: Boolean(negocio?.aplicaImpuestoDefecto),
    datosPago: negocio?.datosPago || '',
    logoUrl: negocio?.logoUrl || '',
    garantiaDefecto:
      negocio?.garantiaDefecto ||
      'Garantía de 90 días en mano de obra. Se requiere un adelanto para agendar el trabajo.',
    validezDiasDefecto: negocio?.validezDiasDefecto ?? 15,
  })
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [error, setError] = useState('')

  const handleSelectCountry = (preset) => {
    setForm((prev) => ({
      ...prev,
      pais: preset.pais,
      moneda: preset.moneda,
      simboloMoneda: preset.simbolo,
      impuestoNombre: preset.impuestoNombre,
      impuestoPorcentaje: preset.impuestoPorcentaje,
    }))
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setError(`El logo debe pesar como máximo ${MAX_LOGO_SIZE_MB} MB.`)
      return
    }
    setError('')
    setUploadingLogo(true)
    try {
      const updated = await negocioApi.subirLogo(file)
      setForm((prev) => ({ ...prev, logoUrl: updated.logoUrl || '' }))
    } catch (err) {
      setError(err.message || 'No se pudo subir el logo a Cloudflare R2.')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nombre.trim()) {
      setError('Ingresa el nombre de tu negocio o tu nombre profesional.')
      return
    }
    setError('')
    setSaving(true)
    try {
      const updated = await negocioApi.completarOnboarding({
        ...form,
        impuestoPorcentaje: Number(form.impuestoPorcentaje || 0),
        validezDiasDefecto: Number(form.validezDiasDefecto || 15),
      })
      updateNegocioState(updated, true)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'No se pudo guardar la configuración.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen profab-canvas py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white flex items-center justify-center mx-auto shadow-md">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Configura tu negocio en 1 minuto
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Estos datos aparecerán en el encabezado de tus PDFs. Podrás editarlos cuando quieras.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="profab-card rounded-3xl p-5 sm:p-8 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Nombre del negocio o técnico *
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Refrigeración Méndez"
                className="w-full px-4 py-3 rounded-xl border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Teléfono / WhatsApp
              </label>
              <input
                type="tel"
                value={form.telefonoWhatsapp}
                onChange={(e) => setForm({ ...form, telefonoWhatsapp: e.target.value })}
                placeholder="+506 8888-7777"
                className="w-full px-4 py-3 rounded-xl border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Razón social (opcional)
              </label>
              <input
                type="text"
                value={form.razonSocial}
                onChange={(e) => setForm({ ...form, razonSocial: e.target.value })}
                placeholder="Ej. DIPAU E.I.R.L"
                className="w-full px-4 py-3 rounded-xl border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Cédula jurídica / física (opcional)
              </label>
              <input
                type="text"
                value={form.cedulaJuridica}
                onChange={(e) => setForm({ ...form, cedulaJuridica: e.target.value })}
                placeholder="Ej. 3-105-919399"
                className="w-full px-4 py-3 rounded-xl border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">
              Elige el estilo de tu plantilla PDF
            </label>
            <TemplateCarousel
              compact
              value={form.plantillaPdf}
              onChange={(plantillaPdf) => setForm((prev) => ({ ...prev, plantillaPdf }))}
              negocio={form}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">
              País y moneda
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COUNTRY_PRESETS.map((preset) => {
                const selected = form.pais === preset.pais && form.moneda === preset.moneda
                return (
                  <button
                    key={`${preset.pais}-${preset.moneda}`}
                    type="button"
                    onClick={() => handleSelectCountry(preset)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                      selected
                        ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                        : 'bg-white text-slate-700 border-violet-200/70 hover:bg-violet-50'
                    }`}
                  >
                    <span className="truncate">{preset.nombre}</span>
                    <span className="font-mono-num ml-1.5 shrink-0 opacity-85">
                      {preset.simbolo} {preset.moneda}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">
              ¿Cómo llamas tus documentos?
            </label>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {TERMINOS_DOCUMENTO.map((item) => {
                const selected = form.terminoDocumento === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setForm({ ...form, terminoDocumento: item.value })}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      selected
                        ? 'border-violet-600 bg-violet-50 ring-1 ring-violet-600'
                        : 'border-violet-200/70 hover:border-violet-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{item.label}</span>
                      {selected && <Check className="w-4 h-4 text-violet-700" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-violet-50/60 border border-violet-200/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Impuesto por defecto</p>
                <p className="text-xs text-slate-500">
                  Puedes activarlo o apagarlo en cada cotización.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.aplicaImpuestoDefecto}
                  onChange={(e) => setForm({ ...form, aplicaImpuestoDefecto: e.target.checked })}
                  className="w-5 h-5 rounded accent-violet-700"
                />
                <span className="text-xs font-bold text-slate-700">Activo por defecto</span>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={form.impuestoNombre}
                onChange={(e) => setForm({ ...form, impuestoNombre: e.target.value })}
                placeholder="Ej. IVA"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-violet-200/80 text-sm"
              />
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={form.impuestoPorcentaje}
                  onChange={(e) => setForm({ ...form, impuestoPorcentaje: e.target.value })}
                  className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-white border border-violet-200/80 text-sm font-mono-num"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  %
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
              Datos para recibir pagos (SINPE, IBAN, Nequi, CLABE...)
            </label>
            <textarea
              rows={2}
              value={form.datosPago}
              onChange={(e) => setForm({ ...form, datosPago: e.target.value })}
              placeholder="Ej. SINPE Móvil: 8888-7777 (Juan Pérez)&#10;IBAN: CR00..."
              className="w-full px-4 py-3 rounded-xl border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-4">
            <div className="flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Logo"
                  className="w-12 h-12 rounded-xl object-contain border border-violet-200 bg-white p-1"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-white border border-violet-200 flex items-center justify-center text-violet-500">
                  <Upload className="w-5 h-5" />
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-slate-900">Logo del negocio (opcional)</p>
                <p className="text-xs text-slate-500">
                  PNG, JPG o WebP de hasta {MAX_LOGO_SIZE_MB} MB. Si no subes uno, usaremos un
                  encabezado tipográfico limpio.
                </p>
              </div>
            </div>
            <label
              className={`inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-violet-100 hover:bg-violet-200/80 text-xs font-bold text-violet-900 cursor-pointer transition shrink-0 ${
                uploadingLogo ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              {uploadingLogo ? 'Subiendo...' : 'Subir imagen'}
              <input
                type="file"
                disabled={uploadingLogo}
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Guardar y empezar a cotizar</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}