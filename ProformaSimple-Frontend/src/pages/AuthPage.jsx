import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Moon,
  Store,
  Sun,
  User,
  Users,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useTheme } from '../hooks/useTheme.js'
import { preloadGoogleAuth, signInWithGoogle } from '../services/googleAuth.js'
import { authApi } from '../services/profabApi.js'

const MIN_PASSWORD_LENGTH = 8

function GoogleMark() {
  return (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

export default function AuthPage() {
  const { login, loginWithGoogle, register } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialInvite = searchParams.get('codigo') || ''

  const [mode, setMode] = useState(initialInvite ? 'register' : 'login') // 'login' | 'register' | 'forgot'
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [nombreUsuario, setNombreUsuario] = useState('')
  const [nombreNegocio, setNombreNegocio] = useState('')
  const [showInviteInput, setShowInviteInput] = useState(Boolean(initialInvite))
  const [codigoInvitacion, setCodigoInvitacion] = useState(initialInvite)
  const [aceptaTerminos, setAceptaTerminos] = useState(false)

  // Flujo de recuperación de contraseña
  const [resetStep, setResetStep] = useState('request')
  const [codigoReset, setCodigoReset] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [googleSubmitting, setGoogleSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const id = setTimeout(() => {
      preloadGoogleAuth()
    }, 600)
    return () => clearTimeout(id)
  }, [])

  const cleanInvite = showInviteInput ? codigoInvitacion.trim() : ''

  const handleGoogleSignIn = async () => {
    setError('')
    setNotice('')
    setGoogleSubmitting(true)
    try {
      const result = await signInWithGoogle()
      if (result?.cancelled) return

      const data = await loginWithGoogle(result.idToken, cleanInvite || undefined)
      if (data?.usuario?.onboardingCompleto) {
        navigate(data?.rol === 'LECTURA' ? '/historial' : '/', { replace: true })
      } else {
        navigate('/onboarding', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión con Google.')
    } finally {
      setGoogleSubmitting(false)
    }
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setNotice('')
    setConfirmarContrasena('')
    setCodigoReset('')
    setResetStep('request')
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
    setNotice('')

    if (mode === 'forgot') {
      setSubmitting(true)
      try {
        if (resetStep === 'request') {
          const res = await authApi.forgotPassword(correo)
          setNotice(res.message)
          if (res.emailConfigured) {
            setResetStep('verify')
            setContrasena('')
            setConfirmarContrasena('')
          }
        } else {
          if (contrasena.length < MIN_PASSWORD_LENGTH) {
            setError(`La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
            setSubmitting(false)
            return
          }
          if (contrasena !== confirmarContrasena) {
            setError('Las contraseñas no coinciden.')
            setSubmitting(false)
            return
          }
          const res = await authApi.resetPassword({
            correo,
            codigo: codigoReset.trim(),
            nuevaContrasena: contrasena,
          })
          setMode('login')
          setResetStep('request')
          setContrasena('')
          setConfirmarContrasena('')
          setCodigoReset('')
          setNotice(res.message || 'Contraseña actualizada. Ya puedes iniciar sesión.')
        }
      } catch (err) {
        setError(err.message || 'No se pudo procesar la recuperación.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (mode === 'register') {
      if (contrasena.length < MIN_PASSWORD_LENGTH) {
        setError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
        return
      }
      if (contrasena !== confirmarContrasena) {
        setError('Las contraseñas no coinciden. Verifica que ambas sean iguales.')
        return
      }
      if (!aceptaTerminos) {
        setError('Debes aceptar los Términos de uso y la Política de privacidad para continuar.')
        return
      }
    }

    setSubmitting(true)
    try {
      const data =
        mode === 'login'
          ? await login(correo, contrasena, cleanInvite || undefined)
          : await register(
              correo,
              contrasena,
              cleanInvite ? '' : nombreNegocio,
              aceptaTerminos,
              {
                nombre: nombreUsuario.trim() || undefined,
                codigoInvitacion: cleanInvite || undefined,
              },
            )

      if (data?.usuario?.onboardingCompleto) {
        navigate(data?.rol === 'LECTURA' ? '/historial' : '/', { replace: true })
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
      <div className="salcot-auth-grid" aria-hidden="true" />
      <div className="salcot-auth-glow" aria-hidden="true" />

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

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-4 pt-2 pb-8">
        <div className="w-full max-w-[400px] sm:max-w-[420px]">
          <div className="salcot-auth-card py-2 sm:px-8 sm:py-9 space-y-6">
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
                  {mode === 'login'
                    ? 'Bienvenido de vuelta'
                    : mode === 'register'
                      ? cleanInvite
                        ? 'Únete a tu equipo'
                        : 'Crea tu cuenta'
                      : 'Recuperar contraseña'}
                </h1>
                <p className="text-sm text-[var(--salcot-text-muted)] leading-relaxed max-w-[295px] mx-auto">
                  {mode === 'login'
                    ? 'Administra tus proformas, inventario y saldos desde un solo lugar.'
                    : mode === 'register'
                      ? cleanInvite
                        ? 'Crea tu cuenta personal para acceder al negocio que te invitó.'
                        : 'Empieza gratis y configura tu negocio en menos de 1 minuto.'
                      : resetStep === 'request'
                        ? 'Ingresa tu correo y te enviaremos un código de verificación.'
                        : 'Ingresa el código de 6 dígitos que enviamos a tu correo.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-500/12 border border-rose-500/25 px-4 py-3 text-xs sm:text-sm text-rose-600 dark:text-rose-300 font-medium">
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/25 px-4 py-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 font-medium">
                {notice}
              </div>
            )}

            {/* Toggle discreto de código de invitación en Login / Registro */}
            {mode !== 'forgot' && (
              <div className="space-y-2">
                {!showInviteInput ? (
                  <button
                    type="button"
                    onClick={() => setShowInviteInput(true)}
                    className="w-full py-2 px-3.5 rounded-xl bg-[var(--salcot-surface-2)]/70 hover:bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-xs font-bold text-[var(--salcot-text-2)] flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Users className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />
                    <span>¿Te invitaron a un negocio? Ingresar código</span>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-[var(--salcot-accent)]/40 bg-[var(--salcot-accent-soft)] p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[var(--salcot-accent-text)] flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Código de invitación al equipo
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowInviteInput(false)
                          setCodigoInvitacion('')
                        }}
                        className="text-[11px] font-bold text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
                      >
                        Quitar
                      </button>
                    </div>
                    <input
                      type="text"
                      value={codigoInvitacion}
                      onChange={(e) => setCodigoInvitacion(e.target.value.toUpperCase())}
                      placeholder="Ej. 84K-29P"
                      className="salcot-input py-2 text-center font-mono-num font-extrabold tracking-widest uppercase"
                    />
                  </div>
                )}
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="space-y-4">
                <button
                  type="button"
                  disabled={googleSubmitting || submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full h-11 flex items-center justify-center gap-2.5 px-5 rounded-full bg-[var(--salcot-surface)] sm:bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] border border-[var(--salcot-border-strong)] text-[var(--salcot-text)] text-sm font-bold transition cursor-pointer disabled:opacity-60 shadow-xs"
                >
                  {googleSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GoogleMark />
                  )}
                  <span>
                    {googleSubmitting
                      ? 'Conectando con Google...'
                      : cleanInvite
                        ? 'Continuar con Google y unirme'
                        : 'Continuar con Google'}
                  </span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-[var(--salcot-border)]" />
                  <span className="text-[11px] font-semibold text-[var(--salcot-text-muted)]">
                    o con tu correo
                  </span>
                  <span className="h-px flex-1 bg-[var(--salcot-border)]" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="salcot-auth-group">
                {mode === 'register' && (
                  <>
                    <div className="salcot-group-row">
                      <label className="salcot-cell cursor-text" htmlFor="auth-user-name">
                        <span className="salcot-cell-label">
                          <User className="w-3 h-3" />
                          Tu nombre de usuario
                        </span>
                        <input
                          id="auth-user-name"
                          type="text"
                          required
                          value={nombreUsuario}
                          onChange={(e) => setNombreUsuario(e.target.value)}
                          placeholder="Ej. Carlos Méndez"
                          className="salcot-cell-input"
                        />
                      </label>
                    </div>

                    {!cleanInvite && (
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
                            className="salcot-cell-input"
                          />
                        </label>
                      </div>
                    )}
                  </>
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
                      className="salcot-cell-input"
                    />
                  </label>
                </div>

                {mode === 'forgot' && resetStep === 'verify' && (
                  <div className="salcot-group-row">
                    <label className="salcot-cell cursor-text" htmlFor="auth-reset-code">
                      <span className="salcot-cell-label">
                        <KeyRound className="w-3 h-3" />
                        Código de 6 dígitos
                      </span>
                      <input
                        id="auth-reset-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={codigoReset}
                        onChange={(e) => setCodigoReset(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="salcot-cell-input tracking-[0.28em]"
                      />
                    </label>
                  </div>
                )}

                {(mode !== 'forgot' || resetStep === 'verify') && (
                  <div className="salcot-group-row">
                    <div className="salcot-cell">
                      <label className="salcot-cell-label" htmlFor="auth-password">
                        <Lock className="w-3 h-3" />
                        {mode === 'forgot' ? 'Nueva contraseña' : 'Contraseña'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={mode === 'login' ? 1 : MIN_PASSWORD_LENGTH}
                          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                          value={contrasena}
                          onChange={(e) => setContrasena(e.target.value)}
                          placeholder={
                            mode === 'login' ? undefined : `Mín. ${MIN_PASSWORD_LENGTH} caracteres`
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
                )}

                {(mode === 'register' || (mode === 'forgot' && resetStep === 'verify')) && (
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

              {mode === 'login' && (
                <div className="flex justify-end px-1 -mt-1">
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] transition cursor-pointer"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              )}

              {(mode === 'register' || (mode === 'forgot' && resetStep === 'verify')) &&
                (contrasena.length > 0 || confirmarContrasena.length > 0) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 -mt-1 text-xs font-semibold">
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
                      <span className="text-emerald-600 dark:text-emerald-400">✓ Coinciden</span>
                    )}
                  </div>
                )}

              {mode === 'register' && (
                <label className="flex items-start gap-2.5 px-1 pt-0.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={aceptaTerminos}
                    onChange={(e) => setAceptaTerminos(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[var(--salcot-border-strong)] accent-[#7c3aed] shrink-0 cursor-pointer"
                  />
                  <span className="text-xs text-[var(--salcot-text-muted)] leading-relaxed">
                    Acepto los{' '}
                    <Link
                      to="/terminos"
                      className="font-bold text-[var(--salcot-text)] hover:text-[var(--salcot-accent-text)] underline underline-offset-2"
                    >
                      Términos de uso
                    </Link>{' '}
                    y la{' '}
                    <Link
                      to="/privacidad"
                      className="font-bold text-[var(--salcot-text)] hover:text-[var(--salcot-accent-text)] underline underline-offset-2"
                    >
                      Política de privacidad
                    </Link>{' '}
                    de Salcot.
                  </span>
                </label>
              )}

              <div className="space-y-4 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 flex items-center justify-center gap-2 px-5 rounded-full profab-btn-primary disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>
                      {mode === 'login'
                        ? cleanInvite
                          ? 'Iniciar sesión y unirme'
                          : 'Iniciar sesión'
                        : mode === 'register'
                          ? cleanInvite
                            ? 'Crear cuenta y unirme'
                            : 'Crear cuenta'
                          : resetStep === 'request'
                            ? 'Enviar código'
                            : 'Restablecer contraseña'}
                    </span>
                  )}
                </button>

                {mode === 'forgot' ? (
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Volver a iniciar sesión
                    </button>
                  </div>
                ) : (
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
                )}
              </div>
            </form>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-5 px-4 text-center text-xs text-[var(--salcot-text-muted)] space-x-3">
        <Link to="/privacidad" className="hover:text-[var(--salcot-text)] transition">
          Privacidad
        </Link>
        <span>·</span>
        <Link to="/terminos" className="hover:text-[var(--salcot-text)] transition">
          Términos de uso
        </Link>
        <span>·</span>
        <Link to="/eliminar-cuenta" className="hover:text-[var(--salcot-text)] transition">
          Eliminar cuenta
        </Link>
      </footer>
    </div>
  )
}
