import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Eye,
  EyeOff,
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

const MIN_PASSWORD_LENGTH = 8

export default function AuthPage() {
  const { login, register } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [mode, setMode] = useState('login')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [nombreNegocio, setNombreNegocio] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setConfirmarContrasena('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  const passwordsMatch =
    confirmarContrasena.length > 0 && contrasena === confirmarContrasena
  const passwordsMismatch =
    confirmarContrasena.length > 0 && contrasena !== confirmarContrasena

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (mode === 'register') {
      if (contrasena.length < MIN_PASSWORD_LENGTH) {
        setError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
        return
      }
      if (contrasena !== confirmarContrasena) {
        setError('Las contraseñas no coinciden. Verifica que ambas sean iguales.')
        return
      }
    }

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

  return (
    <div className="min-h-screen profab-canvas grid lg:grid-cols-12 relative">
      {/* Botón de tema en escritorio */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        className="hidden lg:inline-flex fixed top-4 right-4 z-30 items-center gap-1.5 px-3 py-2 bg-white border border-violet-200 text-violet-900 hover:bg-violet-50 text-xs font-bold shadow-xs transition cursor-pointer"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        <span>{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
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
            src="/salcot-icon.svg"
            alt="Salcot"
            className="w-11 h-11 shadow-lg ring-1 ring-white/20"
          />
          <div>
            <span className="text-2xl tracking-tight leading-none">
              <strong className="font-extrabold text-white">Sal</strong>
              <span className="font-semibold text-emerald-300">cot</span>
            </span>
            <p className="text-xs text-violet-200/90 mt-0.5">Saldos y Cotizaciones</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-8 my-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/10 border border-white/15 text-xs font-semibold text-violet-100">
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
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 p-4 space-y-2">
              <FileText className="w-5 h-5 text-violet-200" />
              <p className="text-sm font-bold">PDF instantáneo</p>
              <p className="text-xs text-violet-200/80 leading-relaxed">
                Proforma, estado de cuenta y recibo con sello PAGADO automático.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 p-4 space-y-2">
              <Send className="w-5 h-5 text-emerald-300" />
              <p className="text-sm font-bold">Envío por WhatsApp</p>
              <p className="text-xs text-violet-200/80 leading-relaxed">
                Un toque para compartir el PDF directo al WhatsApp de tu cliente.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 p-4 space-y-2">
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
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-4 py-6 sm:px-10 md:px-14">
        <div className="w-full max-w-md mx-auto profab-card p-6 sm:p-8 space-y-6">
          {/* Marca + toggle de tema en móvil (nunca se recorta) */}
          <div className="lg:hidden flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img src="/salcot-icon.svg" alt="Salcot" className="w-10 h-10 shadow-sm shrink-0" />
              <div className="min-w-0">
                <h1 className="text-2xl tracking-tight leading-none">
                  <strong className="font-extrabold text-[#2E1065]">Sal</strong>
                  <span className="font-semibold text-emerald-600">cot</span>
                </h1>
                <p className="text-xs text-slate-500 truncate">Saldos y Cotizaciones</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 bg-violet-50 border border-violet-200 text-violet-900 hover:bg-violet-100 text-xs font-bold shrink-0 cursor-pointer transition"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden xs:inline">{isDark ? 'Claro' : 'Oscuro'}</span>
            </button>
          </div>

          <div className="flex items-start gap-3">
            <span className="w-1.5 h-11 bg-violet-700 shrink-0 mt-0.5" />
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
          <div className="grid grid-cols-2 p-1 bg-violet-100/70">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2.5 text-sm font-bold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-violet-900 shadow-xs'
                  : 'text-slate-600 hover:text-violet-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2.5 text-sm font-bold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-violet-900 shadow-xs'
                  : 'text-slate-600 hover:text-violet-900'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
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
                  className="w-full px-4 py-3 bg-white border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 transition"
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
                className="w-full px-4 py-3 bg-white border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? MIN_PASSWORD_LENGTH : 1}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  placeholder={
                    mode === 'register'
                      ? `Mínimo ${MIN_PASSWORD_LENGTH} caracteres`
                      : 'Ingresa tu contraseña'
                  }
                  className="w-full px-4 py-3 pr-11 bg-white border border-violet-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-violet-800 cursor-pointer transition"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {mode === 'register' && contrasena.length > 0 && (
                <p
                  className={`mt-1.5 text-xs font-semibold ${
                    contrasena.length >= MIN_PASSWORD_LENGTH
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {contrasena.length >= MIN_PASSWORD_LENGTH
                    ? `✓ Cumple con el mínimo de ${MIN_PASSWORD_LENGTH} caracteres`
                    : `Te faltan ${MIN_PASSWORD_LENGTH - contrasena.length} caracteres (mínimo ${MIN_PASSWORD_LENGTH})`}
                </p>
              )}
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    value={confirmarContrasena}
                    onChange={(e) => setConfirmarContrasena(e.target.value)}
                    placeholder="Repite tu contraseña"
                    className={`w-full px-4 py-3 pr-11 bg-white border text-sm focus:outline-none focus:ring-2 transition ${
                      passwordsMismatch
                        ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                        : passwordsMatch
                          ? 'border-emerald-400 focus:ring-emerald-500/20 focus:border-emerald-500'
                          : 'border-violet-200/80 focus:ring-violet-600/20 focus:border-violet-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar confirmación de contraseña'
                        : 'Ver confirmación de contraseña'
                    }
                    title={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-violet-800 cursor-pointer transition"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {passwordsMismatch && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-700">
                    Las contraseñas no coinciden.
                  </p>
                )}
                {passwordsMatch && (
                  <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                    ✓ Las contraseñas coinciden
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'login' ? 'Entrar a Salcot' : 'Continuar a mi negocio'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
