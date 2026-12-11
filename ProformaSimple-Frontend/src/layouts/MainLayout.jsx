import { createElement, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  FilePlus2,
  ReceiptText,
  Store,
  LogOut,
  Crown,
  Moon,
  Sun,
  Plus,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useTheme } from '../hooks/useTheme.js'

const DESKTOP_TABS = [
  { to: '/', label: 'Nueva cotización', icon: FilePlus2, end: true },
  { to: '/historial', label: 'Historial y saldos', icon: ReceiptText, end: false },
  { to: '/negocio', label: 'Mi negocio', icon: Store, end: false },
]

export default function MainLayout() {
  const { negocio, suscripcion, usuario, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const esPro = suscripcion?.plan === 'PRO'
  const usados = Number(suscripcion?.documentosUsadosMes ?? 0)
  const limite = suscripcion?.limiteDocumentosMes ?? 5

  const iniciales = (negocio?.nombre || usuario?.correo || 'S')
    .trim()
    .slice(0, 2)
    .toUpperCase()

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

  return (
    <div className="profab-shell min-h-screen profab-canvas flex flex-col">
      {/* HEADER SUPERIOR ESTILO YOUTUBE STUDIO / TWITCH */}
      <header className="profab-header sticky top-0 z-40">
        <div className="profab-topbar">
          <div className="profab-frame mx-auto h-14 flex items-center justify-between gap-3">
            {/* Marca izquierda */}
            <button
              type="button"
              onClick={() => navigate('/')}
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

            {/* Controles derecha: pills y botones circulares limpios */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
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

              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] text-[var(--salcot-text-2)] hover:text-[var(--salcot-text)] border border-[var(--salcot-border)] transition cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4 text-[var(--salcot-text)]" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => navigate('/negocio')}
                className="flex items-center gap-2.5 pl-0.5 pr-1 sm:pr-2.5 py-0.5 rounded-full hover:bg-[var(--salcot-surface-2)] transition cursor-pointer"
                title="Configuración del negocio"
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
                  <p className="text-[11px] text-[var(--salcot-text-muted)] truncate">
                    {usuario?.correo}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Nivel 2: Tabs horizontales estilo YouTube Studio / Twitch (Desktop) */}
        <div className="profab-tabs hidden md:block">
          <div className="profab-frame mx-auto flex items-center gap-1">
            {DESKTOP_TABS.map(({ to, label, icon, end }) => (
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
          <Outlet />
        </div>
      </main>

      {/* NAVEGACIÓN INFERIOR MÓVIL ESTILO TWITCH / YOUTUBE STUDIO */}
      <nav
        aria-label="Navegación principal"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 safe-bottom border-t border-[var(--salcot-border)]"
        style={{
          background: 'var(--salcot-nav-bg)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
        }}
      >
        <div className="grid grid-cols-3 items-center h-[3.85rem] px-2">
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
                <span>Saldos</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/"
            end
            aria-label="Nueva cotización"
            className="flex flex-col items-center justify-center"
          >
            {({ isActive }) => (
              <span
                className={`inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full font-extrabold text-xs transition ${
                  isActive
                    ? 'profab-btn-primary text-white shadow-md'
                    : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text)] border border-[var(--salcot-border-strong)] hover:bg-[var(--salcot-surface-hover)]'
                }`}
              >
                <Plus aria-hidden="true" className="w-5 h-5 stroke-[2.6]" />
                <span>Cotizar</span>
              </span>
            )}
          </NavLink>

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
      {/* MODAL DE CONFIRMACIÓN PARA CERRAR SESIÓN */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          onClick={() => !loggingOut && setShowLogoutConfirm(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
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
