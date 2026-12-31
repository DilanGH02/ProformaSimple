import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
  Users,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useTheme } from '../hooks/useTheme.js'
import { preloadGoogleAuth, signInWithGoogle } from '../services/googleAuth.js'
import { invitacionesApi } from '../services/profabApi.js'
import { getRolMeta } from '../utils/roles.js'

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

export default function AceptarInvitacionPage() {
  const { codigo } = useParams()
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()
  const {
    isAuthenticated,
    usuario,
    aceptarInvitacion,
    login,
    loginWithGoogle,
    register,
  } = useAuth()

  const [info, setInfo] = useState(null)
  const [loadingInfo, setLoadingInfo] = useState(true)
  const [infoError, setInfoError] = useState('')

  const [mode, setMode] = useState('register') // 'register' | 'login'
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [aceptaTerminos, setAceptaTerminos] = useState(true)

  const [submitting, setSubmitting] = useState(false)
  const [googleSubmitting, setGoogleSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let active = true
    const fetchTimer = setTimeout(() => {
      setLoadingInfo(true)
      setInfoError('')
      invitacionesApi
        .obtenerInfo(codigo)
        .then((res) => {
          if (!active) return
          setInfo(res)
          if (res?.correoRestringido) {
            setCorreo(res.correoRestringido)
          }
        })
        .catch((err) => {
          if (!active) return
          setInfoError(err.message || 'Esta invitación no es válida o ya expiró.')
        })
        .finally(() => {
          if (active) setLoadingInfo(false)
        })
    }, 0)

    const t = setTimeout(() => preloadGoogleAuth(), 500)
    return () => {
      active = false
      clearTimeout(fetchTimer)
      clearTimeout(t)
    }
  }, [codigo])

  const handleAcceptLogged = async () => {
    setActionError('')
    setSubmitting(true)
    try {
      const res = await aceptarInvitacion(codigo)
      const rolJoined = res?.joined?.rol || info?.rol
      navigate(rolJoined === 'LECTURA' ? '/historial' : '/', { replace: true })
    } catch (err) {
      setActionError(err.message || 'No se pudo aceptar la invitación.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleJoin = async () => {
    setActionError('')
    setGoogleSubmitting(true)
    try {
      const result = await signInWithGoogle()
      if (result?.cancelled) return
      const data = await loginWithGoogle(result.idToken, codigo)
      navigate(data?.rol === 'LECTURA' ? '/historial' : '/', { replace: true })
    } catch (err) {
      setActionError(err.message || 'No se pudo continuar con Google.')
    } finally {
      setGoogleSubmitting(false)
    }
  }

  const handleAuthAndJoin = async (e) => {
    e.preventDefault()
    setActionError('')

    if (mode === 'register') {
      if (contrasena.length < MIN_PASSWORD_LENGTH) {
        setActionError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
        return
      }
      if (!aceptaTerminos) {
        setActionError('Debes aceptar los Términos de uso y la Política de privacidad.')
        return
      }
    }

    setSubmitting(true)
    try {
      const data =
        mode === 'login'
          ? await login(correo, contrasena, codigo)
          : await register(correo, contrasena, '', aceptaTerminos, {
              nombre: nombre.trim(),
              codigoInvitacion: codigo,
            })
      navigate(data?.rol === 'LECTURA' ? '/historial' : '/', { replace: true })
    } catch (err) {
      setActionError(err.message || 'No se pudo completar el acceso.')
    } finally {
      setSubmitting(false)
    }
  }

  const rolMeta = getRolMeta(info?.rol)
  const iniciales = (info?.negocio?.nombre || 'S').trim().slice(0, 2).toUpperCase()

  return (
    <div className="salcot-auth-backdrop min-h-screen text-[var(--salcot-text)] flex flex-col">
      <div className="salcot-auth-grid" aria-hidden="true" />
      <div className="salcot-auth-glow" aria-hidden="true" />

      <header className="relative z-10 w-full px-5 sm:px-8 h-16 flex items-center justify-between shrink-0">
        <Link to="/" className="text-lg font-extrabold tracking-tight text-[var(--salcot-text)]">
          Sal<span className="text-[var(--salcot-emerald)]">cot</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Cambiar tema"
          className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--salcot-surface)] hover:bg-[var(--salcot-surface-2)] border border-[var(--salcot-border-strong)] text-[var(--salcot-text-2)] cursor-pointer transition"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-6">
        <div className="w-full max-w-[430px]">
          <div className="salcot-auth-card py-4 sm:px-8 sm:py-8 space-y-5">
            {loadingInfo ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 animate-spin text-[var(--salcot-accent-text)]" />
                <p className="text-sm font-semibold text-[var(--salcot-text-muted)]">
                  Verificando invitación...
                </p>
              </div>
            ) : infoError ? (
              <div className="text-center space-y-4 py-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-7 h-7 text-rose-500" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="text-xl font-extrabold text-[var(--salcot-text)]">
                    Invitación no disponible
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
                    {infoError}
                  </p>
                </div>
                <Link
                  to={isAuthenticated ? '/' : '/login'}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full profab-btn-primary text-white text-sm font-extrabold"
                >
                  {isAuthenticated ? 'Ir a mi panel' : 'Ir a iniciar sesión'}
                </Link>
              </div>
            ) : (
              <>
                {/* Cabecera del negocio que invita */}
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl p-[2px] bg-gradient-to-tr from-[#7c3aed] via-[#a855f7] to-[#10b981] mx-auto">
                    <div className="w-full h-full rounded-[14px] bg-[var(--salcot-surface)] flex items-center justify-center overflow-hidden text-lg font-extrabold">
                      {info?.negocio?.logoUrl ? (
                        <img
                          src={info.negocio.logoUrl}
                          alt={info.negocio.nombre}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        iniciales
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--salcot-accent-text)] flex items-center justify-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Invitación de equipo
                    </p>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--salcot-text)]">
                      {info?.negocio?.nombre}
                    </h1>
                    <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)]">
                      Te invitaron a colaborar con el rol de:
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-extrabold bg-[var(--salcot-surface-2)] border-[var(--salcot-border-strong)]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>{rolMeta.label}</span>
                    {info?.codigo && (
                      <span className="font-mono-num text-[11px] text-[var(--salcot-text-muted)]">
                        · {info.codigo}
                      </span>
                    )}
                  </div>
                </div>

                {actionError && (
                  <div className="rounded-2xl bg-rose-500/12 border border-rose-500/25 px-4 py-3 text-xs sm:text-sm text-rose-600 dark:text-rose-300 font-medium">
                    {actionError}
                  </div>
                )}

                {isAuthenticated ? (
                  <div className="space-y-3 pt-1">
                    <div className="rounded-2xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] p-3.5 text-xs text-[var(--salcot-text-2)]">
                      Te unirás usando tu cuenta actual:{' '}
                      <strong className="text-[var(--salcot-text)]">{usuario?.correo}</strong>
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleAcceptLogged}
                      className="w-full h-12 rounded-full profab-btn-primary text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <span>Aceptar y entrar a {info?.negocio?.nombre}</span>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <button
                      type="button"
                      disabled={googleSubmitting || submitting}
                      onClick={handleGoogleJoin}
                      className="w-full h-11 flex items-center justify-center gap-2.5 px-5 rounded-full bg-[var(--salcot-surface)] sm:bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] border border-[var(--salcot-border-strong)] text-[var(--salcot-text)] text-sm font-bold transition cursor-pointer disabled:opacity-60"
                    >
                      {googleSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <GoogleMark />
                      )}
                      <span>Unirme con Google</span>
                    </button>

                    <div className="flex items-center gap-3">
                      <span className="h-px flex-1 bg-[var(--salcot-border)]" />
                      <span className="text-[11px] font-semibold text-[var(--salcot-text-muted)]">
                        o con tu correo
                      </span>
                      <span className="h-px flex-1 bg-[var(--salcot-border)]" />
                    </div>

                    <form onSubmit={handleAuthAndJoin} className="space-y-3.5">
                      <div className="salcot-auth-group">
                        {mode === 'register' && (
                          <div className="salcot-group-row">
                            <label className="salcot-cell cursor-text">
                              <span className="salcot-cell-label">
                                <User className="w-3 h-3" />
                                Tu nombre
                              </span>
                              <input
                                type="text"
                                required
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                placeholder="Ej. Carlos Méndez"
                                className="salcot-cell-input"
                              />
                            </label>
                          </div>
                        )}

                        <div className="salcot-group-row">
                          <label className="salcot-cell cursor-text">
                            <span className="salcot-cell-label">
                              <Mail className="w-3 h-3" />
                              Correo electrónico
                            </span>
                            <input
                              type="email"
                              required
                              readOnly={Boolean(info?.correoRestringido)}
                              value={correo}
                              onChange={(e) => setCorreo(e.target.value)}
                              className="salcot-cell-input"
                            />
                          </label>
                        </div>

                        <div className="salcot-group-row">
                          <div className="salcot-cell">
                            <span className="salcot-cell-label">
                              <Lock className="w-3 h-3" />
                              Contraseña
                            </span>
                            <div className="flex items-center gap-2">
                              <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={mode === 'register' ? MIN_PASSWORD_LENGTH : 1}
                                value={contrasena}
                                onChange={(e) => setContrasena(e.target.value)}
                                placeholder={
                                  mode === 'register'
                                    ? `Mín. ${MIN_PASSWORD_LENGTH} caracteres`
                                    : undefined
                                }
                                className="salcot-cell-input flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="p-1 text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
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
                      </div>

                      {mode === 'register' && (
                        <label className="flex items-start gap-2.5 px-1 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={aceptaTerminos}
                            onChange={(e) => setAceptaTerminos(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded accent-[#7c3aed] shrink-0 cursor-pointer"
                          />
                          <span className="text-xs text-[var(--salcot-text-muted)] leading-relaxed">
                            Acepto los{' '}
                            <Link to="/terminos" className="font-bold underline">
                              Términos de uso
                            </Link>{' '}
                            y la{' '}
                            <Link to="/privacidad" className="font-bold underline">
                              Política de privacidad
                            </Link>
                            .
                          </span>
                        </label>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full h-12 rounded-full profab-btn-primary text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <span>
                            {mode === 'register'
                              ? 'Crear cuenta y unirme'
                              : 'Iniciar sesión y unirme'}
                          </span>
                        )}
                      </button>

                      <p className="text-center text-xs text-[var(--salcot-text-muted)] pt-1">
                        {mode === 'register' ? (
                          <>
                            ¿Ya tienes cuenta en Salcot?{' '}
                            <button
                              type="button"
                              onClick={() => {
                                setMode('login')
                                setActionError('')
                              }}
                              className="font-extrabold text-[var(--salcot-accent-text)] hover:underline cursor-pointer"
                            >
                              Iniciar sesión
                            </button>
                          </>
                        ) : (
                          <>
                            ¿Eres nuevo en Salcot?{' '}
                            <button
                              type="button"
                              onClick={() => {
                                setMode('register')
                                setActionError('')
                              }}
                              className="font-extrabold text-[var(--salcot-accent-text)] hover:underline cursor-pointer"
                            >
                              Crear cuenta
                            </button>
                          </>
                        )}
                      </p>
                    </form>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
