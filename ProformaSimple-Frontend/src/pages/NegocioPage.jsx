import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Eye,
  LayoutTemplate,
  Loader2,
  Save,
  SlidersHorizontal,
  Store,
  Trash2,
  Users,
} from 'lucide-react'
import Toast from '../components/Toast.jsx'
import PdfPreviewDialog from '../components/common/PdfPreviewDialog.jsx'
import ModulosConfigCard from '../components/inventario/ModulosConfigCard.jsx'
import NegocioCuentaTab from '../components/negocio/NegocioCuentaTab.jsx'
import NegocioDocumentoTab from '../components/negocio/NegocioDocumentoTab.jsx'
import NegocioEquipoTab from '../components/negocio/NegocioEquipoTab.jsx'
import NegocioInfoTab from '../components/negocio/NegocioInfoTab.jsx'
import NegocioPagosTab from '../components/negocio/NegocioPagosTab.jsx'
import NegocioPlantillaTab from '../components/negocio/NegocioPlantillaTab.jsx'
import { MAX_LOGO_SIZE_BYTES, MAX_LOGO_SIZE_MB } from '../config/logo.js'
import { useAuth } from '../hooks/useAuth.js'
import {
  buildSampleQuoteForPreview,
  DEFAULT_TEMPLATE_ID,
  getSupportedFieldsForTemplate,
  getTemplateById,
} from '../services/pdf/templateMeta.js'
import { negocioApi } from '../services/profabApi.js'
import { formatPaymentDetails, parsePaymentDetails } from '../utils/paymentDetails.js'

const ALL_CONFIG_TABS = [
  { id: 'negocio', label: 'Negocio', mobileLabel: 'Negocio', icon: Store, adminOnly: true },
  { id: 'equipo', label: 'Equipo', mobileLabel: 'Equipo', icon: Users, adminOnly: false },
  { id: 'plantilla', label: 'Plantilla', mobileLabel: 'Plantilla', icon: LayoutTemplate, adminOnly: true },
  { id: 'documento', label: 'Documento', mobileLabel: 'Doc.', icon: SlidersHorizontal, adminOnly: true },
  { id: 'pagos', label: 'Pagos', mobileLabel: 'Pagos', icon: CreditCard, adminOnly: true },
]

function buildInitialForm(negocio) {
  return {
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
  }
}

function buildInitialTplConfig(negocio) {
  return {
    ordenCompraDefecto: negocio?.plantillaConfig?.ordenCompraDefecto || '',
    medioEnvioDefecto: negocio?.plantillaConfig?.medioEnvioDefecto || '',
    terminosDefecto: negocio?.plantillaConfig?.terminosDefecto || '',
    tiempoEntregaDefecto: negocio?.plantillaConfig?.tiempoEntregaDefecto || '',
    lugarEntregaDefecto: negocio?.plantillaConfig?.lugarEntregaDefecto || '',
    mostrarPrecioUnitario: negocio?.plantillaConfig?.mostrarPrecioUnitario !== false,
    camposActivos: { ...(negocio?.plantillaConfig?.camposActivos || {}) },
  }
}

