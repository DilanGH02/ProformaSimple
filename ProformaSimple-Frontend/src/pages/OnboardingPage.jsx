import { createElement, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Eye,
  FileText,
  Globe2,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Moon,
  Send,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react'
import TemplateCarousel from '../components/TemplateCarousel.jsx'
import PdfPreviewDialog from '../components/common/PdfPreviewDialog.jsx'
import YesNoToggle from '../components/common/YesNoToggle.jsx'
import { MAX_LOGO_SIZE_BYTES, MAX_LOGO_SIZE_MB } from '../config/logo.js'
import { useAuth } from '../hooks/useAuth.js'
import { useTheme } from '../hooks/useTheme.js'
import { DEFAULT_TEMPLATE_ID } from '../services/pdf/registry.js'
import {
  buildCotizacionPdf,
  buildSampleQuoteForPreview,
  COLOR_PRESETS,
  getSupportedFieldsForTemplate,
  getTemplateById,
  prepareNegocioForPdf,
} from '../services/pdfService.js'
import { negocioApi } from '../services/profabApi.js'
import { COUNTRY_PRESETS, TERMINOS_DOCUMENTO } from '../utils/formatters.js'
import { formatPaymentDetails, parsePaymentDetails } from '../utils/paymentDetails.js'

const CONFIG_STEPS = [
  { id: 'datos', short: 'Negocio', title: 'Datos de tu negocio', icon: Store },
  { id: 'plantilla', short: 'Plantilla', title: 'Plantilla y color', icon: LayoutTemplate },
  { id: 'opciones', short: 'Campos', title: 'Campos de plantilla', icon: SlidersHorizontal },
  { id: 'moneda', short: 'Moneda e IVA', title: 'Moneda, documento e IVA', icon: Globe2 },
  { id: 'pagos', short: 'Pagos', title: 'Datos de pago', icon: CreditCard },
  { id: 'cierre', short: 'Logo', title: 'Logo y confirmación', icon: ImagePlus },
]

// Índices: 0 = Bienvenida, 1 = Intro 1 minuto, 2..7 = CONFIG_STEPS[0..5]
const TOTAL_STEPS = 2 + CONFIG_STEPS.length
const EXIT_TRANSITION_MS = 180

export default function OnboardingPage() {
  const { negocio, suscripcion, updateNegocioState } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState('next')
  const [phase, setPhase] = useState('enter') // 'enter' | 'exit'
  const transitionTimer = useRef(null)

  const [form, setForm] = useState(() => ({
    nombre: negocio?.nombre && negocio.nombre !== 'Mi Taller' ? negocio.nombre : '',
    razonSocial: negocio?.razonSocial || '',
    cedulaJuridica: negocio?.cedulaJuridica || '',
    telefonoWhatsapp: negocio?.telefonoWhatsapp || '',
    correo: negocio?.correo || '',
    direccion: negocio?.direccion || '',
    pais: negocio?.pais || 'CR',
    moneda: negocio?.moneda || 'CRC',
    simboloMoneda: negocio?.simboloMoneda || '₡',
    terminoDocumento: negocio?.terminoDocumento || 'PROFORMA',
    plantillaPdf: negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID,
    colorPrimario: negocio?.colorPrimario || '',
    impuestoNombre: negocio?.impuestoNombre || 'IVA',
    impuestoPorcentaje: negocio?.impuestoPorcentaje ?? 13,
    aplicaImpuestoDefecto: Boolean(negocio?.aplicaImpuestoDefecto),
    logoUrl: negocio?.logoUrl || '',
    garantiaDefecto:
      negocio?.garantiaDefecto ||
      'Garantía de 90 días en mano de obra. Se requiere un adelanto para agendar el trabajo.',
    vendedorDefecto: negocio?.vendedorDefecto || '',
    notaLegalDefecto: negocio?.notaLegalDefecto || '',
    validezDiasDefecto: negocio?.validezDiasDefecto ?? 15,
  }))
  const [tplConfig, setTplConfig] = useState(() => ({
    ordenCompraDefecto: negocio?.plantillaConfig?.ordenCompraDefecto || '',
    medioEnvioDefecto: negocio?.plantillaConfig?.medioEnvioDefecto || '',
    terminosDefecto: negocio?.plantillaConfig?.terminosDefecto || '',
    tiempoEntregaDefecto: negocio?.plantillaConfig?.tiempoEntregaDefecto || '',
    lugarEntregaDefecto: negocio?.plantillaConfig?.lugarEntregaDefecto || '',
    mostrarPrecioUnitario: negocio?.plantillaConfig?.mostrarPrecioUnitario !== false,
    camposActivos: { ...(negocio?.plantillaConfig?.camposActivos || {}) },
  }))
  const [payment, setPayment] = useState(() => parsePaymentDetails(negocio?.datosPago))
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewTemplateId, setPreviewTemplateId] = useState(
    negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID,
  )
  const [error, setError] = useState('')
  const previewDialog = useRef(null)

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (transitionTimer.current) clearTimeout(transitionTimer.current)
    }
  }, [])

  const selectedTemplate = getTemplateById(form.plantillaPdf)
  const templateFields = getSupportedFieldsForTemplate(form.plantillaPdf)
  const hasGarantiaInTemplate = templateFields.some((f) => f.formKey === 'garantiaDefecto')
  const activeColorLabel =
    COLOR_PRESETS.find((p) => p.value === form.colorPrimario)?.label || 'Nativo'
  const selectedTerm =
    TERMINOS_DOCUMENTO.find((t) => t.value === form.terminoDocumento) || TERMINOS_DOCUMENTO[0]

  const isFieldActive = (fieldKey) => {
    const map = tplConfig.camposActivos || {}
    return fieldKey in map ? Boolean(map[fieldKey]) : true
  }

  const setFieldActive = (fieldKey, enabled) => {
    setTplConfig((prev) => ({
      ...prev,
      camposActivos: { ...(prev.camposActivos || {}), [fieldKey]: enabled },
    }))
  }

  const goToStep = (nextStep) => {
    if (nextStep === step || phase === 'exit') return
    setError('')
    const dir = nextStep > step ? 'next' : 'prev'
    setDirection(dir)
    setPhase('exit')

    if (transitionTimer.current) clearTimeout(transitionTimer.current)
    transitionTimer.current = setTimeout(() => {
      setStep(nextStep)
      setPhase('enter')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, EXIT_TRANSITION_MS)
  }

  const handleNext = () => {
    setError('')
    if (step === 2 && !form.nombre.trim()) {
      setError('Ingresa el nombre comercial de tu negocio o tu nombre profesional para continuar.')
      return
    }
    if (step < TOTAL_STEPS - 1) {
      const nextStep = step === 3 && templateFields.length === 0 ? 5 : step + 1
      goToStep(nextStep)
    }
  }

  const handlePrev = () => {
    if (step > 0) {
      const prevStep = step === 5 && templateFields.length === 0 ? 3 : step - 1
      goToStep(prevStep)
    }
  }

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

  const handleLogoRemove = async () => {
    setError('')
    setUploadingLogo(true)
    try {
      await negocioApi.eliminarLogo()
      setForm((prev) => ({ ...prev, logoUrl: '' }))
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el logo.')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handlePreviewTemplate = async (templateId = form.plantillaPdf) => {
    setError('')
    setPreviewTemplateId(templateId)
    setPreviewUrl('')
    setPreviewLoading(true)
    previewDialog.current?.showModal()
    try {
      const draftNegocio = await prepareNegocioForPdf({
        ...negocio,
        ...form,
        nombre: form.nombre.trim() || 'Tu Negocio',
        datosPago: formatPaymentDetails(payment),
        plantillaPdf: templateId,
        plantillaConfig: tplConfig,
      })
      const sampleQuote = buildSampleQuoteForPreview(draftNegocio)
      const { doc } = buildCotizacionPdf(sampleQuote, draftNegocio, suscripcion, { templateId })
      const blob = doc.output('blob')
      setPreviewUrl(URL.createObjectURL(blob))
    } catch {
      previewDialog.current?.close()
      setError('No se pudo generar la vista previa del PDF.')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleFinish = async (e) => {
    e?.preventDefault()
    if (!form.nombre.trim()) {
      setError('Ingresa el nombre comercial de tu negocio o tu nombre profesional.')
      goToStep(2)
      return
    }
    const datosPago = formatPaymentDetails(payment)
    if (Array.from(datosPago).length > 2000) {
      setError('Los datos de pago deben tener como máximo 2000 caracteres.')
      goToStep(6)
      return
    }
    setError('')
    setSaving(true)
    try {
      const updated = await negocioApi.completarOnboarding({
        ...form,
        nombre: form.nombre.trim(),
        razonSocial: form.razonSocial.trim(),
        cedulaJuridica: form.cedulaJuridica.trim(),
        telefonoWhatsapp: form.telefonoWhatsapp.trim(),
        correo: form.correo.trim(),
        direccion: form.direccion.trim(),
        vendedorDefecto: form.vendedorDefecto.trim(),
        notaLegalDefecto: form.notaLegalDefecto.trim(),
        garantiaDefecto: form.garantiaDefecto.trim(),
        datosPago,
        plantillaConfig: tplConfig,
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

  const configIndex = step - 2
  const stageAnimClass =
    phase === 'exit'
      ? direction === 'next'
        ? 'wizard-exit-next'
        : 'wizard-exit-prev'
      : direction === 'next'
        ? 'wizard-enter-next'
        : 'wizard-enter-prev'

  return (
    <div className="onboarding-page min-h-[100dvh] profab-canvas flex flex-col">
      <PdfPreviewDialog
        dialogRef={previewDialog}
        title={`Vista previa · ${getTemplateById(previewTemplateId).nombre}`}
        previewUrl={previewUrl}
        loading={previewLoading}
        fileName={`ejemplo-${previewTemplateId}.pdf`}
        onClose={() => setPreviewUrl('')}
      />

      {/* Navbar superior alineado de extremo a extremo igual que el resto de la app */}
      <header className="profab-topbar text-white shrink-0">
        <div className="profab-frame mx-auto h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/salcot-icon.svg"
              alt="Salcot"
              className="ob-control w-8 h-8 shrink-0 ring-1 ring-white/20"
            />
            <div className="min-w-0">
              <span className="text-base sm:text-lg tracking-tight leading-none">
                <strong className="font-extrabold text-white">Sal</strong>
                <span className="font-semibold text-emerald-300">cot</span>
              </span>
              <p className="text-[10px] text-violet-200/85 truncate leading-tight">
                Saldos y Cotizaciones
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="ob-control inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isDark ? 'Claro' : 'Oscuro'}</span>
          </button>
        </div>
      </header>

      {/* Franja de progreso en posición fija arriba (altura exacta, nunca salta entre pasos) */}
      {step >= 2 && (
        <div className="w-full max-w-2xl mx-auto px-3.5 sm:px-6 pt-7 pb-1 sm:pt-8 sm:pb-2 shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-500 px-0.5">
            <span className="truncate">
              Paso {configIndex + 1} de {CONFIG_STEPS.length} ·{' '}
              <strong className="text-violet-900">{CONFIG_STEPS[configIndex].title}</strong>
            </span>
            <span className="text-violet-700 shrink-0 ml-2">
              {Math.round(((configIndex + 1) / CONFIG_STEPS.length) * 100)}%
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {CONFIG_STEPS.map((item, idx) => {
              const targetStep = idx + 2
              const done = idx < configIndex
              const active = idx === configIndex
              const canJump =
                done ||
                (idx === 0 && step > 2) ||
                (form.nombre.trim().length > 0 && idx <= configIndex)
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && goToStep(targetStep)}
                  title={item.title}
                  className={`ob-step flex items-center justify-center gap-1.5 py-2.5 px-1.5 sm:px-2.5 text-[11px] font-bold border transition ${
                    active
                      ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                      : done
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                        : 'bg-white text-slate-400 border-violet-200/80'
                  }`}
                >
                  {done ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    createElement(item.icon, { className: 'w-4 h-4 shrink-0' })
                  )}
                  <span className="hidden md:inline truncate">{item.short}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Cards centrados ópticamente (ligeramente más arriba en pasos cortos) */}
      <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col justify-center px-3.5 sm:px-6 pt-3 pb-16 sm:pt-4 sm:pb-16">
        <div>
          {/* Escenario animado */}
          <div key={step} className={`${stageAnimClass} space-y-2.5`}>
            {error && (
              <div className="ob-control bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 font-medium">
                {error}
              </div>
            )}

            {/* =================================================================
                PANTALLA 0: BIENVENIDA A SALCOT
               ================================================================= */}
            {step === 0 && (
              <div className="profab-card ob-card p-5 sm:p-8 text-center space-y-5">
                <div className="space-y-3 max-w-lg mx-auto">
                  <div className="ob-badge inline-flex items-center gap-1.5 px-3 py-1 bg-violet-100 text-violet-900 text-[11px] font-extrabold">
                    <Sparkles className="w-3.5 h-3.5 text-violet-700" />
                    Saldos y Cotizaciones sin enredos
                  </div>

                  <div className="ob-card w-16 h-16 bg-gradient-to-br from-[#3B1278] via-[#5B21B6] to-[#6D28D9] p-3 mx-auto shadow-md flex items-center justify-center">
                    <img
                      src="/salcot-icon.svg"
                      alt="Salcot"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
                    ¡Bienvenido a{' '}
                    <span className="text-violet-800">Sal</span>
                    <span className="text-emerald-600">cot</span>!
                  </h1>

                  <p className="text-sm sm:text-base font-semibold text-slate-700">
                    Cotiza en segundos, controla tus abonos y cobra como un profesional.
                  </p>

                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Adiós a los cuadernos perdidos y proformas en Word. Arma tu PDF en segundos y
                    mándalo directo por WhatsApp.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center max-w-xl mx-auto">
                  <div className="ob-control bg-violet-50/70 border border-violet-200/80 p-2.5 sm:p-3.5 space-y-1">
                    <div className="ob-control w-8 h-8 bg-white border border-violet-200 text-violet-700 flex items-center justify-center mx-auto">
                      <FileText className="w-4 h-4" />
                    </div>
                    <p className="text-[11px] sm:text-xs font-extrabold text-slate-900 leading-tight">
                      PDF al instante
                    </p>
                  </div>

                  <div className="ob-control bg-emerald-50/70 border border-emerald-200/80 p-2.5 sm:p-3.5 space-y-1">
                    <div className="ob-control w-8 h-8 bg-white border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <p className="text-[11px] sm:text-xs font-extrabold text-slate-900 leading-tight">
                      Control de abonos
                    </p>
                  </div>

                  <div className="ob-control bg-amber-50/70 border border-amber-200/80 p-2.5 sm:p-3.5 space-y-1">
                    <div className="ob-control w-8 h-8 bg-white border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                      <Send className="w-4 h-4" />
                    </div>
                    <p className="text-[11px] sm:text-xs font-extrabold text-slate-900 leading-tight">
                      Directo a WhatsApp
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="ob-control w-full sm:w-auto sm:min-w-[210px] inline-flex items-center justify-center gap-2 py-2.5 px-7 profab-btn-primary text-white text-sm font-extrabold cursor-pointer"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PANTALLA 1: INTRO "VAMOS A CONFIGURAR TU NEGOCIO EN 1 MINUTO"
               ================================================================= */}
            {step === 1 && (
              <div className="profab-card ob-card p-5 sm:p-8 text-center space-y-5">
                <div className="space-y-2.5 max-w-md mx-auto">
                  <div className="ob-card w-14 h-14 bg-violet-100 text-violet-800 flex items-center justify-center mx-auto">
                    <Store className="w-7 h-7" />
                  </div>

                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                    Vamos a configurar tu negocio en 1 minuto
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Dejarás todo listo de una sola vez en 6 pasos rapidísimos. Luego podrás editar
                    cualquier detalle cuando quieras.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-md mx-auto text-left">
                  {CONFIG_STEPS.map((item, idx) => (
                    <div
                      key={item.id}
                      className="ob-control flex items-center gap-2 px-3 py-2 bg-violet-50 border border-violet-200/80 text-xs font-bold text-violet-950"
                    >
                      <span className="ob-badge w-5 h-5 bg-violet-700 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{item.short}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="ob-control inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="ob-control inline-flex items-center gap-2 py-2.5 px-6 profab-btn-primary text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <span>¡Empezar ahora!</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PASO 1 (step 2): DATOS DEL NEGOCIO
               ================================================================= */}
            {step === 2 && (
              <div className="profab-card p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="ob-control w-9 h-9 bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
                      Datos de tu negocio
                    </h2>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Aparecerán en el encabezado de tus PDFs.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                      Nombre comercial del negocio *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={150}
                      value={form.nombre}
                      onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
                      placeholder="Ej. Refrigeración Méndez"
                      className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        WhatsApp / Tel.
                      </label>
                      <input
                        type="tel"
                        maxLength={25}
                        value={form.telefonoWhatsapp}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, telefonoWhatsapp: e.target.value }))
                        }
                        placeholder="+506 8888-7777"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Correo (opcional)
                      </label>
                      <input
                        type="email"
                        maxLength={254}
                        value={form.correo}
                        onChange={(e) => setForm((prev) => ({ ...prev, correo: e.target.value }))}
                        placeholder="info@negocio.com"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                      Dirección (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={255}
                      value={form.direccion}
                      onChange={(e) => setForm((prev) => ({ ...prev, direccion: e.target.value }))}
                      placeholder="Cantón, provincia, país"
                      className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Razón social
                      </label>
                      <input
                        type="text"
                        maxLength={150}
                        value={form.razonSocial}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, razonSocial: e.target.value }))
                        }
                        placeholder="Ej. DIPAU E.I.R.L"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Cédula jurídica
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={form.cedulaJuridica}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, cedulaJuridica: e.target.value }))
                        }
                        placeholder="3-105-919399"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 py-2.5 px-6 profab-btn-primary text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PASO 2 (step 3): PLANTILLA, CIRCULITOS DE COLOR Y COLUMNA CANTIDAD
               ================================================================= */}
            {step === 3 && (
              <div className="profab-card p-3.5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="ob-control w-8 h-8 bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                    <LayoutTemplate className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-xl font-extrabold text-slate-900 truncate leading-tight">
                      Plantilla y estilo
                    </h2>
                    <p className="text-[11px] text-slate-500 truncate">
                      Desliza para elegir y toca <strong>Ver PDF</strong> para previsualizar.
                    </p>
                  </div>
                </div>

                <TemplateCarousel
                  compact
                  value={form.plantillaPdf}
                  onChange={(plantillaPdf) => setForm((prev) => ({ ...prev, plantillaPdf }))}
                  negocio={form}
                  colorOverride={form.colorPrimario}
                  onPreviewPdf={handlePreviewTemplate}
                />

                {/* Circulitos de color + interruptor columna cantidad */}
                <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-violet-100">
                  <div className="ob-control bg-violet-50/40 border border-violet-200/80 px-3 py-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span className="uppercase tracking-wide">Color del PDF</span>
                      <span className="text-violet-900">{activeColorLabel}</span>
                    </div>
                    <div className="flex items-center justify-between sm:justify-start gap-2.5">
                      {COLOR_PRESETS.map((preset) => {
                        const active = form.colorPrimario === preset.value
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            title={preset.label}
                            aria-label={`Color ${preset.label}`}
                            onClick={() =>
                              setForm((prev) => ({ ...prev, colorPrimario: preset.value }))
                            }
                            className={`color-swatch-circle w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center border-2 transition cursor-pointer ${
                              active
                                ? 'border-violet-700 scale-110 ring-2 ring-violet-500/30'
                                : 'border-black/15 hover:scale-105'
                            }`}
                            style={{ backgroundColor: preset.hex }}
                          >
                            {active && (
                              <span className="color-swatch-circle w-2 h-2 bg-white shadow-xs" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="ob-control bg-violet-50/40 border border-violet-200/80 px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 leading-tight">
                        Columna cantidad y P. unitario
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                        Desglosa cantidad × precio en la tabla.
                      </p>
                    </div>
                    <YesNoToggle
                      ariaLabel="Mostrar columna cantidad y precio unitario"
                      value={tplConfig.mostrarPrecioUnitario}
                      onChange={(val) =>
                        setTplConfig((prev) => ({ ...prev, mostrarPrecioUnitario: val }))
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 py-2.5 px-6 profab-btn-primary text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PASO 3 (step 4): OPCIONES DE LA PLANTILLA
               ================================================================= */}
            {step === 4 && (
              <div className="profab-card p-4 sm:p-6 space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="ob-control w-9 h-9 bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-xl font-extrabold text-slate-900 truncate">
                      Opciones de {selectedTemplate.nombre}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Activa solo los campos que usa tu negocio.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {templateFields.map((field) => {
                    const active = isFieldActive(field.key)
                    const currentVal =
                      field.storage === 'form'
                        ? form[field.formKey] || ''
                        : tplConfig[field.configKey] || ''

                    const handleFieldChange = (val) => {
                      if (field.storage === 'form') {
                        setForm((prev) => ({ ...prev, [field.formKey]: val }))
                      } else {
                        setTplConfig((prev) => ({ ...prev, [field.configKey]: val }))
                      }
                    }

                    return (
                      <div
                        key={field.key}
                        className="ob-control border border-violet-200/80 bg-white p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                              {field.label}
                            </p>
                            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-snug">
                              {active ? field.hint : 'Oculto en tu PDF y al cotizar'}
                            </p>
                          </div>
                          <YesNoToggle
                            ariaLabel={`Mostrar ${field.label}`}
                            value={active}
                            onChange={(enabled) => setFieldActive(field.key, enabled)}
                          />
                        </div>

                        {active &&
                          (field.type === 'textarea' ? (
                            <textarea
                              rows={2}
                              maxLength={field.maxLength}
                              placeholder={field.placeholder}
                              value={currentVal}
                              onChange={(e) => handleFieldChange(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-violet-200/90 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                            />
                          ) : (
                            <input
                              type="text"
                              maxLength={field.maxLength}
                              placeholder={field.placeholder}
                              value={currentVal}
                              onChange={(e) => handleFieldChange(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-violet-200/90 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                            />
                          ))}
                      </div>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 py-2.5 px-6 profab-btn-primary text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PASO 4 (step 5): MONEDA, DOCUMENTO E IMPUESTO (JUNTOS EN 1 PÁGINA)
               ================================================================= */}
            {step === 5 && (
              <div className="profab-card p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="ob-control w-9 h-9 bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                    <Globe2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-xl font-extrabold text-slate-900 leading-tight">
                      Moneda, documento e impuesto
                    </h2>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Elige tu país, cómo llamas tus PDFs y el impuesto por defecto.
                    </p>
                  </div>
                </div>

                {/* País y moneda compacto */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600">
                    País y moneda
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {COUNTRY_PRESETS.map((preset) => {
                      const selected = form.pais === preset.pais && form.moneda === preset.moneda
                      return (
                        <button
                          key={`${preset.pais}-${preset.moneda}`}
                          type="button"
                          onClick={() => handleSelectCountry(preset)}
                          className={`flex items-center justify-between gap-1 px-2.5 py-1.5 border text-left transition cursor-pointer ${
                            selected
                              ? 'bg-violet-700 text-white border-violet-700'
                              : 'bg-white text-slate-800 border-violet-200/80 hover:border-violet-400 hover:bg-violet-50/50'
                          }`}
                        >
                          <span className="text-[11px] sm:text-xs font-bold truncate">
                            {preset.nombre}
                          </span>
                          <span
                            className={`font-mono-num text-[10px] font-extrabold px-1.5 py-0.5 shrink-0 ${
                              selected
                                ? 'bg-white/20 text-white'
                                : 'bg-violet-100/80 text-violet-900'
                            }`}
                          >
                            {preset.simbolo} {preset.moneda}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Nombre del documento compacto */}
                <div className="space-y-1.5 pt-2 border-t border-violet-100">
                  <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600">
                    ¿Cómo llamas tus documentos?
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TERMINOS_DOCUMENTO.map((item) => {
                      const selected = form.terminoDocumento === item.value
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, terminoDocumento: item.value }))
                          }
                          className={`px-2 py-2 border text-center transition cursor-pointer ${
                            selected
                              ? 'border-violet-700 bg-violet-700 text-white'
                              : 'border-violet-200/80 bg-white text-slate-800 hover:border-violet-400'
                          }`}
                        >
                          <span className="block text-xs font-extrabold truncate">
                            {item.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500">{selectedTerm.desc}</p>
                </div>

                {/* Impuesto y validez compacto */}
                <div className="ob-control bg-violet-50/50 border border-violet-200/80 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Coins className="w-4 h-4 text-violet-700 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 leading-tight">
                          Aplicar {form.impuestoNombre || 'IVA'} automáticamente
                        </p>
                        <p className="text-[10px] text-slate-500">Editable en cada cotización.</p>
                      </div>
                    </div>
                    <YesNoToggle
                      ariaLabel="Aplicar impuesto automáticamente"
                      value={form.aplicaImpuestoDefecto}
                      onChange={(val) =>
                        setForm((prev) => ({ ...prev, aplicaImpuestoDefecto: val }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Impuesto
                      </label>
                      <input
                        type="text"
                        value={form.impuestoNombre}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, impuestoNombre: e.target.value }))
                        }
                        placeholder="IVA"
                        className="w-full px-2.5 py-1.5 bg-white border border-violet-200/90 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Tasa (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={form.impuestoPorcentaje}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, impuestoPorcentaje: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-violet-200/90 text-xs sm:text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Validez (días)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={form.validezDiasDefecto}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, validezDiasDefecto: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-violet-200/90 text-xs sm:text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 py-2.5 px-6 profab-btn-primary text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PASO 5 (step 6): DATOS PARA RECIBIR PAGOS
               ================================================================= */}
            {step === 6 && (
              <div className="profab-card p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="ob-control w-9 h-9 bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
                      Datos para recibir pagos
                    </h2>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Opcional · Se imprimen en el bloque de pago de tus PDFs.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        SINPE Móvil
                      </label>
                      <input
                        type="tel"
                        value={payment.sinpe}
                        onChange={(e) => setPayment((prev) => ({ ...prev, sinpe: e.target.value }))}
                        placeholder="8888-1234"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Nombre SINPE
                      </label>
                      <input
                        type="text"
                        value={payment.sinpeName || ''}
                        onChange={(e) =>
                          setPayment((prev) => ({ ...prev, sinpeName: e.target.value }))
                        }
                        placeholder="Ej. Andrés Solís"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        Banco
                      </label>
                      <input
                        type="text"
                        value={payment.bank}
                        onChange={(e) => setPayment((prev) => ({ ...prev, bank: e.target.value }))}
                        placeholder="BAC / BCR / BN"
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                        IBAN / Cuenta
                      </label>
                      <input
                        type="text"
                        value={payment.account}
                        onChange={(e) =>
                          setPayment((prev) => ({ ...prev, account: e.target.value }))
                        }
                        placeholder="CR520150..."
                        className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                      Titular de la cuenta bancaria
                    </label>
                    <input
                      type="text"
                      value={payment.holder}
                      onChange={(e) =>
                        setPayment((prev) => ({ ...prev, holder: e.target.value }))
                      }
                      placeholder="Nombre o sociedad"
                      className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                      Cheque u otras instrucciones (opcional)
                    </label>
                    <textarea
                      rows={3}
                      value={payment.other}
                      onChange={(e) => setPayment((prev) => ({ ...prev, other: e.target.value }))}
                      placeholder="Ej. Favor elaborar cheque a nombre de..."
                      className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 py-2.5 px-6 profab-btn-primary text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                PASO 6 (step 7 — ÚLTIMO): LOGO Y CONFIRMACIÓN
               ================================================================= */}
            {step === 7 && (
              <form onSubmit={handleFinish} className="profab-card p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ob-control w-9 h-9 bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-xl font-extrabold text-slate-900 truncate">
                        ¡Último paso! Tu logo
                      </h2>
                      <p className="text-[11px] text-slate-500 truncate">
                        Sube tu logo y revisa cómo queda tu PDF real.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePreviewTemplate(form.plantillaPdf)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-900 text-[11px] font-bold transition cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver PDF</span>
                  </button>
                </div>

                {/* Logo */}
                <div className="ob-control border-2 border-dashed border-violet-300 bg-violet-50/40 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="ob-control w-15 h-15 bg-white border border-violet-200 flex items-center justify-center overflow-hidden p-1 shrink-0">
                      {form.logoUrl ? (
                        <img
                          src={form.logoUrl}
                          alt="Logo del negocio"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Upload className="w-5 h-5 text-violet-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                        Logo del negocio (opcional)
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-slate-500">
                        PNG, JPG o WebP · Máx. {MAX_LOGO_SIZE_MB} MB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <label
                      className={`ob-control inline-flex items-center gap-1.5 px-3.5 py-2 bg-violet-700 hover:bg-violet-800 text-[11px] font-bold text-white cursor-pointer transition ${
                        uploadingLogo ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      {uploadingLogo ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingLogo ? '...' : form.logoUrl ? 'Cambiar' : 'Subir'}</span>
                      <input
                        type="file"
                        disabled={uploadingLogo}
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {form.logoUrl && (
                      <button
                        type="button"
                        disabled={uploadingLogo}
                        onClick={handleLogoRemove}
                        aria-label="Quitar logo"
                        className="p-2 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Solo muestra Garantía aquí si la plantilla elegida no la mostró en el Paso 3 */}
                {!hasGarantiaInTemplate && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                      Descripción, condiciones o garantía por defecto
                    </label>
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={form.garantiaDefecto}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, garantiaDefecto: e.target.value }))
                      }
                      placeholder="Ej. Garantía de 90 días en mano de obra."
                      className="w-full px-3 py-2 bg-white border border-violet-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                )}

                {/* Resumen compacto */}
                <div className="ob-control bg-violet-50/40 border border-violet-200/80 p-3.5 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-900">
                    Resumen de tu configuración
                  </p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                    <div className="min-w-0">
                      <span className="text-slate-500">Negocio:</span>{' '}
                      <strong className="text-slate-900 truncate">{form.nombre || '—'}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500">Plantilla:</span>{' '}
                      <strong className="text-slate-900 truncate">{selectedTemplate.nombre}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500">Moneda:</span>{' '}
                      <strong className="text-slate-900">
                        {form.simboloMoneda} {form.moneda}
                      </strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500">Documento:</span>{' '}
                      <strong className="text-slate-900">{selectedTerm.label}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500">Impuesto:</span>{' '}
                      <strong className="text-slate-900">
                        {form.aplicaImpuestoDefecto
                          ? `${form.impuestoNombre || 'IVA'} ${form.impuestoPorcentaje}%`
                          : 'Desactivado'}
                      </strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500">Color PDF:</span>{' '}
                      <strong className="text-slate-900">{activeColorLabel}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white border border-violet-200 text-slate-700 hover:bg-violet-50 text-xs sm:text-sm font-bold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingLogo}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-6 profab-btn-primary disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Guardar y empezar</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
