import { createElement, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Boxes,
  Check,
  ChevronDown,
  Crown,
  FilePlus2,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  Package,
  Plus,
  QrCode,
  ReceiptText,
  ScanLine,
  Settings,
  Store,
  Sun,
  Users,
  X,
} from 'lucide-react'
import Toast from '../components/Toast.jsx'
import WhatsNewModal from '../components/common/WhatsNewModal.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useInventoryModules } from '../hooks/useInventoryModules.js'
import { useTheme } from '../hooks/useTheme.js'
import { getRolMeta } from '../utils/roles.js'

export default function MainLayout() {
  const {
    negocio,
    suscripcion,
    usuario,
    rol,
    misNegocios,
    esAdminODueno,
    esSoloLectura,
    cambiarNegocio,
    aceptarInvitacion,
    logout,
  } = useAuth()
  const { modules: invModules } = useInventoryModules()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  // Menú selector de negocio + unirse con código
  const [showBizMenu, setShowBizMenu] = useState(false)
  const [switchingId, setSwitchingId] = useState(null)
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [toast, setToast] = useState(null)
  const bizMenuRef = useRef(null)

  useEffect(() => {
    if (!showBizMenu) return
    const handleOutside = (e) => {
      if (bizMenuRef.current && !bizMenuRef.current.contains(e.target)) {
        setShowBizMenu(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [showBizMenu])

  const showInventarioNav = invModules.catalogoStock || invModules.equiposQr
  const inventarioNavMeta =
    invModules.catalogoStock && invModules.equiposQr
      ? { label: 'Inventario', mobileLabel: 'Inventario', icon: Package }
      : invModules.catalogoStock
        ? { label: 'Catálogo', mobileLabel: 'Catálogo', icon: Boxes }
        : { label: 'Equipos QR', mobileLabel: 'Equipos', icon: QrCode }

  const desktopTabs = [
    ...(!esSoloLectura
      ? [{ to: '/', label: 'Nueva cotización', icon: FilePlus2, end: true }]
      : []),
    { to: '/historial', label: 'Historial y saldos', icon: ReceiptText, end: false },
    ...(showInventarioNav
      ? [{ to: '/inventario', label: inventarioNavMeta.label, icon: inventarioNavMeta.icon, end: false }]
      : []),
    {
      to: '/negocio',
      label: esAdminODueno ? 'Mi negocio' : 'Equipo y cuenta',
      icon: esAdminODueno ? Store : Users,
      end: false,
    },
  ]

  const esPro = suscripcion?.plan === 'PRO'
  const usados = Number(suscripcion?.documentosUsadosMes ?? 0)
  const limite = suscripcion?.limiteDocumentosMes ?? 5
  const rolMeta = getRolMeta(rol)

  const iniciales = (negocio?.nombre || usuario?.correo || 'S')
    .trim()
    .slice(0, 2)
    .toUpperCase()

  const handleSwitchBusiness = async (targetId) => {
    if (Number(targetId) === Number(negocio?.id)) {
      setShowBizMenu(false)
      return
    }
    setSwitchingId(targetId)
    try {
      const nextSession = await cambiarNegocio(targetId)
      setShowBizMenu(false)
      setToast({
        type: 'success',
        message: `Cambiaste a ${nextSession?.negocio?.nombre || 'negocio seleccionado'}.`,
      })
      if (nextSession?.rol === 'LECTURA') {
        navigate('/historial')
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'No se pudo cambiar de negocio.',
      })
    } finally {
      setSwitchingId(null)
    }
  }

  const handleQuickJoin = async (e) => {
    e.preventDefault()
    if (!joinCode.trim()) return
    setJoining(true)
    try {
      const res = await aceptarInvitacion(joinCode.trim())
      setJoinCode('')
      setShowJoinModal(false)
      setToast({
        type: 'success',
        message: `¡Te uniste al equipo de ${res?.joined?.negocioNombre || 'nuevo negocio'}!`,
      })
      if (res?.joined?.rol === 'LECTURA') {
        navigate('/historial')
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Código inválido o vencido.',
      })
    } finally {
      setJoining(false)
    }
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
      setShowLogoutConfirm(false)
    }
  }

  const mobileColsCount =
    1 +
    (showInventarioNav ? 2 : 0) +
    (!esSoloLectura ? 1 : 0) +
    1
  const mobileGridClass =
    mobileColsCount === 5
      ? 'grid-cols-5'
      : mobileColsCount === 4
        ? 'grid-cols-4'
        : mobileColsCount === 3
          ? 'grid-cols-3'
          : 'grid-cols-2'

  return (
    <div className="profab-shell min-h-screen profab-canvas flex flex-col">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <WhatsNewModal />

      {/* HEADER SUPERIOR ESTILO YOUTUBE STUDIO / TWITCH */}
      <header className="profab-header sticky top-0 z-40">
        <div className="profab-topbar">
          <div className="profab-frame mx-auto h-14 flex items-center justify-between gap-3">
            {/* Marca izquierda */}
            <button
              type="button"
              onClick={() => navigate(esSoloLectura ? '/historial' : '/')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
            >
              <img
                src="/salcot-logo.png"
                alt="Salcot"
                className="w-9 h-9 object-contain group-hover:scale-105 transition"
              />
              <span className="text-lg sm:text-xl tracking-tight leading-none font-extrabold text-[var(--salcot-text)]">
                Sal<span className="text-[var(--salcot-emerald)]">cot</span>
              </span>
              <span className="hidden md:inline-block h-4 w-px bg-[var(--salcot-border-strong)] mx-1" />
              <span className="hidden md:inline-block text-xs font-semibold text-[var(--salcot-text-muted)] truncate">
                Saldos y Cotizaciones
              </span>
            </button>

            {/* Controles derecha */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {showInventarioNav && (
                <button
                  type="button"
                  onClick={() => navigate('/inventario?scan=1')}
                  title="Escanear código"
                  aria-label="Escanear código"
                  className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--salcot-accent-soft)] hover:opacity-90 text-[var(--salcot-accent-text)] border border-[var(--salcot-accent)]/30 text-xs font-extrabold transition cursor-pointer"
                >
                  <ScanLine className="w-4 h-4 shrink-0" />
                  <span>Escanear</span>
                </button>
              )}

              {esAdminODueno && (
                <button
                  type="button"
                  onClick={() => navigate('/suscripcion')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                    esPro
                      ? 'bg-[var(--salcot-surface-2)] border-[var(--salcot-border-strong)] text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-hover)]'
                      : usados >= limite
                        ? 'bg-[var(--salcot-surface-2)] border-rose-500/40 text-rose-600 dark:text-rose-400'
                        : 'bg-[var(--salcot-surface-2)] border-[var(--salcot-border)] text-[var(--salcot-text-2)] hover:bg-[var(--salcot-surface-hover)]'
                  }`}
                >
                  {esPro && <Crown className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />}
                  <span>{esPro ? 'Pro' : `${usados}/${limite} docs`}</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] text-[var(--salcot-text-2)] hover:text-[var(--salcot-text)] border border-[var(--salcot-border)] transition cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4 text-[var(--salcot-text)]" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Selector de Negocio Activo / Equipo */}
              <div className="relative" ref={bizMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowBizMenu((v) => !v)}
                  className="flex items-center gap-2 pl-0.5 pr-1.5 sm:pr-2.5 py-0.5 rounded-full hover:bg-[var(--salcot-surface-2)] transition cursor-pointer"
                  title="Cambiar de negocio o gestionar equipo"
                >
                  <span className="w-8 h-8 rounded-full p-[2px] bg-gradient-to-tr from-[#7c3aed] via-[#a855f7] to-[#10b981] shrink-0">
                    <span className="w-full h-full rounded-full bg-[var(--salcot-surface)] flex items-center justify-center overflow-hidden text-[11px] font-extrabold text-[var(--salcot-text)]">
                      {negocio?.logoUrl ? (
                        <img
                          src={negocio.logoUrl}
                          alt={negocio.nombre || 'Logo'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        iniciales
                      )}
                    </span>
                  </span>
                  <div className="hidden sm:block text-left leading-tight max-w-[155px]">
                    <p className="text-xs font-bold text-[var(--salcot-text)] truncate">
                      {negocio?.nombre || 'Mi Negocio'}
                    </p>
                    <p className="text-[10px] font-semibold text-[var(--salcot-text-muted)] truncate">
                      {rolMeta.shortLabel} · {usuario?.nombre || usuario?.correo}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--salcot-text-muted)] shrink-0" />
                </button>

                {showBizMenu && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-2xl p-2 z-50 space-y-1.5">
                    <div className="px-2.5 py-1.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
                        Mis negocios ({misNegocios.length || 1})
                      </p>
                    </div>

                    <div className="max-h-56 overflow-y-auto space-y-1">
                      {(misNegocios.length > 0
                        ? misNegocios
                        : [
                            {
                              id: negocio?.id,
                              nombre: negocio?.nombre || 'Mi Negocio',
                              logoUrl: negocio?.logoUrl,
                              rol,
                            },
                          ]
                      ).map((biz) => {
                        const active = Number(biz.id) === Number(negocio?.id)
                        const bRol = getRolMeta(biz.rol)
                        const busy = switchingId === biz.id
                        return (
                          <button
                            key={biz.id}
                            type="button"
                            disabled={busy}
                            onClick={() => handleSwitchBusiness(biz.id)}
                            className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                              active
                                ? 'bg-[var(--salcot-accent-soft)] border border-[var(--salcot-accent)]/30'
                                : 'hover:bg-[var(--salcot-surface-2)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[var(--salcot-text)] truncate">
                                {biz.nombre}
                              </p>
                              <p className="text-[10px] font-semibold text-[var(--salcot-text-muted)]">
                                Rol: {bRol.label}
                              </p>
                            </div>
                            {busy ? (
                              <Loader2 className="w-4 h-4 animate-spin text-[var(--salcot-accent-text)] shrink-0" />
                            ) : active ? (
                              <Check className="w-4 h-4 text-[var(--salcot-accent-text)] shrink-0" />
                            ) : null}
                          </button>
                        )
                      })}
                    </div>

                    <div className="border-t border-[var(--salcot-border)] pt-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowBizMenu(false)
                          navigate('/negocio?tab=equipo')
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] transition cursor-pointer"
                      >
                        <Users className="w-4 h-4 text-[var(--salcot-accent-text)]" />
                        <span>{esAdminODueno ? 'Equipo e invitaciones' : 'Mi equipo'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowBizMenu(false)
                          setShowJoinModal(true)
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] transition cursor-pointer"
                      >
                        <KeyRound className="w-4 h-4 text-emerald-500" />
                        <span>Unirme con código</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowBizMenu(false)
                          navigate('/negocio?tab=cuenta')
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-[var(--salcot-text-2)] hover:bg-[var(--salcot-surface-2)] transition cursor-pointer"
                      >
                        <Settings className="w-4 h-4" />
                        <span>Configurar cuenta</span>
                      </button>

                      <div className="my-1 border-t border-[var(--salcot-border)]" />

                      <button
                        type="button"
                        onClick={() => {
                          setShowBizMenu(false)
                          setShowLogoutConfirm(true)
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Cerrar sesión</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Nivel 2: Tabs horizontales (Desktop) */}
        <div className="profab-tabs hidden md:block">
          <div className="profab-frame mx-auto flex items-center gap-1">
            {desktopTabs.map(({ to, label, icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `salcot-tab-btn px-4 ${isActive ? 'salcot-tab-btn--active' : ''}`
                }
              >
                {createElement(icon, { className: 'w-4 h-4', 'aria-hidden': true })}
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 pb-24 md:pb-12">
        <div className="profab-content mx-auto max-w-6xl px-3.5 py-4 sm:px-6 md:py-7">
          <Outlet key={negocio?.id || 'default'} />
        </div>
      </main>

      {/* NAVEGACIÓN INFERIOR MÓVIL */}
      <nav
        aria-label="Navegación principal"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 safe-bottom border-t border-[var(--salcot-border)]"
        style={{
          background: 'var(--salcot-nav-bg)',
        }}
      >
        <div className={`grid items-center h-[3.85rem] px-1.5 ${mobileGridClass}`}>
          <NavLink
            to="/historial"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold transition ${
                isActive ? 'text-[var(--salcot-text)]' : 'text-[var(--salcot-text-muted)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <ReceiptText
                  aria-hidden="true"
                  className={`w-5 h-5 ${isActive ? 'text-[var(--salcot-accent-text)] stroke-[2.3]' : ''}`}
                />
                <span>{invModules.equiposQr ? 'Saldos' : 'Historial'}</span>
              </>
            )}
          </NavLink>

          {showInventarioNav && (
            <NavLink
              to="/inventario"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold transition ${
                  isActive ? 'text-[var(--salcot-text)]' : 'text-[var(--salcot-text-muted)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {createElement(inventarioNavMeta.icon, {
                    'aria-hidden': true,
                    className: `w-5 h-5 ${isActive ? 'text-[var(--salcot-accent-text)] stroke-[2.3]' : ''}`,
                  })}
                  <span>{inventarioNavMeta.mobileLabel}</span>
                </>
              )}
            </NavLink>
          )}

          {!esSoloLectura && (
            <NavLink
              to="/"
              end
              aria-label="Nueva cotización"
              className="flex flex-col items-center justify-center"
            >
              {({ isActive }) => (
                <span
                  className={`inline-flex items-center justify-center gap-1 h-9 px-3.5 rounded-full font-extrabold text-xs transition ${
                    isActive
                      ? 'profab-btn-primary text-white shadow-md'
                      : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text)] border border-[var(--salcot-border-strong)] hover:bg-[var(--salcot-surface-hover)]'
                  }`}
                >
                  <Plus aria-hidden="true" className="w-4 h-4 stroke-[2.6]" />
                  <span>Cotizar</span>
                </span>
              )}
            </NavLink>
          )}

          {showInventarioNav && (
            <button
              type="button"
              onClick={() => navigate('/inventario?scan=1')}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] transition cursor-pointer"
            >
              <ScanLine aria-hidden="true" className="w-5 h-5" />
              <span>Escanear</span>
            </button>
          )}

          <NavLink
            to="/negocio"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold transition ${
                isActive ? 'text-[var(--salcot-text)]' : 'text-[var(--salcot-text-muted)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Store
                  aria-hidden="true"
                  className={`w-5 h-5 ${isActive ? 'text-[var(--salcot-accent-text)] stroke-[2.3]' : ''}`}
                />
                <span>Negocio</span>
              </>
            )}
          </NavLink>
        </div>
      </nav>

      {/* MODAL RÁPIDO PARA UNIRSE CON CÓDIGO DE INVITACIÓN */}
      {showJoinModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !joining && setShowJoinModal(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleQuickJoin}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[var(--salcot-text)]">
                  Unirme con código
                </h2>
                <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
                  Escribe el código que te envió el dueño o administrador (ej. 84K-29P).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="p-1 text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              autoFocus
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="84K-29P"
              className="salcot-input text-center text-base font-extrabold font-mono-num tracking-widest uppercase"
            />

            <button
              type="submit"
              disabled={joining || !joinCode.trim()}
              className="w-full py-3 px-4 rounded-xl profab-btn-primary text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {joining && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{joining ? 'Verificando...' : 'Unirme al negocio'}</span>
            </button>
          </form>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN PARA CERRAR SESIÓN */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          onClick={() => !loggingOut && setShowLogoutConfirm(false)}
          className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

            <div className="space-y-1.5">
              <h2
                id="logout-confirm-title"
                className="text-lg font-extrabold text-[var(--salcot-text)]"
              >
                ¿Cerrar sesión?
              </h2>
              <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
                Saldrás de <strong className="text-[var(--salcot-text)]">{negocio?.nombre || usuario?.correo}</strong>.
                Podrás volver a entrar cuando quieras con tu correo y contraseña.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
                className="py-2.5 px-4 rounded-xl salcot-btn-secondary text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleConfirmLogout}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-60"
              >
                {loggingOut ? 'Saliendo...' : 'Cerrar sesión'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