export default function NegocioPage() {
  const {
    negocio,
    usuario,
    rol,
    misNegocios = [],
    suscripcion,
    esAdminODueno,
    setSession,
    updateNegocioState,
  } = useAuth()
  const { hash } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const visibleTabs = useMemo(
    () => ALL_CONFIG_TABS.filter((t) => !t.adminOnly || esAdminODueno),
    [esAdminODueno],
  )

  const requestedTab = searchParams.get('tab')
  const isCuentaView = requestedTab === 'cuenta'
  const defaultTab = esAdminODueno ? 'negocio' : 'equipo'
  const [selectedTab, setSelectedTab] = useState(() =>
    requestedTab && visibleTabs.some((t) => t.id === requestedTab) ? requestedTab : defaultTab,
  )
  const activeTab = isCuentaView
    ? 'cuenta'
    : requestedTab && visibleTabs.some((t) => t.id === requestedTab)
      ? requestedTab
      : visibleTabs.some((t) => t.id === selectedTab)
        ? selectedTab
        : defaultTab

  const [form, setForm] = useState(() => buildInitialForm(negocio))
  const [tplConfig, setTplConfig] = useState(() => buildInitialTplConfig(negocio))
  const [payment, setPayment] = useState(() => parsePaymentDetails(negocio?.datosPago))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [toast, setToast] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const previewDialog = useRef(null)
  const [showDeleteBizModal, setShowDeleteBizModal] = useState(false)
  const [deleteBizPassword, setDeleteBizPassword] = useState('')
  const [deleteBizConfirm, setDeleteBizConfirm] = useState('')
  const [deleteBizError, setDeleteBizError] = useState('')
  const [deletingBiz, setDeletingBiz] = useState(false)

  const tieneContrasena = Boolean(usuario?.tieneContrasena)
  const canDeleteCurrentBiz =
    rol === 'DUENO' && Array.isArray(misNegocios) && misNegocios.length > 1

  const handleConfirmDeleteBiz = async (e) => {
    e.preventDefault()
    setDeleteBizError('')

    if (tieneContrasena) {
      if (!deleteBizPassword) {
        setDeleteBizError('Ingresa tu contraseña para confirmar.')
        return
      }
    } else if (deleteBizConfirm.trim().toUpperCase() !== 'ELIMINAR') {
      setDeleteBizError('Escribe ELIMINAR para confirmar.')
      return
    }

    setDeletingBiz(true)
    try {
      const nextSession = await negocioApi.eliminar(
        tieneContrasena
          ? { contrasena: deleteBizPassword }
          : { confirmacion: deleteBizConfirm.trim().toUpperCase() },
      )
      setSession(nextSession)
      if (nextSession?.negocio) {
        setForm(buildInitialForm(nextSession.negocio))
        setTplConfig(buildInitialTplConfig(nextSession.negocio))
        setPayment(parsePaymentDetails(nextSession.negocio?.datosPago))
        setDirty(false)
      }
      setShowDeleteBizModal(false)
      setToast({
        type: 'success',
        message: 'Negocio eliminado. Cambiamos automáticamente a tu negocio activo.',
      })
    } catch (err) {
      setDeleteBizError(err?.message || 'No se pudo eliminar el negocio.')
    } finally {
      setDeletingBiz(false)
    }
  }

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const handleTabChange = (tabId) => {
    setSelectedTab(tabId)
    if (searchParams.get('tab')) {
      setSearchParams({}, { replace: true })
    }
  }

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
      setToast({ type: 'success', message: 'Logo actualizado correctamente.' })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo subir el logo. Inténtalo de nuevo.',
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
      const { buildCotizacionPdf, prepareNegocioForPdf } = await import('../services/pdfService.js')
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
    if (!esAdminODueno) return
    if (!form.nombre.trim()) {
      handleTabChange('negocio')
      setToast({ type: 'error', message: 'El nombre comercial del negocio es obligatorio.' })
      return
    }
    const datosPago = formatPaymentDetails(payment)
    if (Array.from(datosPago).length > 2000) {
      handleTabChange('pagos')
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
  const showSaveControls =
    esAdminODueno && activeTab !== 'cuenta' && activeTab !== 'equipo'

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
            {esAdminODueno ? 'Mi Negocio' : 'Equipo y Cuenta'}
          </h1>
          <p className="text-sm text-[var(--salcot-text-muted)] truncate">
            {esAdminODueno ? (
              <>
                Plantilla activa:{' '}
                <strong className="text-[var(--salcot-text)]">{selectedTemplate.nombre}</strong>
              </>
            ) : (
              <>
                Negocio activo:{' '}
                <strong className="text-[var(--salcot-text)]">{negocio?.nombre}</strong>
              </>
            )}
          </p>
        </div>

        {showSaveControls && (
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
        )}
      </div>

      {/* Barra de pestañas (oculta en la vista directa de Configurar cuenta) */}
      {!isCuentaView && (
        <div
          role="tablist"
          aria-label="Secciones de configuración"
          className="salcot-tab-bar fixed top-14 inset-x-0 z-30 md:static md:inset-auto md:rounded-2xl md:border md:border-[var(--salcot-border)] overflow-x-auto no-scrollbar"
        >
          <div
            className={`grid w-full md:flex md:w-auto ${
              visibleTabs.length === 1 ? 'grid-cols-1' : 'grid-cols-5'
            }`}
          >
            {visibleTabs.map(({ id, label, mobileLabel, icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(id)}
                  className="salcot-tab-btn px-1 sm:px-3 md:px-5"
                >
                  {createElement(icon, {
                    className: `w-4 h-4 shrink-0 hidden sm:inline-block ${
                      active ? 'text-[var(--salcot-accent-text)]' : ''
                    }`,
                    'aria-hidden': true,
                  })}
                  <span className="truncate md:hidden text-[11px]">{mobileLabel}</span>
                  <span className="truncate hidden md:inline">{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-3.5 md:space-y-4">
        {activeTab === 'negocio' && esAdminODueno && (
          <>
            <NegocioInfoTab
              form={form}
              patchForm={patchForm}
              onSelectCountry={handleSelectCountry}
              onLogoUpload={handleLogoUpload}
              onLogoRemove={handleLogoRemove}
              uploadingLogo={uploadingLogo}
            />
            <ModulosConfigCard />
            {rol === 'DUENO' && (
              <section className="profab-card p-4 sm:p-6 space-y-3 border-rose-500/25">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
                    Eliminar negocio
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
                  Elimina permanentemente <strong className="text-[var(--salcot-text)]">{negocio?.nombre}</strong> junto con sus cotizaciones, clientes, catálogo, equipos e invitaciones. No se puede deshacer.
                </p>
                {!canDeleteCurrentBiz && (
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    No puedes eliminar tu único negocio activo. Crea otro negocio primero si deseas borrar este.
                  </p>
                )}
                <button
                  type="button"
                  disabled={!canDeleteCurrentBiz}
                  onClick={() => {
                    setDeleteBizPassword('')
                    setDeleteBizConfirm('')
                    setDeleteBizError('')
                    setShowDeleteBizModal(true)
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/18 disabled:opacity-45 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-bold transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar este negocio</span>
                </button>
              </section>
            )}
          </>
        )}
        {activeTab === 'equipo' && <NegocioEquipoTab onToast={setToast} />}
        {activeTab === 'plantilla' && esAdminODueno && (
          <NegocioPlantillaTab
            form={form}
            tplConfig={tplConfig}
            patchForm={patchForm}
            patchTplConfig={patchTplConfig}
            onPreviewTemplate={handlePreviewTemplate}
          />
        )}
        {activeTab === 'documento' && esAdminODueno && (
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
            onGoToTemplates={() => handleTabChange('plantilla')}
          />
        )}
        {activeTab === 'pagos' && esAdminODueno && (
          <NegocioPagosTab payment={payment} patchPayment={patchPayment} />
        )}
        {activeTab === 'cuenta' && <NegocioCuentaTab onToast={setToast} />}
      </form>

      {showSaveControls && (
        <div
          className="md:hidden fixed bottom-[calc(3.85rem+max(0.5rem,env(safe-area-inset-bottom)))] inset-x-0 z-30 border-t border-[var(--salcot-border)] px-3.5 py-2"
          style={{
            background: 'var(--salcot-nav-bg)',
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

      {showDeleteBizModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-biz-title"
          onClick={() => !deletingBiz && setShowDeleteBizModal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleConfirmDeleteBiz}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

            <div className="space-y-1.5">
              <h3
                id="delete-biz-title"
                className="text-lg font-extrabold text-[var(--salcot-text)]"
              >
                ¿Eliminar "{negocio?.nombre}"?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
                Se borrarán todas las cotizaciones, clientes, catálogo, equipos QR y miembros de este negocio.{' '}
                {tieneContrasena
                  ? 'Ingresa tu contraseña actual para confirmar.'
                  : 'Escribe ELIMINAR para confirmar.'}
              </p>
            </div>

            {deleteBizError && (
              <div className="rounded-xl bg-rose-500/12 border border-rose-500/25 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {deleteBizError}
              </div>
            )}

            <div className="salcot-group">
              {tieneContrasena ? (
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Tu contraseña</span>
                  <input
                    type="password"
                    required
                    value={deleteBizPassword}
                    onChange={(e) => setDeleteBizPassword(e.target.value)}
                    placeholder="••••••••"
                    className="salcot-cell-input"
                  />
                </label>
              ) : (
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Escribe ELIMINAR</span>
                  <input
                    type="text"
                    required
                    value={deleteBizConfirm}
                    onChange={(e) => setDeleteBizConfirm(e.target.value)}
                    placeholder="ELIMINAR"
                    className="salcot-cell-input uppercase"
                  />
                </label>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deletingBiz}
                onClick={() => setShowDeleteBizModal(false)}
                className="px-4 py-2 rounded-xl salcot-btn-secondary text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={deletingBiz}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {deletingBiz && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Eliminar negocio</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
