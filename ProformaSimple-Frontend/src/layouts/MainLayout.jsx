import { createElement } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  FilePlus2,
  ReceiptText,
  Settings,
  LogOut,
  Crown,
  Moon,
  Sun,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useTheme } from '../hooks/useTheme.js'

const NAV_TABS = [
  { to: '/', label: 'Nueva Proforma', mobileLabel: 'Cotizar', icon: FilePlus2, end: true },
  { to: '/historial', label: 'Historial y Saldos', mobileLabel: 'Saldos', icon: ReceiptText, end: false },
  { to: '/negocio', label: 'Mi Negocio', mobileLabel: 'Negocio', icon: Settings, end: false },
]

export default function MainLayout() {
  const { negocio, suscripcion, usuario, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const esPro = suscripcion?.plan === 'PRO'
  const usados = Number(suscripcion?.documentosUsadosMes ?? 0)
  const limite = suscripcion?.limiteDocumentosMes ?? 5

  const iniciales = (negocio?.nombre || usuario?.correo || 'P')
    .trim()
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="profab-shell min-h-screen profab-canvas flex flex-col">
      {/* HEADER SUPERIOR ESTILO NAVBAR + RIBBON */}
      <header className="profab-header sticky top-0 z-40">
        {/* Nivel 1: Barra principal púrpura oscuro */}
        <div className="profab-topbar text-white">
          <div className="profab-frame mx-auto h-14 flex items-center justify-between gap-3">
            {/* Marca izquierda */}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
            >
              <img
                src="/proformasimple-icon.svg"
                alt="ProformaSimple"
                className="w-8 h-8 shadow-md ring-1 ring-white/20 group-hover:scale-105 transition"
              />
              <span className="text-lg sm:text-xl tracking-tight leading-none">
                <strong className="font-extrabold text-white">Proforma</strong>
                <span className="font-medium text-violet-300">Simple</span>
              </span>
              <span className="hidden sm:inline-block h-4 w-px bg-white/20 mx-1" />
              <span className="hidden sm:inline-block text-sm font-medium text-white/90 truncate">
                Control de Proformas y Abonos
              </span>
            </button>

            {/* Controles derecha: Plan + Perfil + Salir */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/suscripcion')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold border transition cursor-pointer ${
                  esPro
                    ? 'bg-amber-400/15 border-amber-300/40 text-amber-200 hover:bg-amber-400/25'
                    : usados >= limite
                      ? 'bg-rose-500/20 border-rose-400/40 text-rose-100 hover:bg-rose-500/30'
                      : 'bg-white/10 border-white/15 text-violet-100 hover:bg-white/20'
                }`}
              >
                {esPro && <Crown className="w-3 h-3 text-amber-300" />}
                <span>{esPro ? 'Plan Pro' : `${usados} / ${limite} docs`}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="p-2 text-violet-100 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 transition cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <span className="hidden sm:inline-block h-5 w-px bg-white/15" />

              <button
                type="button"
                onClick={() => navigate('/negocio')}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 hover:bg-white/10 transition cursor-pointer"
                title="Configuración del negocio"
              >
                <span className="w-8 h-8 bg-violet-500/40 border border-violet-300/40 flex items-center justify-center text-xs font-extrabold text-white">
                  {iniciales}
                </span>
                <div className="hidden sm:block text-left leading-tight max-w-[160px]">
                  <p className="text-xs font-bold text-white truncate">
                    {negocio?.nombre || 'Mi Negocio'}
                  </p>
                  <p className="text-[11px] text-violet-200/80 truncate">
                    {usuario?.correo}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="p-2 text-violet-200 hover:text-white hover:bg-white/15 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Nivel 2: Pestañas horizontales (Desktop) */}
        <div className="profab-tabs hidden md:block">
          <div className="profab-frame mx-auto flex items-center gap-2">
            {NAV_TABS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative px-4 py-2.5 text-[13px] font-bold transition ${
                    isActive
                      ? 'text-violet-900'
                      : 'text-slate-600 hover:text-violet-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{label}</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[3px] bg-[#7316a8]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>

      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 pb-24 md:pb-12">
        <div className="profab-content mx-auto max-w-6xl px-4 py-5 sm:px-6 md:py-7">
          <Outlet />
        </div>
      </main>

      {/* NAVEGACIÓN INFERIOR FIJA EN MÓVIL */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-violet-200/80 safe-bottom px-3 pt-1.5 shadow-[0_-6px_20px_rgba(46,16,101,0.08)]">
        <div className="grid grid-cols-3 gap-1.5 max-w-md mx-auto">
          {NAV_TABS.map(({ to, mobileLabel, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-bold transition ${
                  isActive
                    ? 'text-violet-900 bg-violet-100/90'
                    : 'text-slate-500 hover:text-violet-800'
                }`
              }
            >
              {createElement(icon, { 'aria-hidden': true, className: 'w-5 h-5' })}
              <span>{mobileLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}