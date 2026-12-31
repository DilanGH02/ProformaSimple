import { useState } from 'react'
import { Boxes, Loader2, Plus, Save, Wrench, X } from 'lucide-react'
import { PRODUCTO_UNIDADES } from '../../data/inventarioDemo.js'

export default function ProductoFormModal({
  open,
  nextNumber = 1,
  initialItem = null,
  existingCategories = [],
  simbolo = '₡',
  busy = false,
  onClose,
  onSubmitItem,
}) {
  const isEditing = Boolean(initialItem?.id)

  const [tipo, setTipo] = useState(() => initialItem?.tipo || 'PRODUCTO')
  const [nombre, setNombre] = useState(() => initialItem?.nombre || '')
  const [categoria, setCategoria] = useState(() => initialItem?.categoria || '')
  const [sku, setSku] = useState(() => initialItem?.sku || '')
  const [unidad, setUnidad] = useState(
    () => initialItem?.unidad || (initialItem?.tipo === 'SERVICIO' ? 'servicio' : 'unidad'),
  )
  const [precioVenta, setPrecioVenta] = useState(() =>
    initialItem ? String(initialItem.precioVenta ?? '') : '',
  )
  const [costo, setCosto] = useState(() =>
    initialItem?.costo ? String(initialItem.costo) : '',
  )
  const [controlaStock, setControlaStock] = useState(
    () => initialItem?.tipo !== 'SERVICIO' && initialItem?.controlaStock !== false,
  )
  const [stockActual, setStockActual] = useState(() =>
    initialItem ? String(initialItem.stockActual ?? 0) : '1',
  )
  const [stockMinimo, setStockMinimo] = useState(() =>
    initialItem ? String(initialItem.stockMinimo ?? 0) : '2',
  )
  const [ubicacion, setUbicacion] = useState(() => initialItem?.ubicacion || '')
  const [notas, setNotas] = useState(() => initialItem?.notas || '')
  const [showCatSuggestions, setShowCatSuggestions] = useState(false)

  if (!open) return null

  const catQuery = categoria.trim().toLowerCase()
  const filteredCategories = existingCategories
    .filter((cat) => {
      if (!cat) return false
      if (!catQuery) return true
      return cat.toLowerCase().includes(catQuery) && cat.toLowerCase() !== catQuery
    })
    .slice(0, 6)

  const autoSku = `${tipo === 'SERVICIO' ? 'SERV' : 'PRD'}-${String(nextNumber).padStart(3, '0')}`
  const esServicio = tipo === 'SERVICIO'

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!nombre.trim() || precioVenta === '') return

    const payload = {
      tipo,
      sku: sku.trim() || undefined,
      categoria: categoria.trim() || (esServicio ? 'Servicios' : 'General'),
      nombre: nombre.trim(),
      unidad: esServicio && unidad === 'unidad' ? 'servicio' : unidad,
      precioVenta: Number(precioVenta) || 0,
      costo: Number(costo) || 0,
      controlaStock: esServicio ? false : controlaStock,
      ...(!isEditing && !esServicio && controlaStock
        ? { stockActual: Math.max(0, Number(stockActual || 0)) }
        : {}),
      ...(!esServicio && controlaStock
        ? { stockMinimo: Math.max(0, Number(stockMinimo || 0)) }
        : {}),
      ubicacion: ubicacion.trim() || undefined,
      notas: notas.trim() || undefined,
    }

    await onSubmitItem(payload, initialItem?.id)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nuevo-producto-title"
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
              <h2 id="nuevo-producto-title" className="text-lg font-extrabold text-[var(--salcot-text)]">
                {isEditing ? 'Editar ítem de catálogo' : 'Nuevo ítem de catálogo'}
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Disponible al instante para todo el equipo al cotizar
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
          {/* Tipo: Producto vs Servicio */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTipo('PRODUCTO')
                if (unidad === 'servicio') setUnidad('unidad')
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                !esServicio
                  ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)] border-transparent'
                  : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] border-[var(--salcot-border)]'
              }`}
            >
              <Boxes className="w-4 h-4" />
              Producto
            </button>
            <button
              type="button"
              onClick={() => {
                setTipo('SERVICIO')
                setControlaStock(false)
                setUnidad('servicio')
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                esServicio
                  ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)] border-transparent'
                  : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] border-[var(--salcot-border)]'
              }`}
            >
              <Wrench className="w-4 h-4" />
              Servicio (sin stock)
            </button>
          </div>

          <div className="salcot-group salcot-group--visible">
            <label className="salcot-cell salcot-group-row">
              <span className="salcot-cell-label">Nombre *</span>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="salcot-cell-input"
              />
            </label>
            <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
              <label className="salcot-cell">
                <span className="salcot-cell-label">Código / SKU</span>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder={autoSku}
                  className="salcot-cell-input font-mono-num"
                />
              </label>
              <div className="relative">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Categoría</span>
                  <input
                    type="text"
                    value={categoria}
                    onFocus={() => setShowCatSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowCatSuggestions(false), 160)}
                    onChange={(e) => {
                      setCategoria(e.target.value)
                      setShowCatSuggestions(true)
                    }}
                    placeholder={esServicio ? 'Mantenimiento' : 'General'}
                    className="salcot-cell-input"
                  />
                </label>

                {showCatSuggestions && filteredCategories.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-xl z-30 overflow-hidden">
                    <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] bg-[var(--salcot-surface-2)] border-b border-[var(--salcot-border)]">
                      Categorías usadas
                    </p>
                    {filteredCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onMouseDown={() => {
                          setCategoria(cat)
                          setShowCatSuggestions(false)
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-semibold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] transition cursor-pointer truncate"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-3 divide-x divide-[var(--salcot-border)]">
              <label className="salcot-cell">
                <span className="salcot-cell-label">Precio ({simbolo}) *</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={precioVenta}
                  onChange={(e) => setPrecioVenta(e.target.value)}
                  className="salcot-cell-input font-mono-num"
                />
              </label>
              <label className="salcot-cell">
                <span className="salcot-cell-label">Costo ({simbolo})</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={costo}
                  onChange={(e) => setCosto(e.target.value)}
                  className="salcot-cell-input font-mono-num"
                />
              </label>
              <label className="salcot-cell">
                <span className="salcot-cell-label">Unidad</span>
                <select
                  value={unidad}
                  onChange={(e) => setUnidad(e.target.value)}
                  className="salcot-cell-input"
                >
                  {PRODUCTO_UNIDADES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {!esServicio && (
            <div className="rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/50 p-3 space-y-2.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="text-xs font-extrabold text-[var(--salcot-text)]">
                    Controlar existencias (stock)
                  </p>
                  <p className="text-[11px] text-[var(--salcot-text-muted)]">
                    Apágalo si solo quieres mostrar código y precio (ej. panadería o mostrador)
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={controlaStock}
                  onChange={(e) => setControlaStock(e.target.checked)}
                  className="w-4 h-4 accent-[var(--salcot-accent)] cursor-pointer"
                />
              </label>

              <div className="salcot-group">
                <div
                  className={`grid divide-x divide-[var(--salcot-border)] ${
                    controlaStock ? (isEditing ? 'grid-cols-2' : 'grid-cols-3') : 'grid-cols-1'
                  }`}
                >
                  {controlaStock && !isEditing && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Stock inicial</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={stockActual}
                        onChange={(e) => setStockActual(e.target.value)}
                        className="salcot-cell-input font-mono-num"
                      />
                    </label>
                  )}
                  {controlaStock && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Stock mínimo</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={stockMinimo}
                        onChange={(e) => setStockMinimo(e.target.value)}
                        className="salcot-cell-input font-mono-num"
                      />
                    </label>
                  )}
                  <label className="salcot-cell">
                    <span className="salcot-cell-label">Ubicación / Pasillo</span>
                    <input
                      type="text"
                      value={ubicacion}
                      onChange={(e) => setUbicacion(e.target.value)}
                      placeholder="Ej. Vitrina, Estante A"
                      className="salcot-cell-input"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="salcot-group">
            <label className="salcot-cell">
              <span className="salcot-cell-label">Notas internas (opcional)</span>
              <input
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Observaciones para el equipo"
                className="salcot-cell-input"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl profab-btn-primary text-white text-sm font-extrabold cursor-pointer disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isEditing ? (
              <Save className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>
              {busy
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Guardar en catálogo'}
            </span>
          </button>
        </form>
      </div>
    </div>
  )
}
