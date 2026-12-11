import { createElement, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  Save,
  Store,
  CreditCard,
  SlidersHorizontal,
  Loader2,
  LayoutTemplate,
  Eye,
  CheckCircle2,
} from 'lucide-react'
import Toast from '../components/Toast.jsx'
import PdfPreviewDialog from '../components/common/PdfPreviewDialog.jsx'
import NegocioDocumentoTab from '../components/negocio/NegocioDocumentoTab.jsx'
import NegocioInfoTab from '../components/negocio/NegocioInfoTab.jsx'
import NegocioPagosTab from '../components/negocio/NegocioPagosTab.jsx'
import NegocioPlantillaTab from '../components/negocio/NegocioPlantillaTab.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { MAX_LOGO_SIZE_BYTES, MAX_LOGO_SIZE_MB } from '../config/logo.js'
import {
  buildCotizacionPdf,
  buildSampleQuoteForPreview,
  getSupportedFieldsForTemplate,
  getTemplateById,
  prepareNegocioForPdf,
} from '../services/pdfService.js'
import { DEFAULT_TEMPLATE_ID } from '../services/pdf/registry.js'
import { formatPaymentDetails, parsePaymentDetails } from '../utils/paymentDetails.js'
import { negocioApi } from '../services/profabApi.js'

const CONFIG_TABS = [
  { id: 'negocio', label: 'Negocio', icon: Store },
  { id: 'plantilla', label: 'Plantilla', icon: LayoutTemplate },
  { id: 'documento', label: 'Documento', icon: SlidersHorizontal },
  { id: 'pagos', label: 'Pagos', icon: CreditCard },
]

