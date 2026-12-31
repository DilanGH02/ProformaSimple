import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, Loader2, Plus, Search, Wrench, X } from 'lucide-react'
import { getProductoStockEstado } from '../../data/inventarioDemo.js'
import { inventarioApi } from '../../services/profabApi.js'
import { formatMoney } from '../../utils/formatters.js'

export default function CatalogoPickerModal({
  open,
  simbolo = '₡',
  moneda = 'CRC',
  onClose,
  onSelect,
}) {
  const [search, setSearch] = useState('')
  const [productos, setProductos] = useState(null)

  useEffect(() => {
    if (!open) return
    let active = true
    inventarioApi
      .listarCatalogo()
      .then((rows) => {
        if (active) setProductos(Array.isArray(rows) ? rows : [])
      })
      .catch(() => {
        if (active) setProductos([])
      })
    return () => {
      active = false
    }
  }, [open])

  const loading = open && productos === null
  const safeProductos = useMemo(() => productos || [], [productos])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return safeProductos
    return safeProductos.filter((p) =>
      `${p.sku} ${p.nombre} ${p.categoria}`.toLowerCase().includes(q),
    )
  }, [safeProductos, search])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalogo-picker-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="catalogo-picker-title"
              className="text-base sm:text-lg font-extrabold text-[var(--salcot-text)]"
            >
              Elegir del catálogo
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)]">
              Toca un producto o servicio para agregarlo a la cotización
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar catálogo"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--salcot-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto, SKU o servicio..."
            className="salcot-input pl-10"
          />
        </div>

        <div className="overflow-y-auto space-y-2 pr-0.5 flex-1">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--salcot-text-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Cargando catálogo...</span>
            </div>
          ) : safeProductos.length === 0 ? (
            <div className="text-center py-8 space-y-2.5">
              <p className="text-xs font-bold text-[var(--salcot-text)]">
                Aún no tienes productos ni servicios en tu catálogo.
              </p>
              <Link
                to="/inventario"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full profab-btn-primary text-white text-xs font-extrabold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar en Catálogo</span>
              </Link>
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-xs text-[var(--salcot-text-muted)] py-8">
              No se encontraron ítems con esa búsqueda.
            </p>
          ) : (
            filtered.map((prod) => {
              const st = getProductoStockEstado(prod)
              const esServicio = prod.tipo === 'SERVICIO' || !prod.controlaStock
              const pillClass =
                st.code === 'AGOTADO'
                  ? 'bg-rose-500/15 text-rose-500'
                  : st.code === 'BAJO'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : st.code === 'SERVICIO'
                      ? 'bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)]'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'

              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => {
                    onSelect(prod)
                    onClose()
                  }}
                  className="w-full rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/60 hover:border-[var(--salcot-accent)] hover:bg-[var(--salcot-surface-2)] p-3 text-left flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold font-mono-num text-[var(--salcot-text-muted)]">
                        {esServicio ? <Wrench className="w-3 h-3" /> : <Boxes className="w-3 h-3" />}
                        {prod.sku}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${pillClass}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--salcot-text)] truncate">
                      {prod.nombre}
                    </p>
                  </div>

                  <div className="text-right shrink-0 flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-extrabold font-mono-num text-[var(--salcot-text)]">
                      {formatMoney(prod.precioVenta, simbolo, moneda)}
                    </span>
                    <span className="w-7 h-7 rounded-full bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)] flex items-center justify-center">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
