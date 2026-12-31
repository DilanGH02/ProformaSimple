import { useMemo, useState } from 'react'
import { Loader2, Plus, Save, X } from 'lucide-react'
import {
  EQUIPO_CATEGORIAS,
  ESTADOS_OPERATIVOS,
  PROPIEDAD_OPCIONES,
  getPrefixForCategory,
  normalizePropiedadValue,
} from '../../data/inventarioDemo.js'

function oneYearLater() {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

export default function EquipoFormModal({
  open,
  equipo = null,
  existingCategories = [],
  nextNumber = 1,
  defaultCategory = 'EQUIPO',
  busy = false,
  onClose,
  onSave,
  onCreate,
}) {
  const isEdit = Boolean(equipo?.id)

  const categoryOptions = useMemo(() => {
    const map = new Map()
    for (const c of EQUIPO_CATEGORIAS) {
      map.set(c.id.toUpperCase(), { id: c.id, label: c.label, defaultTrackExpiry: c.defaultTrackExpiry })
    }
    for (const raw of existingCategories) {
      const clean = String(raw || '').trim()
      if (!clean) continue
      const key = clean.toUpperCase()
      if (!map.has(key)) {
        map.set(key, { id: clean, label: clean, defaultTrackExpiry: false })
      }
    }
    return Array.from(map.values())
  }, [existingCategories])

  const initialCat = equipo?.categoria || defaultCategory || 'EQUIPO'
  const isKnownInitialCat = categoryOptions.some(
    (c) => c.id.toUpperCase() === String(initialCat).toUpperCase(),
  )

  const [categoriaSelect, setCategoriaSelect] = useState(
    isKnownInitialCat ? initialCat : 'EQUIPO',
  )
  const [customCategoryMode, setCustomCategoryMode] = useState(!isKnownInitialCat)
  const [customCategoryText, setCustomCategoryText] = useState(
    isKnownInitialCat ? '' : initialCat,
  )

  const [codigoQr, setCodigoQr] = useState(equipo?.codigoQr || '')
  const [estadoOperativo, setEstadoOperativo] = useState(equipo?.estadoOperativo || 'EN_BODEGA')
  const [nombre, setNombre] = useState(equipo?.nombre || '')
  const [marca, setMarca] = useState(equipo?.marca || '')
  const [capacidad, setCapacidad] = useState(equipo?.capacidad || '')
  const [clienteNombre, setClienteNombre] = useState(equipo?.clienteNombre || '')
  const [clienteTelefono, setClienteTelefono] = useState(equipo?.clienteTelefono || '')
  const [ubicacion, setUbicacion] = useState(equipo?.ubicacion || '')
  const [serie, setSerie] = useState(equipo?.serie || '')
  const [numeroPlaca, setNumeroPlaca] = useState(equipo?.numeroPlaca || '')
  const [fechaFabricacion, setFechaFabricacion] = useState(equipo?.fechaFabricacion || '')
  const [propiedad, setPropiedad] = useState(normalizePropiedadValue(equipo?.propiedad))
  const [controlaVencimiento, setControlaVencimiento] = useState(() => {
    if (equipo) return Boolean(equipo.controlaVencimiento || equipo.proximoVencimiento)
    return EQUIPO_CATEGORIAS.find((c) => c.id === initialCat)?.defaultTrackExpiry ?? false
  })
  const [proximoVencimiento, setProximoVencimiento] = useState(
    equipo?.proximoVencimiento || (equipo ? '' : oneYearLater()),
  )
  const [proximaAccion, setProximaAccion] = useState(equipo?.proximaAccion || '')
  const [pruebaHidrostatica, setPruebaHidrostatica] = useState(equipo?.pruebaHidrostatica || '')

  if (!open) return null

  const activeCategory = customCategoryMode
    ? customCategoryText.trim() || 'EQUIPO'
    : categoriaSelect
  const autoPreviewCode = `${getPrefixForCategory(activeCategory)}-${String(nextNumber).padStart(3, '0')}`
  const displayCode = codigoQr.trim().toUpperCase() || autoPreviewCode
  const requiereCliente = estadoOperativo === 'EN_CLIENTE' || estadoOperativo === 'EN_PRESTAMO'

  const handleSelectCat = (val) => {
    if (val === '__CUSTOM__') {
      setCustomCategoryMode(true)
      return
    }
    setCustomCategoryMode(false)
    setCategoriaSelect(val)
    if (!isEdit) {
      const found = categoryOptions.find((c) => c.id === val)
      if (found) setControlaVencimiento(found.defaultTrackExpiry)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!nombre.trim()) return
    if (requiereCliente && !clienteNombre.trim()) return

    const trimmedCode = codigoQr.trim().toUpperCase()
    const payload = {
      categoria: activeCategory,
      ...(trimmedCode ? { codigoQr: trimmedCode } : {}),
      nombre: nombre.trim(),
      marca: marca.trim() || undefined,
      capacidad: capacidad.trim() || undefined,
      serie: serie.trim() || undefined,
      numeroPlaca: numeroPlaca.trim() || undefined,
      fechaFabricacion: fechaFabricacion || undefined,
      estadoOperativo,
      clienteNombre: estadoOperativo === 'EN_BODEGA' ? undefined : clienteNombre.trim() || undefined,
      clienteTelefono:
        estadoOperativo === 'EN_BODEGA' ? undefined : clienteTelefono.trim() || undefined,
      ubicacion:
        ubicacion.trim() || (estadoOperativo === 'EN_BODEGA' ? 'Bodega principal' : undefined),
      propiedad,
      controlaVencimiento,
      proximoVencimiento: controlaVencimiento && proximoVencimiento ? proximoVencimiento : undefined,
      proximaAccion: controlaVencimiento && proximaAccion.trim() ? proximaAccion.trim() : undefined,
      pruebaHidrostatica: pruebaHidrostatica || undefined,
    }

    if (onSave) {
      await onSave(payload)
    } else if (onCreate) {
      await onCreate(payload)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipo-form-title"
      onClick={() => !busy && onClose()}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-2xl"
      >
        <div className="shrink-0 px-5 pt-4 pb-3 sm:px-6 sm:pt-5 border-b border-[var(--salcot-border)] bg-[var(--salcot-surface)]">
          <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="equipo-form-title" className="text-lg font-extrabold text-[var(--salcot-text)]">
                {isEdit ? 'Editar unidad QR' : 'Nueva unidad con QR'}
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Código QR:{' '}
                <strong className="font-mono-num text-[var(--salcot-text)]">{displayCode}</strong>
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              aria-label="Cerrar"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5">
          {/* Categoría + Código QR en una fila limpia de 2 columnas */}
          <div className="salcot-group">
            <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
              <div className="salcot-cell">
                <span className="salcot-cell-label">Tipo o categoría</span>
                {customCategoryMode ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      required
                      value={customCategoryText}
                      onChange={(e) => setCustomCategoryText(e.target.value)}
                      placeholder="Ej. Planta, Bomba..."
                      className="salcot-cell-input min-w-0 flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCustomCategoryMode(false)
                        setCustomCategoryText('')
                      }}
                      title="Volver a la lista"
                      className="p-1 rounded text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={categoriaSelect}
                    onChange={(e) => handleSelectCat(e.target.value)}
                    className="salcot-cell-input"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Otra (escribir)...</option>
                  </select>
                )}
              </div>

              <label className="salcot-cell">
                <span className="salcot-cell-label">Código QR (opcional)</span>
                <input
                  type="text"
                  value={codigoQr}
                  onChange={(e) => setCodigoQr(e.target.value)}
                  placeholder={`Auto: ${autoPreviewCode}`}
                  className="salcot-cell-input font-mono-num uppercase"
                />
              </label>
            </div>

            <label className="salcot-cell salcot-group-row">
              <span className="salcot-cell-label">Nombre o modelo *</span>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Extintor PQS 10 lb, Laptop Dell, Aire Inverter..."
                className="salcot-cell-input"
              />
            </label>
            <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
              <label className="salcot-cell">
                <span className="salcot-cell-label">Marca</span>
                <input
                  type="text"
                  value={marca}
                  onChange={(e) => setMarca(e.target.value)}
                  className="salcot-cell-input"
                />
              </label>
              <label className="salcot-cell">
                <span className="salcot-cell-label">Especificación / Capacidad</span>
                <input
                  type="text"
                  value={capacidad}
                  onChange={(e) => setCapacidad(e.target.value)}
                  placeholder="Ej. 10 lb, 18000 BTU, 5000W"
                  className="salcot-cell-input"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
              <label className="salcot-cell">
                <span className="salcot-cell-label">Estado actual</span>
                <select
                  value={estadoOperativo}
                  onChange={(e) => setEstadoOperativo(e.target.value)}
                  className="salcot-cell-input"
                >
                  {ESTADOS_OPERATIVOS.filter((s) => isEdit || s.id !== 'BAJA').map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="salcot-cell">
                <span className="salcot-cell-label">¿De quién es el equipo?</span>
                <select
                  value={propiedad}
                  onChange={(e) => setPropiedad(e.target.value)}
                  className="salcot-cell-input"
                >
                  {PROPIEDAD_OPCIONES.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {estadoOperativo !== 'EN_BODEGA' && (
              <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">
                    Cliente {requiereCliente ? '*' : ''}
                  </span>
                  <input
                    type="text"
                    required={requiereCliente}
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">WhatsApp cliente</span>
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder="+506 8888-8888"
                    className="salcot-cell-input font-mono-num"
                  />
                </label>
              </div>
            )}
            <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
              <label className="salcot-cell">
                <span className="salcot-cell-label">Ubicación</span>
                <input
                  type="text"
                  value={ubicacion}
                  onChange={(e) => setUbicacion(e.target.value)}
                  className="salcot-cell-input"
                />
              </label>
              <label className="salcot-cell">
                <span className="salcot-cell-label">N.º de serie</span>
                <input
                  type="text"
                  value={serie}
                  onChange={(e) => setSerie(e.target.value)}
                  className="salcot-cell-input font-mono-num"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)]">
              <label className="salcot-cell">
                <span className="salcot-cell-label">N.º de placa (opcional)</span>
                <input
                  type="text"
                  value={numeroPlaca}
                  onChange={(e) => setNumeroPlaca(e.target.value)}
                  placeholder="Ej. PL-104"
                  className="salcot-cell-input font-mono-num"
                />
              </label>
              <label className="salcot-cell">
                <span className="salcot-cell-label">Fecha fabricación</span>
                <input
                  type="date"
                  value={fechaFabricacion}
                  onChange={(e) => setFechaFabricacion(e.target.value)}
                  className="salcot-cell-input"
                />
              </label>
            </div>
          </div>

          {/* Control de próximo mantenimiento / vencimiento / devolución */}
          <div className="rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/50 p-3 space-y-2.5">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-extrabold text-[var(--salcot-text)]">
                  Programar próximo mantenimiento o vencimiento
                </p>
                <p className="text-[11px] text-[var(--salcot-text-muted)]">
                  Actívalo si este equipo requiere revisión periódica, recarga o devolución
                </p>
              </div>
              <input
                type="checkbox"
                checked={controlaVencimiento}
                onChange={(e) => setControlaVencimiento(e.target.checked)}
                className="w-4 h-4 accent-[var(--salcot-accent)] cursor-pointer"
              />
            </label>

            {controlaVencimiento && (
              <div className="salcot-group">
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
                  <label className="salcot-cell">
                    <span className="salcot-cell-label">
                      {estadoOperativo === 'EN_PRESTAMO'
                        ? 'Fecha de devolución'
                        : 'Próximo servicio / vencimiento'}
                    </span>
                    <input
                      type="date"
                      value={proximoVencimiento}
                      onChange={(e) => setProximoVencimiento(e.target.value)}
                      className="salcot-cell-input"
                    />
                  </label>
                  <label className="salcot-cell">
                    <span className="salcot-cell-label">Prueba hidrostática (opcional)</span>
                    <input
                      type="date"
                      value={pruebaHidrostatica}
                      onChange={(e) => setPruebaHidrostatica(e.target.value)}
                      className="salcot-cell-input"
                    />
                  </label>
                </div>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">¿Qué corresponde hacer? (opcional)</span>
                  <input
                    type="text"
                    value={proximaAccion}
                    onChange={(e) => setProximaAccion(e.target.value)}
                    placeholder="Ej. Recarga anual, Limpieza de filtros, Cambio de aceite..."
                    className="salcot-cell-input"
                  />
                </label>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl profab-btn-primary text-white text-sm font-extrabold cursor-pointer disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isEdit ? (
              <Save className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>
              {busy
                ? 'Guardando...'
                : isEdit
                  ? 'Guardar cambios de la unidad'
                  : 'Crear unidad y generar QR'}
            </span>
          </button>
        </form>
      </div>
    </div>
  )
}
