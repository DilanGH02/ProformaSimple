import { createElement, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Wallet, FilePlus2, FileText, Loader2 } from 'lucide-react'
import Pagination from '../components/Pagination.jsx'
import Toast from '../components/Toast.jsx'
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

  const handleDelete = async (e, cot) => {
    e.preventDefault()
    e.stopPropagation()
    if (!window.confirm(`¿Eliminar la cotización ${cot.consecutivoLabel} de ${cot.clienteNombre}?`)) {
      return
    }
    setBusyId(cot.id)
    try {
      await cotizacionesApi.eliminar(cot.id)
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
    <div className="profab-history space-y-3 md:space-y-5">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
          <span className="w-1.5 h-8 sm:h-11 bg-gradient-to-b from-[#9a58cd] to-[#42136b] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-4xl font-bold tracking-tight text-[#131025] truncate">
              Historial y saldos
            </h1>
            <p className="hidden sm:block text-xs sm:text-base text-[#464056] mt-0.5">
              Separa las cotizaciones enviadas de los trabajos aprobados con saldo real
            </p>
          </div>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 profab-btn-primary text-white text-xs font-bold shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Nueva</span>
          <span className="hidden sm:inline">proforma</span>
        </Link>
      </div>

      <HistorialKpis
        resumen={resumen}
        simbolo={simbolo}
        moneda={moneda}
        onNavigateFilter={handleNavigateFilter}
      />

      <div className="grid grid-cols-2 border border-violet-300 bg-white">
        {VIEW_TABS.map(({ key, label, icon }) => {
          const active = urlVista === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectVista(key)}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 md:py-3 px-2 sm:px-3 text-xs sm:text-sm font-bold transition cursor-pointer ${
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

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {allowedFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => handleSelectFilter(f.key)}
              aria-pressed={filtro === f.key}
              className={`px-3 py-1.5 md:px-4 md:py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                filtro === f.key
                  ? 'bg-violet-700 text-white'
                  : 'bg-white border border-violet-200/80 text-slate-600 hover:text-violet-900 hover:bg-violet-50/70'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-violet-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Buscar cliente o por número de proforma"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Buscar cliente o #0001..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-violet-200/80 text-sm focus:outline-none focus:border-violet-600"
          />
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-violet-400">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm font-medium text-slate-500">Cargando documentos...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="profab-card p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            {urlVista === 'saldos'
              ? 'No tienes saldos activos en esta vista'
              : 'No hay cotizaciones en esta vista'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {urlVista === 'saldos'
              ? 'Aquí solo aparecen las cotizaciones que el cliente ya aprobó. Aprueba una cotización desde el historial para empezar a llevar sus abonos.'
              : 'Crea tu primera proforma en menos de 30 segundos y envíala por WhatsApp.'}
          </p>
          {urlVista === 'saldos' ? (
            <button
              type="button"
              onClick={() => handleSelectVista('historial')}
              className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 profab-btn-primary text-white text-xs font-bold cursor-pointer"
            >
              Ver historial de cotizaciones
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 profab-btn-primary text-white text-xs font-bold"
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
    </div>
  )
}
