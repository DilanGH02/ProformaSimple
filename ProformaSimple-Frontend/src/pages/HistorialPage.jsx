import { createElement, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Wallet, FilePlus2, FileText, Loader2 } from 'lucide-react'
import Pagination from '../components/Pagination.jsx'
import Toast from '../components/Toast.jsx'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import HistorialKpis from '../components/historial/HistorialKpis.jsx'
import HistorialMobileList from '../components/historial/HistorialMobileList.jsx'
import HistorialTable from '../components/historial/HistorialTable.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { cotizacionesApi } from '../services/profabApi.js'

const VIEW_TABS = [
  { key: 'historial', label: 'Historial de cotizaciones', icon: FileText },
  { key: 'saldos', label: 'Saldos reales por cobrar', icon: Wallet },
]

const HISTORIAL_FILTERS = [
  { key: 'todos', label: 'Todas' },
  { key: 'pendientes', label: 'Pendientes' },
  { key: 'rechazadas', label: 'Rechazadas' },
]

const SALDOS_FILTERS = [
  { key: 'saldos', label: 'Todos los saldos' },
  { key: 'con_saldo', label: 'Por cobrar' },
  { key: 'pagados', label: 'Pagados' },
]

export default function HistorialPage() {
  const { negocio } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'

  const urlVista = searchParams.get('vista') === 'saldos' ? 'saldos' : 'historial'
  const urlFiltro = searchParams.get('filtro') || (urlVista === 'saldos' ? 'saldos' : 'todos')

  const allowedFilters = urlVista === 'saldos' ? SALDOS_FILTERS : HISTORIAL_FILTERS
  const filtro = allowedFilters.some((f) => f.key === urlFiltro)
    ? urlFiltro
    : allowedFilters[0].key

  const [resumen, setResumen] = useState(null)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)

  const handleSelectVista = (vistaKey) => {
    setPage(1)
    setSearchParams(vistaKey === 'saldos' ? { vista: 'saldos', filtro: 'saldos' } : {})
  }

  const handleSelectFilter = (key) => {
    setPage(1)
    if (urlVista === 'saldos') setSearchParams({ vista: 'saldos', filtro: key })
    else if (key === 'todos') setSearchParams({})
    else setSearchParams({ filtro: key })
  }

  const handleNavigateFilter = (params) => {
    setPage(1)
    setSearchParams(params)
  }

  const filteredItems = useMemo(() => {
    if (urlVista === 'saldos') {
      if (filtro === 'con_saldo') {
        return items.filter((c) => c.estado === 'APROBADA' && Number(c.saldoPendiente) > 0)
      }
      if (filtro === 'pagados') {
        return items.filter((c) => c.estado === 'PAGADA')
      }
      return items.filter((c) => c.estado === 'APROBADA' || c.estado === 'PAGADA')
    }
    return items
  }, [items, urlVista, filtro])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize
    return filteredItems.slice(startIdx, startIdx + pageSize)
  }, [filteredItems, safePage, pageSize])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [res, list] = await Promise.all([
        cotizacionesApi.resumen(),
        cotizacionesApi.listar(filtro, search),
      ])
      setResumen(res)
      setItems(Array.isArray(list) ? list : [])
    } catch (err) {
      setError(err.message || 'No se pudo cargar el historial.')
    } finally {
      setLoading(false)
    }
  }, [filtro, search])

  useEffect(() => {
    const timer = setTimeout(loadData, search ? 240 : 0)
    return () => clearTimeout(timer)
  }, [loadData, search])

  const handleDelete = (e, cot) => {
    e.preventDefault()
    e.stopPropagation()
    setPendingDelete(cot)
  }

  const executeDelete = async () => {
    if (!pendingDelete) return
    const cot = pendingDelete
    setBusyId(cot.id)
    try {
      await cotizacionesApi.eliminar(cot.id)
      setPendingDelete(null)
      setToast({ type: 'success', message: `Cotización ${cot.consecutivoLabel} eliminada.` })
      await loadData()
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'No se pudo eliminar.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleQuickApprove = async (e, cot) => {
    e.preventDefault()
    e.stopPropagation()
    setBusyId(cot.id)
    try {
      await cotizacionesApi.actualizarEstado(cot.id, 'APROBADA')
      setToast({
        type: 'success',
        message: `${cot.consecutivoLabel} aprobada. Ya aparece en Saldos reales por cobrar.`,
      })
      await loadData()
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'No se pudo aprobar.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="profab-history space-y-3.5 md:space-y-5">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-[var(--salcot-text)] truncate">
            Historial y saldos
          </h1>
          <p className="hidden sm:block text-sm text-[var(--salcot-text-muted)] mt-0.5">
            Controla tus cotizaciones enviadas y los trabajos aprobados con saldo real
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full profab-btn-primary text-white text-xs font-extrabold shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Nueva</span>
          <span className="hidden sm:inline">cotización</span>
        </Link>
      </div>

      <HistorialKpis
        resumen={resumen}
        simbolo={simbolo}
        moneda={moneda}
        onNavigateFilter={handleNavigateFilter}
      />

      {/* Tabs estilo YouTube Studio / Twitch */}
      <div
        role="tablist"
        aria-label="Cambiar entre historial y saldos"
        className="salcot-tab-bar rounded-2xl overflow-hidden border border-[var(--salcot-border)]"
      >
        {VIEW_TABS.map(({ key, label, icon }) => {
          const active = urlVista === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectVista(key)}
              className="salcot-tab-btn flex-1 min-w-0"
            >
              {createElement(icon, {
                className: `w-4 h-4 shrink-0 ${active ? 'text-[var(--salcot-accent-text)]' : ''}`,
                'aria-hidden': true,
              })}
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </div>

      {/* Filtros pill estilo Spotify / YT Studio + buscador pill estilo Discord */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {allowedFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => handleSelectFilter(f.key)}
              aria-pressed={filtro === f.key}
              className="salcot-chip"
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[var(--salcot-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Buscar cliente o por número de proforma"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Buscar cliente o #0001..."
            className="w-full pl-10 pr-4 py-2 rounded-full bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-sm text-[var(--salcot-text)] placeholder:text-[var(--salcot-placeholder)] focus:outline-none focus:border-[var(--salcot-accent)] transition"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-500/12 border border-rose-500/25 px-4 py-3 text-sm text-rose-600 dark:text-rose-300 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--salcot-accent-text)]">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm font-medium text-[var(--salcot-text-muted)]">
            Cargando documentos...
          </span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="profab-card p-10 text-center space-y-3">
          <p className="text-base font-extrabold text-[var(--salcot-text)]">
            {urlVista === 'saldos'
              ? 'No tienes saldos activos en esta vista'
              : 'No hay cotizaciones en esta vista'}
          </p>
          <p className="text-sm text-[var(--salcot-text-muted)] max-w-md mx-auto">
            {urlVista === 'saldos'
              ? 'Aquí solo aparecen las cotizaciones que el cliente ya aprobó. Aprueba una cotización desde el historial para empezar a llevar sus abonos.'
              : 'Crea tu primera proforma en menos de 30 segundos y envíala por WhatsApp.'}
          </p>
          {urlVista === 'saldos' ? (
            <button
              type="button"
              onClick={() => handleSelectVista('historial')}
              className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-full profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
            >
              Ver historial de cotizaciones
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-full profab-btn-primary text-white text-xs font-extrabold"
            >
              <FilePlus2 className="w-4 h-4" />
              Crear proforma
            </Link>
          )}
        </div>
      ) : (
        <>
          <HistorialTable
            items={paginatedItems}
            vista={urlVista}
            simbolo={simbolo}
            moneda={moneda}
            busyId={busyId}
            onQuickApprove={handleQuickApprove}
            onDelete={handleDelete}
          />
          <HistorialMobileList
            items={paginatedItems}
            simbolo={simbolo}
            moneda={moneda}
            busyId={busyId}
            onQuickApprove={handleQuickApprove}
            onDelete={handleDelete}
          />
          <Pagination
            page={safePage}
            pageSize={pageSize}
            totalItems={filteredItems.length}
            onPageChange={(next) => {
              setPage(next)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="¿Eliminar cotización?"
        message={
          pendingDelete
            ? `Se eliminará ${pendingDelete.consecutivoLabel} de ${pendingDelete.clienteNombre} de tu historial.`
            : ''
        }
        confirmLabel="Eliminar"
        busy={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={executeDelete}
      />
    </div>
  )
}
