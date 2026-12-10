import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  FileText,
  Send,
  Wallet,
  ArrowRight,
  Loader2,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useTheme } from '../hooks/useTheme.js'

export default function AuthPage() {
  const { login, register } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [mode, setMode] = useState('login')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [nombreNegocio, setNombreNegocio] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const data =
        mode === 'login'
          ? await login(correo, contrasena)
          : await register(correo, contrasena, nombreNegocio)

      if (data?.usuario?.onboardingCompleto) {
        navigate('/', { replace: true })
      } else {
        navigate('/onboarding', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = async (demoEmail) => {
    setError('')
    setSubmitting(true)
    try {
      const data = await login(demoEmail, 'Demo1234!')
      navigate(data?.usuario?.onboardingCompleto ? '/' : '/onboarding', {
        replace: true,
      })
    } catch (err) {
      setError(
        err.message ||
          'No se pudo iniciar con el usuario demo. Asegúrate de ejecutar npm run db:setup en el backend.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen profab-canvas grid lg:grid-cols-12 relative">
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        className="fixed top-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-violet-200 text-violet-900 hover:bg-violet-50 text-xs font-bold shadow-xs transition cursor-pointer"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        <span className="hidden sm:inline">{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
      </button>
      {/* Panel izquierdo púrpura elegante (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 bg-gradient-to-br from-[#240B4C] via-[#3B1278] to-[#4C1D95] text-white p-12 xl:p-16 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 18%, #a78bfa 0%, transparent 45%), radial-gradient(circle at 84% 82%, #34d399 0%, transparent 42%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/proformasimple-icon.svg"
            alt="ProformaSimple"
            className="w-11 h-11 shadow-lg ring-1 ring-white/20"
          />
          <div>
            <span className="text-xl tracking-tight leading-none">
              <strong className="font-extrabold text-white">Proforma</strong>
              <span className="font-medium text-violet-300">Simple</span>
            </span>
            <p className="text-xs text-violet-200/90 mt-0.5">Control de Proformas y Abonos</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-8 my-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-violet-100">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Hecho para técnicos y talleres independientes
          </div>

          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.12]">
            Cotiza en 30 segundos.{' '}
            <span className="text-violet-200">Cobra con total claridad.</span>
          </h1>

          <p className="text-violet-100/85 text-base leading-relaxed">
            Envía proformas formales en PDF por WhatsApp y lleva la tarjeta de saldos de cada
            cliente sin cuadernos ni apps contables pesadas.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 p-4 space-y-2">
              <FileText className="w-5 h-5 text-violet-200" />
              <p className="text-sm font-bold">PDF instantáneo</p>
              <p className="text-xs text-violet-200/80 leading-relaxed">
                Proforma, estado de cuenta y recibo con sello PAGADO automático.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 p-4 space-y-2">
              <Send className="w-5 h-5 text-emerald-300" />
              <p className="text-sm font-bold">Envío por WhatsApp</p>
              <p className="text-xs text-violet-200/80 leading-relaxed">
                Un toque para compartir el PDF directo al WhatsApp de tu cliente.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 p-4 space-y-2">
              <Wallet className="w-5 h-5 text-amber-300" />
              <p className="text-sm font-bold">Tarjeta de saldos</p>
              <p className="text-xs text-violet-200/80 leading-relaxed">
                Controla adelantos, abonos parciales y dinero pendiente en la calle.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-violet-200/80">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Plan gratis incluido
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Móvil y escritorio
          </span>
        </div>
      </div>

      {/* Panel derecho: Formulario */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-5 py-8 sm:px-10 md:px-14">
        <div className="w-full max-w-md mx-auto profab-card rounded-3xl p-6 sm:p-8 space-y-6">
          {/* Marca en móvil */}
          <div className="lg:hidden flex items-center gap-3">
            <img src="/proformasimple-icon.svg" alt="ProformaSimple" className="w-10 h-10 shadow-sm" />
            <div>
              <h1 className="text-xl tracking-tight leading-none">
                <strong className="font-extrabold text-[#2E1065]">Proforma</strong>
                <span className="font-medium text-violet-600">Simple</span>
              </h1>
              <p className="text-xs text-slate-500">Control de Proformas y Abonos</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="w-1.5 h-11 rounded-full bg-violet-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {mode === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta gratis'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {mode === 'login'
                  ? 'Ingresa a tu taller para cotizar y gestionar tus cobros.'
                  : 'Configura tu negocio en menos de 1 minuto.'}
              </p>
            </div>
          </div>

          {/* Selector Login / Registro */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-violet-100/70">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`py-2.5 text-sm font-bold rounded-xl transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-violet-900 shadow-xs'
                  : 'text-slate-600 hover:text-violet-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`py-2.5 text-sm font-bold rounded-xl transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-violet-900 shadow-xs'
                  : 'text-slate-600 hover:text-violet-900'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Nombre de tu negocio o técnico
                </label>
                <input
                  type="text"
                  value={nombreNegocio}
                  onChange={(e) => setNombreNegocio(e.target.value)}
                  placeholder="Ej. Taller Frío Express"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 transition"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tecnico@ejemplo.com"
                className="w-full px-4 py-3 rounded-xl bg-white border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full px-4 py-3 rounded-xl bg-white border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'login' ? 'Entrar a ProformaSimple' : 'Continuar a mi negocio'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Acceso rápido a cuentas de prueba */}
          <div className="pt-4 border-t border-violet-100 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Probar con cuentas demo
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('demo@profab.app')}
                className="text-left p-3 rounded-xl bg-violet-50/70 hover:bg-violet-100/80 border border-violet-200/70 transition cursor-pointer"
              >
                <p className="text-xs font-bold text-violet-950">Taller Frío Express</p>
                <p className="text-[11px] text-violet-700/80 mt-0.5">Plan Gratis • CRC ₡</p>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('pro@profab.app')}
                className="text-left p-3 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/70 transition cursor-pointer"
              >
                <p className="text-xs font-bold text-emerald-950">Electricidad Solís</p>
                <p className="text-[11px] text-emerald-700/80 mt-0.5">Plan Pro • USD $</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}