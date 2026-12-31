import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  FilePlus2,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  MoreVertical,
  Package,
  Plus,
  Printer,
  QrCode,
  ScanLine,
  Search,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import Pagination from '../components/Pagination.jsx'
import PdfPreviewDialog from '../components/common/PdfPreviewDialog.jsx'
import Toast from '../components/Toast.jsx'
import EquipoDetailModal from '../components/equipos/EquipoDetailModal.jsx'
import EquipoFormModal from '../components/equipos/EquipoFormModal.jsx'
import QrScannerDemoModal from '../components/equipos/QrScannerDemoModal.jsx'
import ModulosConfigCard from '../components/inventario/ModulosConfigCard.jsx'
import ProductoDetailModal from '../components/inventario/ProductoDetailModal.jsx'
import ProductoFormModal from '../components/inventario/ProductoFormModal.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useInventoryModules } from '../hooks/useInventoryModules.js'
import {
  getCategoriaMeta,
  getEquipoEstado,
  getOperationalStatusMeta,
  getProductoStockEstado,
  getPropiedadLabel,
} from '../data/inventarioDemo.js'
import { inventarioApi } from '../services/profabApi.js'
import {
  buildCatalogoListaPdf,
  buildEquiposListaPdf,
  buildProductStickersPdf,
  buildQrStickersPdf,
} from '../services/qrService.js'
import { formatDateShort, formatMoney } from '../utils/formatters.js'

const CATALOG_FILTERS = [
  { id: 'TODOS', label: 'Todos los tipos' },
  { id: 'PRODUCTO', label: 'Productos' },
  { id: 'SOLO_PRECIO', label: 'Solo precio (sin stock)' },
  { id: 'SERVICIO', label: 'Servicios' },
  { id: 'ALERTA', label: 'Stock bajo / Agotado' },
]

const EQUIPO_OP_FILTERS = [
  { id: 'TODOS', label: 'Todos' },
  { id: 'EN_BODEGA', label: 'En bodega' },
  { id: 'EN_CLIENTE', label: 'En cliente' },
  { id: 'EN_PRESTAMO', label: 'Préstamo / Alquiler' },
  { id: 'EN_TALLER', label: 'En taller' },
  { id: 'ALERTA_VENC', label: 'Vencidos / Por vencer' },
]