export default function NegocioPage() {
  const { negocio, suscripcion, updateNegocioState } = useAuth()
  const { hash } = useLocation()

  const [activeTab, setActiveTab] = useState('negocio')
  const [form, setForm] = useState(() => ({
    nombre: negocio?.nombre || '',
    razonSocial: negocio?.razonSocial || '',
    cedulaJuridica: negocio?.cedulaJuridica || '',
    telefonoWhatsapp: negocio?.telefonoWhatsapp || '',
    correo: negocio?.correo || '',
    direccion: negocio?.direccion || '',
    pais: negocio?.pais || 'CR',
    moneda: negocio?.moneda || 'CRC',
    simboloMoneda: negocio?.simboloMoneda || '₡',
    terminoDocumento: negocio?.terminoDocumento || 'PROFORMA',
    impuestoNombre: negocio?.impuestoNombre || 'IVA',
    impuestoPorcentaje: negocio?.impuestoPorcentaje ?? 13,
    aplicaImpuestoDefecto: Boolean(negocio?.aplicaImpuestoDefecto),
    logoUrl: negocio?.logoUrl || '',
    garantiaDefecto: negocio?.garantiaDefecto || '',
    vendedorDefecto: negocio?.vendedorDefecto || '',
    notaLegalDefecto: negocio?.notaLegalDefecto || '',
    plantillaPdf: negocio?.plantillaPdf || DEFAULT_TEMPLATE_ID,
    colorPrimario: negocio?.colorPrimario || '',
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
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [toast, setToast] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const previewDialog = useRef(null)

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const patchForm = (updater) => {
    setDirty(true)
    setForm(updater)
  }

  const patchTplConfig = (updater) => {
    setDirty(true)
    setTplConfig(updater)
  }

  const patchPayment = (updater) => {
    setDirty(true)
    setPayment(updater)
  }

  const isFieldActive = (fieldKey) => {
    const map = tplConfig.camposActivos || {}
    return fieldKey in map ? Boolean(map[fieldKey]) : true
  }

  const setFieldActive = (fieldKey, enabled) => {
    patchTplConfig((prev) => ({
      ...prev,
      camposActivos: { ...(prev.camposActivos || {}), [fieldKey]: enabled },
    }))
  }

  const handleSelectCountry = (preset) => {
    patchForm((prev) => ({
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
      setToast({
        type: 'error',
        message: `El logo debe pesar como máximo ${MAX_LOGO_SIZE_MB} MB.`,
      })
      return
    }
    setUploadingLogo(true)
    try {
      const updated = await negocioApi.subirLogo(file)
      setForm((prev) => ({ ...prev, logoUrl: updated.logoUrl || '' }))
      updateNegocioState(updated, true)
      setToast({ type: 'success', message: 'Logo subido a Cloudflare R2 correctamente.' })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo subir el logo a Cloudflare R2.',
      })
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleLogoRemove = async () => {
    setUploadingLogo(true)
    try {
      const updated = await negocioApi.eliminarLogo()
      setForm((prev) => ({ ...prev, logoUrl: '' }))
      updateNegocioState(updated, true)
      setToast({ type: 'success', message: 'Logo eliminado.' })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo eliminar el logo.',
      })
    } finally {
      setUploadingLogo(false)
    }
  }

  const handlePreviewTemplate = async (templateId = form.plantillaPdf) => {
    try {
      const draftNegocio = await prepareNegocioForPdf({
        ...negocio,
        ...form,
        datosPago: formatPaymentDetails(payment),
        plantillaPdf: templateId,
        plantillaConfig: tplConfig,
      })
      const sampleQuote = buildSampleQuoteForPreview(draftNegocio)
      const { doc } = buildCotizacionPdf(sampleQuote, draftNegocio, suscripcion, { templateId })
      const blob = doc.output('blob')
      previewDialog.current?.showModal()
      setPreviewUrl(URL.createObjectURL(blob))
    } catch {
      setToast({ type: 'error', message: 'No se pudo generar la vista previa de la plantilla.' })
    }
  }

  const handleSave = async (e) => {
    e?.preventDefault()
    if (!form.nombre.trim()) {
      setActiveTab('negocio')
      setToast({ type: 'error', message: 'El nombre comercial del negocio es obligatorio.' })
      return
    }
    const datosPago = formatPaymentDetails(payment)
    if (Array.from(datosPago).length > 2000) {
      setActiveTab('pagos')
      setToast({
        type: 'error',
        message: 'Los datos de pago deben tener como máximo 2000 caracteres.',
      })
      return
    }
    setSaving(true)
    try {
      const updated = await negocioApi.actualizar({
        ...form,
        nombre: form.nombre.trim(),
        razonSocial: form.razonSocial.trim(),
        cedulaJuridica: form.cedulaJuridica.trim(),
        correo: form.correo.trim(),
        direccion: form.direccion.trim(),
        vendedorDefecto: form.vendedorDefecto.trim(),
        notaLegalDefecto: form.notaLegalDefecto.trim(),
        datosPago,
        plantillaConfig: tplConfig,
        impuestoPorcentaje: Number(form.impuestoPorcentaje || 0),
        validezDiasDefecto: Number(form.validezDiasDefecto || 15),
      })
      updateNegocioState(updated, true)
      setDirty(false)
      setToast({ type: 'success', message: 'Cambios guardados correctamente.' })
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'No se pudo actualizar.' })
    } finally {
      setSaving(false)
    }
  }

  if (hash === '#plan') return <Navigate to="/suscripcion" replace />

  const selectedTemplate = getTemplateById(form.plantillaPdf)
  const templateFields = getSupportedFieldsForTemplate(form.plantillaPdf)

  return (
    <div className="profab-business space-y-3.5 md:space-y-5 pt-14 md:pt-0 pb-20 md:pb-4">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <PdfPreviewDialog
        dialogRef={previewDialog}
        title="Vista previa con tus datos"
        previewUrl={previewUrl}
        onClose={() => setPreviewUrl('')}
      />

      <div className="hidden md:flex sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-violet-100 text-[#65218d] flex items-center justify-center shrink-0">
            <Store aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-[#131025] truncate">
              Mi Negocio
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 truncate">
              Plantilla activa:{' '}
              <strong className="text-violet-900">{selectedTemplate.nombre}</strong>
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handlePreviewTemplate(form.plantillaPdf)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-violet-50 border border-violet-300 text-violet-900 text-sm font-bold transition cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Ver ejemplo PDF
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{dirty ? 'Guardar cambios' : 'Guardado'}</span>
          </button>
        </div>
      </div>

      {/* En móvil (< md) queda fijo arriba debajo del topbar para estar SIEMPRE visible al hacer scroll; en PC (>= md) va debajo del título */}
      <div
        role="tablist"
        aria-label="Secciones de configuración"
        className="fixed top-14 inset-x-0 z-30 md:static md:inset-auto bg-white md:bg-transparent border-b border-violet-200 md:border-b-0"
      >
        <div className="grid grid-cols-4 gap-0 md:gap-1 p-0 md:p-1 bg-white md:border md:border-violet-200/90">
          {CONFIG_TABS.map(({ id, label, icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-1.5 sm:px-2 text-[11px] sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-[#6d28d9] to-[#4c1d95] text-white'
                    : 'text-slate-600 hover:bg-violet-50 hover:text-violet-900'
                }`}
              >
                {createElement(icon, { className: 'w-4 h-4 shrink-0', 'aria-hidden': true })}
                <span className="truncate">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-3 md:space-y-4">
        {activeTab === 'negocio' && (
          <NegocioInfoTab
            form={form}
            patchForm={patchForm}
            onSelectCountry={handleSelectCountry}
            onLogoUpload={handleLogoUpload}
            onLogoRemove={handleLogoRemove}
            uploadingLogo={uploadingLogo}
          />
        )}
        {activeTab === 'plantilla' && (
          <NegocioPlantillaTab
            form={form}
            tplConfig={tplConfig}
            patchForm={patchForm}
            patchTplConfig={patchTplConfig}
            onPreviewTemplate={handlePreviewTemplate}
          />
        )}
        {activeTab === 'documento' && (
          <NegocioDocumentoTab
            form={form}
            tplConfig={tplConfig}
            negocio={negocio}
            selectedTemplate={selectedTemplate}
            templateFields={templateFields}
            isFieldActive={isFieldActive}
            setFieldActive={setFieldActive}
            patchForm={patchForm}
            patchTplConfig={patchTplConfig}
            onGoToTemplates={() => setActiveTab('plantilla')}
          />
        )}
        {activeTab === 'pagos' && (
          <NegocioPagosTab payment={payment} patchPayment={patchPayment} />
        )}
      </form>

      {/* Barra de guardado móvil acoplada de borde a borde justo sobre el nav inferior */}
      <div className="md:hidden fixed bottom-[calc(3.6rem+max(0.65rem,env(safe-area-inset-bottom)))] inset-x-0 z-30 bg-white border-t border-violet-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handlePreviewTemplate(form.plantillaPdf)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-violet-50 text-violet-900 border border-violet-300 text-xs font-bold shrink-0 cursor-pointer"
            aria-label="Ver PDF de ejemplo"
          >
            <Eye className="w-4 h-4" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : dirty ? (
              <Save className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{saving ? 'Guardando...' : dirty ? 'Guardar cambios' : 'Todo guardado'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
