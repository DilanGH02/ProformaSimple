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
  ShieldCheck,
} from 'lucide-react'
import Toast from '../components/Toast.jsx'
import PdfPreviewDialog from '../components/common/PdfPreviewDialog.jsx'
import NegocioCuentaTab from '../components/negocio/NegocioCuentaTab.jsx'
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
  { id: 'negocio', label: 'Negocio', mobileLabel: 'Negocio', icon: Store },
  { id: 'plantilla', label: 'Plantilla', mobileLabel: 'Plantilla', icon: LayoutTemplate },
  { id: 'documento', label: 'Documento', mobileLabel: 'Doc.', icon: SlidersHorizontal },
  { id: 'pagos', label: 'Pagos', mobileLabel: 'Pagos', icon: CreditCard },
  { id: 'cuenta', label: 'Cuenta', mobileLabel: 'Cuenta', icon: ShieldCheck },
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
    <div className="profab-business space-y-3.5 md:space-y-5 pt-11 md:pt-0 pb-20 md:pb-4">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <PdfPreviewDialog
        dialogRef={previewDialog}
        title="Vista previa con tus datos"
        previewUrl={previewUrl}
        onClose={() => setPreviewUrl('')}
      />

      <div className="hidden md:flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--salcot-text)] truncate">
            Mi Negocio
          </h1>
          <p className="text-sm text-[var(--salcot-text-muted)] truncate">
            Plantilla activa:{' '}
            <strong className="text-[var(--salcot-text)]">{selectedTemplate.nombre}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handlePreviewTemplate(form.plantillaPdf)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full salcot-btn-secondary text-sm font-bold cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[var(--salcot-text-2)]" />
            Ver ejemplo PDF
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full profab-btn-primary disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Guardando...' : 'Guardar todo'}</span>
          </button>
        </div>
      </div>

      {/* Tabs minimalistas estilo YouTube Studio + Twitch: fijos arriba en móvil, barra limpia en PC */}
      <div
        role="tablist"
        aria-label="Secciones de configuración"
        className="salcot-tab-bar fixed top-14 inset-x-0 z-30 md:static md:inset-auto md:rounded-2xl md:border md:border-[var(--salcot-border)] overflow-x-auto no-scrollbar"
      >
        <div className="grid grid-cols-5 w-full md:flex md:w-auto">
          {CONFIG_TABS.map(({ id, label, mobileLabel, icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className="salcot-tab-btn px-1 sm:px-3 md:px-5"
              >
                {createElement(icon, {
                  className: `w-4 h-4 shrink-0 hidden sm:inline-block ${
                    active ? 'text-[var(--salcot-accent-text)]' : ''
                  }`,
                  'aria-hidden': true,
                })}
                <span className="truncate md:hidden text-[12px]">{mobileLabel}</span>
                <span className="truncate hidden md:inline">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-3.5 md:space-y-4">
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
        {activeTab === 'cuenta' && <NegocioCuentaTab onToast={setToast} />}
      </form>

      {/* Barra de guardado móvil limpia justo sobre el nav inferior (oculta en Cuenta) */}
      {activeTab !== 'cuenta' && (
        <div
          className="md:hidden fixed bottom-[calc(3.85rem+max(0.5rem,env(safe-area-inset-bottom)))] inset-x-0 z-30 border-t border-[var(--salcot-border)] px-3.5 py-2"
          style={{
            background: 'var(--salcot-nav-bg)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
          }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePreviewTemplate(form.plantillaPdf)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl salcot-btn-secondary text-xs font-bold shrink-0 cursor-pointer"
              aria-label="Ver PDF de ejemplo"
            >
              <Eye className="w-4 h-4 text-[var(--salcot-text-2)]" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl profab-btn-primary disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : dirty ? (
                <Save className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{saving ? 'Guardando...' : 'Guardar todo'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