export default function InventarioPage() {
  const {
    negocio,
    usuario,
    miembro,
    esAdminODueno,
    puedeEditar,
    esSoloLectura,
  } = useAuth()
  const { modules, canManageModules } = useInventoryModules()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const simbolo = negocio?.simboloMoneda || '₡'
  const moneda = negocio?.moneda || 'CRC'

  const [productos, setProductos] = useState([])
  const [equipos, setEquipos] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionBusy, setActionBusy] = useState(false)

  const [activeTab, setActiveTab] = useState(() =>
    searchParams.get('tab') === 'equipos' ? 'EQUIPOS' : 'CATALOGO',
  )
  const [showModulesModal, setShowModulesModal] = useState(false)

  const bothEnabled = modules.catalogoStock && modules.equiposQr
  const effectiveTab = bothEnabled
    ? activeTab
    : modules.catalogoStock
      ? 'CATALOGO'
      : modules.equiposQr
        ? 'EQUIPOS'
        : null

  // Filtros Catálogo y Stock
  const [catalogFilter, setCatalogFilter] = useState('TODOS')
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('TODAS')
  const [catalogViewMode, setCatalogViewMode] = useState('LISTA')
  const [catalogSearch, setCatalogSearch] = useState('')
  const [catalogPage, setCatalogPage] = useState(1)
  const [catalogPageSize, setCatalogPageSize] = useState(10)
  const [showCatalogFilters, setShowCatalogFilters] = useState(false)
  const [showCatalogExportMenu, setShowCatalogExportMenu] = useState(false)
  const [selectedProdId, setSelectedProdId] = useState(null)
  const [showProdFormModal, setShowProdFormModal] = useState(false)
  const [editingProd, setEditingProd] = useState(null)

  // Filtros Equipos QR
  const [opFilter, setOpFilter] = useState('TODOS')
  const [clientFilter, setClientFilter] = useState('TODOS')
  const [equipoSearch, setEquipoSearch] = useState('')
  const [equipoPage, setEquipoPage] = useState(1)
  const [equipoPageSize, setEquipoPageSize] = useState(10)
  const [showEquipoFilters, setShowEquipoFilters] = useState(false)
  const [showEquipoExportMenu, setShowEquipoExportMenu] = useState(false)
  const [selectedEquipoId, setSelectedEquipoId] = useState(null)
  const [editingEquipo, setEditingEquipo] = useState(null)
  const [showNewEquipoModal, setShowNewEquipoModal] = useState(false)
  const [showScanner, setShowScanner] = useState(() => searchParams.get('scan') === '1')

  useEffect(() => {
    const tabParam = searchParams.get('tab')
    const scanParam = searchParams.get('scan')
    if (tabParam !== 'equipos' && scanParam !== '1') return
    const t = setTimeout(() => {
      if (tabParam === 'equipos') setActiveTab('EQUIPOS')
      if (scanParam === '1') {
        setShowScanner(true)
        setSearchParams(tabParam === 'equipos' ? { tab: 'equipos' } : {}, { replace: true })
      }
    }, 0)
    return () => clearTimeout(t)
  }, [searchParams, setSearchParams])

  // Eliminación confirmada
  const [pendingDelete, setPendingDelete] = useState(null) // { type: 'CATALOGO' | 'EQUIPO', item }

  const [toast, setToast] = useState(null)

  // Vista previa PDF etiquetas
  const [pdfUrl, setPdfUrl] = useState('')
  const [pdfTitle, setPdfTitle] = useState('Etiquetas QR')
  const [pdfFileName, setPdfFileName] = useState('etiquetas-qr.pdf')
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const pdfDialogRef = useRef(null)

  const loadInventario = useCallback(async () => {
    setLoading(true)
    try {
      const [catRows, eqRows] = await Promise.all([
        inventarioApi.listarCatalogo(),
        inventarioApi.listarEquipos(),
      ])
      setProductos(Array.isArray(catRows) ? catRows : [])
      setEquipos(Array.isArray(eqRows) ? eqRows : [])
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo cargar el inventario del negocio.',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      loadInventario()
    }, 0)
    return () => clearTimeout(t)
  }, [loadInventario])

  useEffect(() => {
    if (pdfUrl) return () => URL.revokeObjectURL(pdfUrl)
  }, [pdfUrl])

  // Métricas Catálogo y Stock
  const catalogStats = useMemo(() => {
    let productosCount = 0
    let serviciosCount = 0
    let stockBajo = 0
    let agotados = 0
    for (const p of productos) {
      if (p.tipo === 'SERVICIO') {
        serviciosCount += 1
      } else {
        productosCount += 1
        const st = getProductoStockEstado(p)
        if (st.code === 'AGOTADO') agotados += 1
        else if (st.code === 'BAJO') stockBajo += 1
      }
    }
    return {
      total: productos.length,
      productosCount,
      serviciosCount,
      stockBajo,
      agotados,
      alertas: stockBajo + agotados,
    }
  }, [productos])

  // Métricas Equipos QR
  const equipoStats = useMemo(() => {
    let enBodega = 0
    let enUso = 0
    let vencidos = 0
    let porVencer = 0
    for (const eq of equipos) {
      if (eq.estadoOperativo === 'EN_BODEGA') enBodega += 1
      else if (eq.estadoOperativo !== 'BAJA') enUso += 1
      const st = getEquipoEstado(eq.proximoVencimiento)
      if (st.code === 'VENCIDO') vencidos += 1
      else if (st.code === 'POR_VENCER') porVencer += 1
    }
    return {
      total: equipos.length,
      enBodega,
      enUso,
      vencidos,
      porVencer,
      alertaVenc: vencidos + porVencer,
    }
  }, [equipos])

  const clientesEquipos = useMemo(() => {
    const unique = new Set(equipos.map((e) => e.clienteNombre).filter(Boolean))
    return Array.from(unique).sort()
  }, [equipos])

  const catalogCategories = useMemo(() => {
    const unique = new Set(productos.map((p) => p.categoria).filter(Boolean))
    return Array.from(unique).sort()
  }, [productos])

  const filteredProductos = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase()
    return productos.filter((p) => {
      const st = getProductoStockEstado(p)
      if (catalogFilter === 'PRODUCTO' && p.tipo !== 'PRODUCTO') return false
      if (catalogFilter === 'SERVICIO' && p.tipo !== 'SERVICIO') return false
      if (catalogFilter === 'SOLO_PRECIO' && st.code !== 'SOLO_PRECIO') return false
      if (catalogFilter === 'ALERTA' && st.code !== 'BAJO' && st.code !== 'AGOTADO') return false
      if (catalogCategoryFilter !== 'TODAS' && p.categoria !== catalogCategoryFilter) return false
      if (q) {
        const hay = `${p.sku} ${p.nombre} ${p.categoria} ${p.ubicacion}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [productos, catalogFilter, catalogCategoryFilter, catalogSearch])

  const filteredEquipos = useMemo(() => {
    const q = equipoSearch.trim().toLowerCase()
    return equipos
      .filter((eq) => {
        const st = getEquipoEstado(eq.proximoVencimiento)
        if (opFilter === 'ALERTA_VENC') {
          if (st.code !== 'VENCIDO' && st.code !== 'POR_VENCER') return false
        } else if (opFilter !== 'TODOS' && eq.estadoOperativo !== opFilter) {
          return false
        }
        if (clientFilter !== 'TODOS' && eq.clienteNombre !== clientFilter) return false
        if (q) {
          const hay = `${eq.codigoQr} ${eq.nombre} ${eq.clienteNombre} ${eq.ubicacion} ${eq.serie} ${eq.marca}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        const ea = getEquipoEstado(a.proximoVencimiento)
        const eb = getEquipoEstado(b.proximoVencimiento)
        const aVal = ea.daysLeft ?? 99999
        const bVal = eb.daysLeft ?? 99999
        return aVal - bVal
      })
  }, [equipos, opFilter, clientFilter, equipoSearch])

  const paginatedProductos = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredProductos.length / catalogPageSize))
    const safe = Math.min(catalogPage, totalPages)
    const start = (safe - 1) * catalogPageSize
    return filteredProductos.slice(start, start + catalogPageSize)
  }, [filteredProductos, catalogPage, catalogPageSize])

  const paginatedEquipos = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredEquipos.length / equipoPageSize))
    const safe = Math.min(equipoPage, totalPages)
    const start = (safe - 1) * equipoPageSize
    return filteredEquipos.slice(start, start + equipoPageSize)
  }, [filteredEquipos, equipoPage, equipoPageSize])

  const selectedProducto = useMemo(
    () => productos.find((p) => p.id === selectedProdId) || null,
    [productos, selectedProdId],
  )

  const selectedEquipo = useMemo(
    () => equipos.find((e) => e.id === selectedEquipoId) || null,
    [equipos, selectedEquipoId],
  )

  // Acciones Catálogo y Stock
  const handleSaveCatalogoItem = async (payload, editId) => {
    setActionBusy(true)
    try {
      if (editId) {
        const updated = await inventarioApi.actualizarCatalogoItem(editId, payload)
        setProductos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        setShowProdFormModal(false)
        setEditingProd(null)
        setToast({ type: 'success', message: `${updated.nombre} actualizado.` })
      } else {
        const created = await inventarioApi.crearCatalogoItem(payload)
        setProductos((prev) => [created, ...prev])
        setShowProdFormModal(false)
        setToast({
          type: 'success',
          message: `${created.nombre} agregado al catálogo (${created.sku}).`,
        })
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo guardar el ítem en el catálogo.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleAdjustStock = async (prodId, mov) => {
    setActionBusy(true)
    try {
      const updated = await inventarioApi.registrarMovimiento(prodId, mov)
      setProductos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      setToast({
        type: 'success',
        message: `Stock actualizado (${mov.tipo === 'ENTRADA' ? '+' : '-'}${mov.cantidad}).`,
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo registrar el movimiento de stock.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleQuoteProducto = (prod) => {
    if (esSoloLectura) return
    setSelectedProdId(null)
    navigate('/', {
      state: {
        prefillQuote: {
          items: [
            {
              catalogoItemId: prod.id,
              unidad: prod.unidad,
              descripcion: `${prod.nombre} (${prod.sku})`,
              cantidad: '1',
              precioUnitario: String(prod.precioVenta || ''),
            },
          ],
        },
      },
    })
  }

  // Acciones Equipos QR
  const existingEquipoCategories = useMemo(
    () => Array.from(new Set(equipos.map((e) => e.categoria).filter(Boolean))),
    [equipos],
  )

  const handleSaveEquipo = async (payload) => {
    setActionBusy(true)
    try {
      if (editingEquipo?.id) {
        const updated = await inventarioApi.actualizarEquipo(editingEquipo.id, payload)
        setEquipos((prev) => prev.map((eq) => (eq.id === updated.id ? updated : eq)))
        setShowNewEquipoModal(false)
        setEditingEquipo(null)
        setSelectedEquipoId(updated.id)
        setToast({
          type: 'success',
          message: `Unidad ${updated.codigoQr} actualizada.`,
        })
      } else {
        const created = await inventarioApi.crearEquipo(payload)
        setEquipos((prev) => [created, ...prev])
        setShowNewEquipoModal(false)
        setSelectedEquipoId(created.id)
        setToast({
          type: 'success',
          message: `Unidad ${created.codigoQr} registrada con etiqueta QR.`,
        })
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo guardar la unidad QR.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleAddMaintenance = async (equipoId, entry) => {
    setActionBusy(true)
    try {
      const updated = await inventarioApi.registrarEventoEquipo(equipoId, entry)
      setEquipos((prev) => prev.map((eq) => (eq.id === updated.id ? updated : eq)))
      setToast({
        type: 'success',
        message: 'Registro guardado en la bitácora QR de la unidad.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo guardar el evento del equipo.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleUpdateMaintenance = async (equipoId, eventoId, entry) => {
    setActionBusy(true)
    try {
      const updated = await inventarioApi.actualizarEventoEquipo(equipoId, eventoId, entry)
      setEquipos((prev) => prev.map((eq) => (eq.id === updated.id ? updated : eq)))
      setToast({
        type: 'success',
        message: 'Registro del historial actualizado.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo actualizar el registro del historial.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleDeleteMaintenance = async (equipoId, eventoId) => {
    setActionBusy(true)
    try {
      const updated = await inventarioApi.eliminarEventoEquipo(equipoId, eventoId)
      setEquipos((prev) => prev.map((eq) => (eq.id === updated.id ? updated : eq)))
      setToast({
        type: 'success',
        message: 'Registro eliminado del historial.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo eliminar el registro del historial.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleQuoteEquipo = (eq) => {
    if (esSoloLectura) return
    setSelectedEquipoId(null)
    const desc =
      eq.categoria === 'EXTINTOR'
        ? `Recarga y mantenimiento ${eq.nombre} (${eq.codigoQr})`
        : eq.categoria === 'AUDIO'
          ? `Alquiler / servicio ${eq.nombre} (${eq.codigoQr})`
          : `Servicio técnico ${eq.nombre} (${eq.codigoQr})`
    navigate('/', {
      state: {
        prefillQuote: {
          clienteNombre: eq.clienteNombre || '',
          clienteTelefono: eq.clienteTelefono || '',
          descripcionGeneral: `Servicio asociado a unidad ${eq.codigoQr}${eq.ubicacion ? ` — ${eq.ubicacion}` : ''}`,
          items: [
            {
              equipoId: eq.id,
              unidad: 'servicio',
              descripcion: desc,
              cantidad: '1',
              precioUnitario: '',
            },
          ],
        },
      },
    })
  }

  const executeConfirmedDelete = async () => {
    if (!pendingDelete) return
    const { type, item } = pendingDelete
    setActionBusy(true)
    try {
      if (type === 'CATALOGO') {
        await inventarioApi.eliminarCatalogoItem(item.id)
        setProductos((prev) => prev.filter((p) => p.id !== item.id))
        setSelectedProdId(null)
        setToast({ type: 'success', message: `${item.nombre} eliminado del catálogo.` })
      } else {
        await inventarioApi.eliminarEquipo(item.id)
        setEquipos((prev) => prev.filter((e) => e.id !== item.id))
        setSelectedEquipoId(null)
        setToast({ type: 'success', message: `Unidad ${item.codigoQr} eliminada.` })
      }
      setPendingDelete(null)
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo eliminar el registro.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  // Impresión PDF etiquetas
  const openStickersPdf = async (list, type = 'EQUIPO') => {
    if (!list.length) return
    setGeneratingPdf(true)
    try {
      const { doc, filename } =
        type === 'PRODUCTO'
          ? await buildProductStickersPdf(list, negocio)
          : await buildQrStickersPdf(list, negocio)
      const blob = doc.output('blob')
      const url = URL.createObjectURL(blob)
      setPdfTitle(
        list.length === 1
          ? `Etiqueta ${type === 'PRODUCTO' ? list[0].sku : list[0].codigoQr}`
          : type === 'PRODUCTO'
            ? `Etiquetas de catálogo (${list.length})`
            : `Hoja de etiquetas QR (${list.length})`,
      )
      setPdfFileName(filename)
      setPdfUrl(url)
      if (!pdfDialogRef.current?.open) {
        pdfDialogRef.current?.showModal()
      }
    } catch {
      setToast({ type: 'error', message: 'No se pudo generar el PDF de etiquetas.' })
    } finally {
      setGeneratingPdf(false)
    }
  }

  const openCatalogoListaPdf = async (list) => {
    if (!list.length) return
    setGeneratingPdf(true)
    try {
      const filtroTexto =
        CATALOG_FILTERS.find((f) => f.id === catalogFilter)?.label || 'Todos'
      const { doc, filename } = await buildCatalogoListaPdf(list, negocio, filtroTexto)
      const blob = doc.output('blob')
      const url = URL.createObjectURL(blob)
      setPdfTitle(`Lista de Precios (${list.length})`)
      setPdfFileName(filename)
      setPdfUrl(url)
      if (!pdfDialogRef.current?.open) {
        pdfDialogRef.current?.showModal()
      }
    } catch {
      setToast({ type: 'error', message: 'No se pudo generar el PDF de precios.' })
    } finally {
      setGeneratingPdf(false)
    }
  }

  const openEquiposListaPdf = async (list) => {
    if (!list.length) return
    setGeneratingPdf(true)
    try {
      const filtroTexto =
        EQUIPO_OP_FILTERS.find((f) => f.id === opFilter)?.label || 'Todos'
      const { doc, filename } = await buildEquiposListaPdf(list, negocio, filtroTexto)
      const blob = doc.output('blob')
      const url = URL.createObjectURL(blob)
      setPdfTitle(`Listado de Equipos (${list.length})`)
      setPdfFileName(filename)
      setPdfUrl(url)
      if (!pdfDialogRef.current?.open) {
        pdfDialogRef.current?.showModal()
      }
    } catch {
      setToast({ type: 'error', message: 'No se pudo generar el PDF del listado.' })
    } finally {
      setGeneratingPdf(false)
    }
  }

  const canCreateCurrentTab =
    effectiveTab === 'CATALOGO' ? esAdminODueno : effectiveTab === 'EQUIPOS' ? puedeEditar : false

  const nextEquipoNumber = Math.max(
    Number(negocio?.siguienteEquipoSeq ?? 1),
    equipos.length + 1,
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Encabezado limpio estilo Saldos y Cobros */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-[var(--salcot-text)] truncate">
            {bothEnabled
              ? 'Inventario'
              : effectiveTab === 'CATALOGO'
                ? 'Catálogo y Stock'
                : effectiveTab === 'EQUIPOS'
                  ? 'Equipos QR'
                  : 'Módulos desactivados'}
          </h1>
          <p className="hidden sm:block text-sm text-[var(--salcot-text-muted)] mt-0.5">
            {effectiveTab === 'CATALOGO'
              ? 'Catálogo de productos con stock y servicios listos para cotizar'
              : effectiveTab === 'EQUIPOS'
                ? 'Seguimiento 1 a 1 con QR para equipos en bodega, clientes, préstamo o taller'
                : 'Activa el módulo que necesites para tu negocio'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canManageModules && (
            <button
              type="button"
              onClick={() => setShowModulesModal(true)}
              title="Activar o desactivar módulos"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full salcot-btn-secondary text-xs font-bold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />
              <span className="hidden sm:inline">Módulos</span>
            </button>
          )}
          {canCreateCurrentTab && (
            <button
              type="button"
              onClick={() => {
                if (effectiveTab === 'CATALOGO') {
                  setEditingProd(null)
                  setShowProdFormModal(true)
                } else {
                  setShowNewEquipoModal(true)
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{effectiveTab === 'CATALOGO' ? 'Nuevo' : 'Nueva unidad'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-pestañas principales cuando ambos módulos están activos */}
      {bothEnabled && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)]">
          <button
            type="button"
            onClick={() => setActiveTab('CATALOGO')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              effectiveTab === 'CATALOGO'
                ? 'bg-[var(--salcot-surface)] text-[var(--salcot-text)] shadow-sm border border-[var(--salcot-border-strong)]'
                : 'text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)]'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Catálogo y Stock</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono-num bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)]">
              {catalogStats.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('EQUIPOS')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              effectiveTab === 'EQUIPOS'
                ? 'bg-[var(--salcot-surface)] text-[var(--salcot-text)] shadow-sm border border-[var(--salcot-border-strong)]'
                : 'text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)]'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Equipos QR</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono-num bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)]">
              {equipoStats.total}
            </span>
            {equipoStats.alertaVenc > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" aria-label="Alertas" />
            )}
          </button>
        </div>
      )}

      {!effectiveTab && canManageModules && <ModulosConfigCard />}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--salcot-accent-text)]">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm font-medium text-[var(--salcot-text-muted)]">
            Cargando inventario del negocio...
          </span>
        </div>
      ) : (
        <>
          {/* =================================================================== */}
          {/* TAB 1: CATÁLOGO Y STOCK                                             */}
          {/* =================================================================== */}
          {effectiveTab === 'CATALOGO' && (
            <div className="space-y-4">
              {/* Tarjeta resumen móvil estilo Saldos y Cobros */}
              <div className="md:hidden profab-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCatalogFilter('TODOS')}
                  className="w-full px-4 py-3.5 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition border-b border-[var(--salcot-border)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                      Total en catálogo
                    </span>
                    <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                      Ver todos →
                    </span>
                  </div>
                  <p className="text-[28px] font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1">
                    {catalogStats.total}
                  </p>
                </button>

                <div className="grid grid-cols-3 divide-x divide-[var(--salcot-border)]">
                  <button
                    type="button"
                    onClick={() => setCatalogFilter('PRODUCTO')}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[var(--salcot-text-muted)] truncate">
                      Productos
                    </p>
                    <p className="text-base font-bold font-mono-num text-[var(--salcot-text)] mt-0.5">
                      {catalogStats.productosCount}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatalogFilter('ALERTA')}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[var(--salcot-text-muted)] truncate">
                      Stock bajo
                    </p>
                    <p className="text-base font-bold font-mono-num text-amber-600 dark:text-amber-400 mt-0.5">
                      {catalogStats.alertas}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatalogFilter('SERVICIO')}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[var(--salcot-text-muted)] truncate">
                      Servicios
                    </p>
                    <p className="text-base font-bold font-mono-num text-[var(--salcot-accent-text)] mt-0.5">
                      {catalogStats.serviciosCount}
                    </p>
                  </button>
                </div>
              </div>

              {/* Tarjetas escritorio estilo Saldos */}
              <div className="hidden md:grid md:grid-cols-3 gap-3.5">
                <button
                  type="button"
                  onClick={() => setCatalogFilter('PRODUCTO')}
                  className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
                >
                  <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                    Productos
                  </p>
                  <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5">
                    {catalogStats.productosCount}
                  </p>
                  <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
                    Registrados en catálogo
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCatalogFilter('ALERTA')}
                  className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
                >
                  <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                    Stock bajo / Agotado
                  </p>
                  <p className="text-3xl font-extrabold font-mono-num text-amber-600 dark:text-amber-400 leading-tight mt-1.5">
                    {catalogStats.alertas}
                  </p>
                  <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
                    Ítems con control de stock
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCatalogFilter('SERVICIO')}
                  className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
                >
                  <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                    Servicios
                  </p>
                  <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-accent-text)] leading-tight mt-1.5">
                    {catalogStats.serviciosCount}
                  </p>
                  <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
                    Mano de obra y tarifas
                  </p>
                </button>
              </div>

              {/* Toolbar moderna de 1 sola fila: Buscador + Vista + Filtros + Acciones */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-[var(--salcot-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => {
                        setCatalogSearch(e.target.value)
                        setCatalogPage(1)
                      }}
                      placeholder="Buscar código o producto..."
                      className="salcot-input pl-10"
                    />
                  </div>

                  <div className="inline-flex rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface)] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCatalogViewMode('LISTA')}
                      title="Vista lista rápida"
                      aria-label="Vista lista rápida"
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        catalogViewMode === 'LISTA'
                          ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)]'
                          : 'text-[var(--salcot-text-muted)]'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogViewMode('TARJETAS')}
                      title="Vista tarjetas"
                      aria-label="Vista tarjetas"
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        catalogViewMode === 'TARJETAS'
                          ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)]'
                          : 'text-[var(--salcot-text-muted)]'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowCatalogFilters((v) => !v)
                      setShowCatalogExportMenu(false)
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer shrink-0 transition ${
                      showCatalogFilters ||
                      catalogFilter !== 'TODOS' ||
                      catalogCategoryFilter !== 'TODAS'
                        ? 'bg-[var(--salcot-accent-soft)] border-[var(--salcot-accent)]/40 text-[var(--salcot-accent-text)]'
                        : 'salcot-btn-secondary'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span className="hidden sm:inline">Filtros</span>
                    {(catalogFilter !== 'TODOS' ? 1 : 0) +
                      (catalogCategoryFilter !== 'TODAS' ? 1 : 0) >
                      0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[var(--salcot-accent)] text-white text-[10px] font-extrabold leading-none">
                        {(catalogFilter !== 'TODOS' ? 1 : 0) +
                          (catalogCategoryFilter !== 'TODAS' ? 1 : 0)}
                      </span>
                    )}
                  </button>

                  {filteredProductos.length > 0 && (
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        disabled={generatingPdf}
                        onClick={() => {
                          setShowCatalogExportMenu((v) => !v)
                          setShowCatalogFilters(false)
                        }}
                        aria-label="Exportar o imprimir"
                        title="Exportar o imprimir"
                        className="w-10 h-10 rounded-xl salcot-btn-secondary flex items-center justify-center cursor-pointer disabled:opacity-50"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {showCatalogExportMenu && (
                        <div className="absolute right-0 mt-1.5 w-48 rounded-2xl border border-[var(--salcot-border-strong)] bg-[var(--salcot-surface)] shadow-xl p-1.5 z-30 space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowCatalogExportMenu(false)
                              openCatalogoListaPdf(filteredProductos)
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer"
                          >
                            <FilePlus2 className="w-4 h-4 text-emerald-500" />
                            <span>Exportar lista PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowCatalogExportMenu(false)
                              openStickersPdf(filteredProductos, 'PRODUCTO')
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer"
                          >
                            <Printer className="w-4 h-4 text-[var(--salcot-accent-text)]" />
                            <span>Imprimir etiquetas</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {showCatalogFilters && (
                  <div className="profab-card p-3 space-y-2.5">
                    <div className={`grid gap-2 ${catalogCategories.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <div>
                        <label
                          htmlFor="catalog-filter-type"
                          className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] mb-1 px-1"
                        >
                          Tipo
                        </label>
                        <select
                          id="catalog-filter-type"
                          value={catalogFilter}
                          onChange={(e) => {
                            setCatalogFilter(e.target.value)
                            setCatalogPage(1)
                          }}
                          className="salcot-input cursor-pointer"
                        >
                          {CATALOG_FILTERS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {catalogCategories.length > 0 && (
                        <div>
                          <label
                            htmlFor="catalog-filter-cat"
                            className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] mb-1 px-1"
                          >
                            Categoría
                          </label>
                          <select
                            id="catalog-filter-cat"
                            value={catalogCategoryFilter}
                            onChange={(e) => {
                              setCatalogCategoryFilter(e.target.value)
                              setCatalogPage(1)
                            }}
                            className="salcot-input cursor-pointer"
                          >
                            <option value="TODAS">Todas</option>
                            {catalogCategories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {(catalogFilter !== 'TODOS' || catalogCategoryFilter !== 'TODAS') && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setCatalogFilter('TODOS')
                            setCatalogCategoryFilter('TODAS')
                            setCatalogPage(1)
                          }}
                          className="text-xs font-bold text-[var(--salcot-accent-text)] hover:underline cursor-pointer"
                        >
                          Limpiar filtros
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lista de Productos y Servicios */}
              {productos.length === 0 ? (
                <div className="profab-card p-8 sm:p-10 text-center space-y-3">
                  <Boxes className="w-9 h-9 text-[var(--salcot-accent-text)] mx-auto" />
                  <div className="space-y-1">
                    <p className="text-base font-extrabold text-[var(--salcot-text)]">
                      Tu catálogo de productos y servicios está listo
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] max-w-md mx-auto">
                      Registra tus productos con existencias y tus servicios frecuentes para agregarlos en 1 toque al crear proformas.
                    </p>
                  </div>
                  {esAdminODueno && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProd(null)
                        setShowProdFormModal(true)
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Crear primer producto o servicio</span>
                    </button>
                  )}
                </div>
              ) : filteredProductos.length === 0 ? (
                <div className="profab-card p-8 text-center space-y-2">
                  <Boxes className="w-8 h-8 text-[var(--salcot-text-muted)] mx-auto" />
                  <p className="text-sm font-bold text-[var(--salcot-text)]">
                    No se encontraron ítems con esos filtros
                  </p>
                </div>
              ) : catalogViewMode === 'LISTA' ? (
                <section className="history-table-panel" aria-labelledby="catalogo-table-title">
                  <h2
                    id="catalogo-table-title"
                    className="flex items-center gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-[var(--salcot-text)]"
                  >
                    <Boxes aria-hidden="true" className="h-5 w-5 text-[var(--salcot-accent-text)]" />
                    Lista de precios y códigos
                  </h2>

                  <div className="overflow-x-auto px-2 sm:px-4 pb-3 sm:pb-4">
                    <table className="history-table">
                      <thead>
                        <tr>
                          <th scope="col">Código</th>
                          <th scope="col">Producto / Servicio</th>
                          <th scope="col" className="hidden sm:table-cell">
                            Categoría
                          </th>
                          <th scope="col" className="hidden md:table-cell">
                            Stock
                          </th>
                          <th scope="col" className="text-right">
                            Precio
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedProductos.map((prod) => {
                          const st = getProductoStockEstado(prod)
                          const esSoloPrecio = st.code === 'SOLO_PRECIO' || st.code === 'SERVICIO'
                          return (
                            <tr
                              key={prod.id}
                              onClick={() => setSelectedProdId(prod.id)}
                              className="cursor-pointer"
                            >
                              <td className="whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-xs font-extrabold font-mono-num text-[var(--salcot-text)]">
                                  {prod.sku}
                                </span>
                              </td>
                              <td>
                                <p className="text-sm font-extrabold text-[var(--salcot-text)] leading-snug">
                                  {prod.nombre}
                                </p>
                                <p className="text-[11px] text-[var(--salcot-text-muted)] sm:hidden">
                                  {prod.categoria}
                                  {!esSoloPrecio ? ` · Stock: ${prod.stockActual ?? 0}` : ''}
                                </p>
                              </td>
                              <td className="hidden sm:table-cell text-xs font-medium text-[var(--salcot-text-2)]">
                                {prod.categoria}
                              </td>
                              <td className="hidden md:table-cell text-xs font-mono-num text-[var(--salcot-text-2)]">
                                {esSoloPrecio ? st.label : prod.stockActual ?? 0}
                              </td>
                              <td className="text-right whitespace-nowrap">
                                <p className="text-sm font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400">
                                  {formatMoney(prod.precioVenta, simbolo, moneda)}
                                </p>
                                <p className="text-[10px] text-[var(--salcot-text-muted)]">
                                  / {prod.unidad}
                                </p>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {paginatedProductos.map((prod) => {
                    const st = getProductoStockEstado(prod)
                    const esServicio = prod.tipo === 'SERVICIO' || prod.controlaStock === false
                    const pillClass =
                      st.code === 'AGOTADO'
                        ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                        : st.code === 'BAJO'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                          : st.code === 'SERVICIO' || st.code === 'OK'
                            ? 'bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)] border-[var(--salcot-accent)]/25'
                            : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] border-[var(--salcot-border-strong)]'

                    return (
                      <div
                        key={prod.id}
                        onClick={() => setSelectedProdId(prod.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setSelectedProdId(prod.id)
                        }}
                        className="profab-card p-3.5 flex flex-col justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="tabular-nums text-[11px] font-extrabold text-[var(--salcot-text)] bg-[var(--salcot-surface-2)] px-2 py-0.5 rounded-full truncate">
                              {prod.sku}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${pillClass}`}
                            >
                              {st.label}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-[var(--salcot-text)] truncate mt-1.5">
                            {prod.nombre}
                          </h3>
                          <p className="text-[11px] text-[var(--salcot-text-muted)] mt-0.5">
                            {prod.categoria} · Por {prod.unidad}
                            {!esServicio && prod.ubicacion ? ` · ${prod.ubicacion}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--salcot-border)]">
                          <div>
                            <p className="text-[10px] text-[var(--salcot-text-muted)] font-semibold">
                              Precio de venta
                            </p>
                            <p className="tabular-nums text-base font-extrabold text-[var(--salcot-text)]">
                              {formatMoney(prod.precioVenta, simbolo, moneda)}
                              <span className="text-[11px] font-semibold text-[var(--salcot-text-muted)] ml-1">
                                / {prod.unidad}
                              </span>
                            </p>
                          </div>

                          {!esSoloLectura && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleQuoteProducto(prod)
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--salcot-border-strong)] bg-transparent text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] text-xs font-bold cursor-pointer transition shrink-0"
                            >
                              <FilePlus2 className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />
                              <span>Cotizar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {filteredProductos.length > 0 && (
                <Pagination
                  page={catalogPage}
                  pageSize={catalogPageSize}
                  totalItems={filteredProductos.length}
                  onPageChange={setCatalogPage}
                  onPageSizeChange={(next) => {
                    setCatalogPageSize(next)
                    setCatalogPage(1)
                  }}
                />
              )}
            </div>
          )}

          {/* =================================================================== */}
          {/* TAB 2: EQUIPOS QR (UNIDADES 1 A 1 CON ESTADO OPERATIVO)             */}
          {/* =================================================================== */}
          {effectiveTab === 'EQUIPOS' && (
            <div className="space-y-4">
              {/* Tarjeta resumen móvil estilo Saldos y Cobros */}
              <div className="md:hidden profab-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpFilter('TODOS')}
                  className="w-full px-4 py-3.5 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition border-b border-[var(--salcot-border)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                      Total de unidades QR
                    </span>
                    <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                      Ver todas →
                    </span>
                  </div>
                  <p className="text-[28px] font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1">
                    {equipos.length}
                  </p>
                </button>

                <div className="grid grid-cols-3 divide-x divide-[var(--salcot-border)]">
                  <button
                    type="button"
                    onClick={() => setOpFilter('EN_BODEGA')}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[var(--salcot-text-muted)] truncate">
                      En bodega
                    </p>
                    <p className="text-base font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {equipoStats.enBodega}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpFilter('EN_CLIENTE')}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[var(--salcot-text-muted)] truncate">
                      En uso
                    </p>
                    <p className="text-base font-bold font-mono-num text-[var(--salcot-text)] mt-0.5">
                      {equipoStats.enUso}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpFilter('ALERTA_VENC')}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-[var(--salcot-surface-2)] transition min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[var(--salcot-text-muted)] truncate">
                      Con alerta
                    </p>
                    <p className="text-base font-bold font-mono-num text-rose-500 mt-0.5">
                      {equipoStats.alertaVenc}
                    </p>
                  </button>
                </div>
              </div>

              {/* Tarjetas escritorio estilo Saldos */}
              <div className="hidden md:grid md:grid-cols-3 gap-3.5">
                <button
                  type="button"
                  onClick={() => setOpFilter('EN_BODEGA')}
                  className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
                >
                  <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                    En bodega
                  </p>
                  <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5">
                    {equipoStats.enBodega}
                  </p>
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-1">
                    Disponibles para asignar
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setOpFilter('EN_CLIENTE')}
                  className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
                >
                  <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                    En uso / cliente
                  </p>
                  <p className="text-3xl font-extrabold font-mono-num text-[var(--salcot-text)] leading-tight mt-1.5">
                    {equipoStats.enUso}
                  </p>
                  <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
                    Instalados o en préstamo
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setOpFilter('ALERTA_VENC')}
                  className="profab-card p-5 text-left cursor-pointer hover:border-[var(--salcot-border-strong)] transition"
                >
                  <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                    Con alerta
                  </p>
                  <p className="text-3xl font-extrabold font-mono-num text-rose-500 leading-tight mt-1.5">
                    {equipoStats.alertaVenc}
                  </p>
                  <p className="text-xs font-medium text-[var(--salcot-text-muted)] mt-1">
                    Por vencer o vencidos
                  </p>
                </button>
              </div>

              {/* Toolbar moderna de 1 sola fila: Buscador + Filtros + Acciones */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-[var(--salcot-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={equipoSearch}
                      onChange={(e) => {
                        setEquipoSearch(e.target.value)
                        setEquipoPage(1)
                      }}
                      placeholder="Buscar código QR, equipo, serie..."
                      className="salcot-input pl-10"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEquipoFilters((v) => !v)
                      setShowEquipoExportMenu(false)
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer shrink-0 transition ${
                      showEquipoFilters || opFilter !== 'TODOS' || clientFilter !== 'TODOS'
                        ? 'bg-[var(--salcot-accent-soft)] border-[var(--salcot-accent)]/40 text-[var(--salcot-accent-text)]'
                        : 'salcot-btn-secondary'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span className="hidden sm:inline">Filtros</span>
                    {(opFilter !== 'TODOS' ? 1 : 0) + (clientFilter !== 'TODOS' ? 1 : 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[var(--salcot-accent)] text-white text-[10px] font-extrabold leading-none">
                        {(opFilter !== 'TODOS' ? 1 : 0) + (clientFilter !== 'TODOS' ? 1 : 0)}
                      </span>
                    )}
                  </button>

                  {filteredEquipos.length > 0 && (
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        disabled={generatingPdf}
                        onClick={() => {
                          setShowEquipoExportMenu((v) => !v)
                          setShowEquipoFilters(false)
                        }}
                        aria-label="Exportar o imprimir"
                        title="Exportar o imprimir"
                        className="w-10 h-10 rounded-xl salcot-btn-secondary flex items-center justify-center cursor-pointer disabled:opacity-50"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {showEquipoExportMenu && (
                        <div className="absolute right-0 mt-1.5 w-48 rounded-2xl border border-[var(--salcot-border-strong)] bg-[var(--salcot-surface)] shadow-xl p-1.5 z-30 space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowEquipoExportMenu(false)
                              openEquiposListaPdf(filteredEquipos)
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer"
                          >
                            <FilePlus2 className="w-4 h-4 text-emerald-500" />
                            <span>Exportar lista PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowEquipoExportMenu(false)
                              openStickersPdf(filteredEquipos, 'EQUIPO')
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer"
                          >
                            <Printer className="w-4 h-4 text-[var(--salcot-accent-text)]" />
                            <span>Stickers QR PDF</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {showEquipoFilters && (
                  <div className="profab-card p-3 space-y-2.5">
                    <div className={`grid gap-2 ${clientesEquipos.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <div>
                        <label
                          htmlFor="equipo-filter-estado"
                          className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] mb-1 px-1"
                        >
                          Estado
                        </label>
                        <select
                          id="equipo-filter-estado"
                          value={opFilter}
                          onChange={(e) => {
                            setOpFilter(e.target.value)
                            setEquipoPage(1)
                          }}
                          className="salcot-input cursor-pointer"
                        >
                          {EQUIPO_OP_FILTERS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.id === 'TODOS' ? 'Todos' : f.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {clientesEquipos.length > 0 && (
                        <div>
                          <label
                            htmlFor="equipo-filter-cliente"
                            className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] mb-1 px-1"
                          >
                            Cliente
                          </label>
                          <select
                            id="equipo-filter-cliente"
                            value={clientFilter}
                            onChange={(e) => {
                              setClientFilter(e.target.value)
                              setEquipoPage(1)
                            }}
                            className="salcot-input cursor-pointer"
                          >
                            <option value="TODOS">Todos</option>
                            {clientesEquipos.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {(opFilter !== 'TODOS' || clientFilter !== 'TODOS') && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setOpFilter('TODOS')
                            setClientFilter('TODOS')
                            setEquipoPage(1)
                          }}
                          className="text-xs font-bold text-[var(--salcot-accent-text)] hover:underline cursor-pointer"
                        >
                          Limpiar filtros
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lista de Equipos QR */}
              {equipos.length === 0 ? (
                <div className="profab-card p-8 sm:p-10 text-center space-y-3">
                  <QrCode className="w-9 h-9 text-[var(--salcot-accent-text)] mx-auto" />
                  <div className="space-y-1">
                    <p className="text-base font-extrabold text-[var(--salcot-text)]">
                      Control de equipos 1 a 1 con etiquetas QR
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] max-w-md mx-auto">
                      Registra cualquier equipo, herramienta o activo con código QR, imprime su etiqueta y lleva su bitácora y próximos mantenimientos al día.
                    </p>
                  </div>
                  {puedeEditar && (
                    <button
                      type="button"
                      onClick={() => setShowNewEquipoModal(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Registrar primera unidad QR</span>
                    </button>
                  )}
                </div>
              ) : filteredEquipos.length === 0 ? (
                <div className="profab-card p-8 text-center space-y-2">
                  <QrCode className="w-8 h-8 text-[var(--salcot-text-muted)] mx-auto" />
                  <p className="text-sm font-bold text-[var(--salcot-text)]">
                    No hay unidades con esos filtros
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {paginatedEquipos.map((eq) => {
                    const st = getEquipoEstado(eq.proximoVencimiento)
                    const opMeta = getOperationalStatusMeta(eq.estadoOperativo)
                    const catMeta = getCategoriaMeta(eq.categoria)

                    const opPill =
                      eq.estadoOperativo === 'EN_BODEGA' || eq.estadoOperativo === 'EN_PRESTAMO'
                        ? 'bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)] border-[var(--salcot-accent)]/25'
                        : eq.estadoOperativo === 'EN_TALLER'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                          : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] border-[var(--salcot-border-strong)]'

                    const alertText =
                      st.code === 'VENCIDO'
                        ? 'text-rose-500'
                        : st.code === 'POR_VENCER'
                          ? 'text-amber-500'
                          : 'text-[var(--salcot-text-muted)]'

                    return (
                      <div
                        key={eq.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedEquipoId(eq.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setSelectedEquipoId(eq.id)
                        }}
                        className="profab-card p-3.5 text-left flex flex-col justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="tabular-nums inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--salcot-text)] bg-[var(--salcot-surface-2)] px-2 py-0.5 rounded-full shrink-0">
                                <QrCode className="w-3 h-3 text-[var(--salcot-accent-text)]" />
                                {eq.codigoQr}
                              </span>
                              <span className="text-[11px] font-semibold text-[var(--salcot-text-muted)] truncate">
                                {catMeta.label}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${opPill}`}
                            >
                              {opMeta.shortLabel}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-[var(--salcot-text)] truncate mt-1.5">
                            {eq.nombre}
                          </h3>
                          <p className="text-[11px] text-[var(--salcot-text-muted)] mt-0.5 truncate">
                            {eq.clienteNombre ? `${eq.clienteNombre} · ` : ''}
                            {eq.ubicacion || 'Sin ubicación'}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-[var(--salcot-border)] flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] text-[var(--salcot-text-muted)] font-semibold">
                              {eq.proximoVencimiento ? 'Próxima revisión' : 'Titularidad'}
                            </p>
                            {eq.proximoVencimiento ? (
                              <p className={`text-xs font-extrabold ${alertText}`}>
                                {st.code === 'VENCIDO' || st.code === 'POR_VENCER'
                                  ? `${st.label} (${formatDateShort(eq.proximoVencimiento)})`
                                  : formatDateShort(eq.proximoVencimiento)}
                              </p>
                            ) : (
                              <p className="text-xs font-bold text-[var(--salcot-text)]">
                                {getPropiedadLabel(eq.propiedad)}
                              </p>
                            )}
                          </div>
                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[var(--salcot-border-strong)] text-xs font-bold text-[var(--salcot-text)] shrink-0">
                            Ver ficha QR →
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {filteredEquipos.length > 0 && (
                <Pagination
                  page={equipoPage}
                  pageSize={equipoPageSize}
                  totalItems={filteredEquipos.length}
                  onPageChange={setEquipoPage}
                  onPageSizeChange={(next) => {
                    setEquipoPageSize(next)
                    setEquipoPage(1)
                  }}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* Modales Catálogo */}
      <ProductoDetailModal
        producto={selectedProducto}
        simbolo={simbolo}
        moneda={moneda}
        canEditCatalog={esAdminODueno}
        canAdjustStock={puedeEditar}
        canQuote={!esSoloLectura}
        busy={actionBusy}
        onClose={() => setSelectedProdId(null)}
        onAdjustStock={handleAdjustStock}
        onEditProduct={(prod) => {
          setSelectedProdId(null)
          setEditingProd(prod)
          setShowProdFormModal(true)
        }}
        onDeleteProduct={(prod) => setPendingDelete({ type: 'CATALOGO', item: prod })}
        onQuoteProduct={handleQuoteProducto}
        onPrintTag={(prod) => openStickersPdf([prod], 'PRODUCTO')}
      />

      <ProductoFormModal
        key={editingProd ? `edit-${editingProd.id}` : `new-${showProdFormModal}`}
        open={showProdFormModal}
        nextNumber={productos.length + 1}
        initialItem={editingProd}
        existingCategories={catalogCategories}
        simbolo={simbolo}
        busy={actionBusy}
        onClose={() => {
          setShowProdFormModal(false)
          setEditingProd(null)
        }}
        onSubmitItem={handleSaveCatalogoItem}
      />

      {/* Modales Equipos QR */}
      <EquipoDetailModal
        equipo={selectedEquipo}
        defaultTecnicoNombre={miembro?.nombreMostrado || usuario?.nombre || ''}
        canUpdateEquipo={puedeEditar}
        canDeleteEquipo={esAdminODueno}
        canQuote={!esSoloLectura}
        busy={actionBusy}
        onClose={() => setSelectedEquipoId(null)}
        onEditEquipo={(eq) => {
          setSelectedEquipoId(null)
          setEditingEquipo(eq)
          setShowNewEquipoModal(true)
        }}
        onAddMaintenance={handleAddMaintenance}
        onUpdateMaintenance={handleUpdateMaintenance}
        onDeleteMaintenance={handleDeleteMaintenance}
        onDeleteEquipo={(eq) => setPendingDelete({ type: 'EQUIPO', item: eq })}
        onPrintSticker={(eq) => openStickersPdf([eq], 'EQUIPO')}
        onOpenPublic={(tokenOrCode) => navigate(`/q/${encodeURIComponent(tokenOrCode)}`)}
        onQuoteRecharge={handleQuoteEquipo}
      />

      <EquipoFormModal
        key={editingEquipo ? `edit-eq-${editingEquipo.id}` : `new-eq-${showNewEquipoModal}`}
        open={showNewEquipoModal}
        equipo={editingEquipo}
        existingCategories={existingEquipoCategories}
        nextNumber={nextEquipoNumber}
        defaultCategory="EQUIPO"
        busy={actionBusy}
        onClose={() => {
          setShowNewEquipoModal(false)
          setEditingEquipo(null)
        }}
        onSave={handleSaveEquipo}
      />

      <QrScannerDemoModal
        open={showScanner}
        equipos={modules.equiposQr ? equipos : []}
        productos={modules.catalogoStock ? productos : []}
        onClose={() => setShowScanner(false)}
        onSelectEquipo={(eq) => {
          setShowScanner(false)
          setSelectedEquipoId(eq.id)
        }}
        onSelectProducto={(prod) => {
          setShowScanner(false)
          setSelectedProdId(prod.id)
        }}
      />

      {/* Modal rápido de configuración de módulos */}
      {showModulesModal && canManageModules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modulos-modal-title"
          onClick={() => setShowModulesModal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="modulos-modal-title"
                  className="text-base sm:text-lg font-extrabold text-[var(--salcot-text)]"
                >
                  Módulos de inventario
                </h2>
                <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
                  Se guarda para todo el equipo de tu negocio. También puedes cambiarlo en Mi Negocio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModulesModal(false)}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ModulosConfigCard compact />

            <button
              type="button"
              onClick={() => setShowModulesModal(false)}
              className="w-full py-2.5 px-4 rounded-xl profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
            >
              Listo
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.type === 'CATALOGO'
            ? '¿Eliminar ítem del catálogo?'
            : '¿Eliminar unidad QR?'
        }
        message={
          pendingDelete?.type === 'CATALOGO'
            ? `Se archivará "${pendingDelete.item?.nombre}" de tu catálogo (las cotizaciones históricas no se verán afectadas).`
            : `Se dará de baja la unidad ${pendingDelete?.item?.codigoQr} (${pendingDelete?.item?.nombre}).`
        }
        confirmLabel="Eliminar"
        busy={actionBusy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={executeConfirmedDelete}
      />

      {/* Vista previa PDF etiquetas */}
      <PdfPreviewDialog
        dialogRef={pdfDialogRef}
        title={pdfTitle}
        previewUrl={pdfUrl}
        fileName={pdfFileName}
        loading={generatingPdf}
        onClose={() => {
          setPdfUrl('')
        }}
      />
    </div>
  )
}
