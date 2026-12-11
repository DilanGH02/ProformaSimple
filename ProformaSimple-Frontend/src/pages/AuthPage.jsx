import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Lock, Mail, Moon, Store, Sun } from 'lucide-react'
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
    <div className="salcot-auth-backdrop min-h-screen text-[var(--salcot-text)] flex flex-col">
      {/* Textura arquitectónica sutil */}
      <div className="salcot-auth-grid" aria-hidden="true" />
      <div className="salcot-auth-glow" aria-hidden="true" />

      {/* Barra superior limpia */}
      <header className="relative z-10 w-full px-5 sm:px-8 h-16 flex items-center justify-between shrink-0">
        <span className="text-lg font-extrabold tracking-tight text-[var(--salcot-text)]">
          Sal<span className="text-[var(--salcot-emerald)]">cot</span>
        </span>

        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--salcot-surface)] hover:bg-[var(--salcot-surface-2)] border border-[var(--salcot-border-strong)] text-[var(--salcot-text-2)] hover:text-[var(--salcot-text)] shadow-xs transition cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* En móvil: pantalla nativa limpia sin caja externa; en PC: card vertical estilizado */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-4 pt-2 pb-10">
        <div className="w-full max-w-[400px] sm:max-w-[420px]">
          <div className="salcot-auth-card py-2 sm:px-8 sm:py-9 space-y-7 sm:space-y-6">
            {/* Hero con logo 3D flotante y tipografía editorial */}
            <div className="text-center space-y-4">
              <div className="salcot-logo-3d-stage mx-auto">
                <img
                  src="/salcot-logo.png"
                  alt="Salcot"
                  className="salcot-logo-3d w-[74px] h-[74px] sm:w-16 sm:h-16 object-contain"
                />
                <span className="salcot-logo-3d-shadow" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-[1.7rem] sm:text-2xl leading-tight font-extrabold tracking-tight text-[var(--salcot-text)]">
                  {mode === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}
                </h1>
                <p className="text-sm text-[var(--salcot-text-muted)] leading-relaxed max-w-[290px] mx-auto">
                  {mode === 'login'
                    ? 'Administra tus proformas y saldos desde un solo lugar.'
                    : 'Empieza gratis y configura tu negocio en menos de 1 minuto.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-500/12 border border-rose-500/25 px-4 py-3 text-xs sm:text-sm text-rose-600 dark:text-rose-300 font-medium">
                {error}
              </div>
            )}

            {/* Formulario con Grouped List estilo Revolut / Apple */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="salcot-auth-group">
                {mode === 'register' && (
                  <div className="salcot-group-row">
                    <label className="salcot-cell cursor-text" htmlFor="auth-business-name">
                      <span className="salcot-cell-label">
                        <Store className="w-3 h-3" />
                        Nombre de tu negocio
                      </span>
                      <input
                        id="auth-business-name"
                        type="text"
                        value={nombreNegocio}
                        onChange={(e) => setNombreNegocio(e.target.value)}
                        placeholder="Ej. Taller Frío Express"
                        className="salcot-cell-input"
                      />
                    </label>
                  </div>
                )}

                <div className="salcot-group-row">
                  <label className="salcot-cell cursor-text" htmlFor="auth-email">
                    <span className="salcot-cell-label">
                      <Mail className="w-3 h-3" />
                      Correo electrónico
                    </span>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      placeholder="nombre@correo.com"
                      className="salcot-cell-input"
                    />
                  </label>
                </div>

                <div className="salcot-group-row">
                  <div className="salcot-cell">
                    <label className="salcot-cell-label" htmlFor="auth-password">
                      <Lock className="w-3 h-3" />
                      Contraseña
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={mode === 'register' ? MIN_PASSWORD_LENGTH : 1}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={contrasena}
                        onChange={(e) => setContrasena(e.target.value)}
                        placeholder={
                          mode === 'register'
                            ? `Mínimo ${MIN_PASSWORD_LENGTH} caracteres`
                            : '••••••••'
                        }
                        className="salcot-cell-input flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="p-1.5 -mr-1 rounded-full text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition shrink-0"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {mode === 'register' && (
                  <div className="salcot-group-row">
                    <div className="salcot-cell">
                      <label className="salcot-cell-label" htmlFor="auth-confirm-password">
                        <Lock className="w-3 h-3" />
                        Confirmar contraseña
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="auth-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          minLength={MIN_PASSWORD_LENGTH}
                          autoComplete="new-password"
                          value={confirmarContrasena}
                          onChange={(e) => setConfirmarContrasena(e.target.value)}
                          placeholder="Repite tu contraseña"
                          className="salcot-cell-input flex-1"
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
                          className="p-1.5 -mr-1 rounded-full text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition shrink-0"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Feedback de contraseña en modo registro */}
              {mode === 'register' && (contrasena.length > 0 || confirmarContrasena.length > 0) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 -mt-2 text-xs font-semibold">
                  {contrasena.length > 0 && (
                    <span
                      className={
                        contrasena.length >= MIN_PASSWORD_LENGTH
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }
                    >
                      {contrasena.length >= MIN_PASSWORD_LENGTH
                        ? `✓ ${MIN_PASSWORD_LENGTH}+ caracteres`
                        : `Faltan ${MIN_PASSWORD_LENGTH - contrasena.length} caracteres`}
                    </span>
                  )}
                  {passwordsMismatch && (
                    <span className="text-rose-600 dark:text-rose-400">
                      Las contraseñas no coinciden
                    </span>
                  )}
                  {passwordsMatch && (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ✓ Coinciden
                    </span>
                  )}
                </div>
              )}

              {/* Botón principal + enlace limpio para cambiar entre login y registro */}
              <div className="space-y-4 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 flex items-center justify-center gap-2 px-5 rounded-full profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>{mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</span>
                  )}
                </button>

                <p className="text-center text-sm text-[var(--salcot-text-muted)] pt-1">
                  {mode === 'login' ? (
                    <>
                      ¿No tienes cuenta?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="font-bold text-[var(--salcot-accent-text)] hover:underline underline-offset-4 cursor-pointer transition"
                      >
                        Registrarme
                      </button>
                    </>
                  ) : (
                    <>
                      ¿Ya tienes cuenta?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-bold text-[var(--salcot-accent-text)] hover:underline underline-offset-4 cursor-pointer transition"
                      >
                        Iniciar sesión
                      </button>
                    </>
                  )}
                </p>
              </div>
            </form>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-5 px-4 text-center text-xs text-[var(--salcot-text-muted)]">
        Proformas PDF · Control de saldos · Web y Android
      </footer>
    </div>
  )
}
