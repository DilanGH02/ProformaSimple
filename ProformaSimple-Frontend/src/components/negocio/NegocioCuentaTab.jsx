import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import { getNativeAppVersion } from '../../services/nativeBridge.js'
import { authApi } from '../../services/profabApi.js'

const MIN_PASSWORD_LENGTH = 8

export default function NegocioCuentaTab({ onToast }) {
  const { usuario, rol, deleteAccount, refreshSession, updateProfile } = useAuth()
  const navigate = useNavigate()
  const tieneContrasena = usuario?.tieneContrasena !== false

  const [nombrePerfil, setNombrePerfil] = useState(() => usuario?.nombre || '')
  const [savingProfile, setSavingProfile] = useState(false)

  const [appVersion, setAppVersion] = useState('1.0.0')
  const [contrasenaActual, setContrasenaActual] = useState('')
  const [nuevaContrasena, setNuevaContrasena] = useState('')
  const [confirmarNueva, setConfirmarNueva] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [showDeletePassword, setShowDeletePassword] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    getNativeAppVersion()
      .then((ver) => {
        if (ver) setAppVersion(ver)
      })
      .catch(() => {})
  }, [])

  const handleChangePassword = async () => {
    if (tieneContrasena && !contrasenaActual) {
      onToast?.({ type: 'error', message: 'Ingresa tu contraseña actual.' })
      return
    }
    if (nuevaContrasena.length < MIN_PASSWORD_LENGTH) {
      onToast?.({
        type: 'error',
        message: `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      })
      return
    }
    if (nuevaContrasena !== confirmarNueva) {
      onToast?.({ type: 'error', message: 'Las contraseñas nuevas no coinciden.' })
      return
    }

    setSavingPassword(true)
    try {
      const res = await authApi.changePassword({
        ...(tieneContrasena ? { contrasenaActual } : {}),
        nuevaContrasena,
      })
      setContrasenaActual('')
      setNuevaContrasena('')
      setConfirmarNueva('')
      await refreshSession()
      onToast?.({
        type: 'success',
        message: res?.message || 'Contraseña actualizada correctamente.',
      })
    } catch (err) {
      onToast?.({
        type: 'error',
        message: err.message || 'No se pudo actualizar la contraseña.',
      })
    } finally {
      setSavingPassword(false)
    }
  }

  const handleConfirmDeleteAccount = async () => {
    if (tieneContrasena && !deletePassword) {
      setDeleteError('Ingresa tu contraseña para confirmar.')
      return
    }
    if (!tieneContrasena && deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR') {
      setDeleteError('Escribe ELIMINAR para confirmar.')
      return
    }
    setDeleteError('')
    setDeleting(true)
    try {
      await deleteAccount(
        tieneContrasena
          ? { contrasena: deletePassword }
          : { confirmacion: deleteConfirmText.trim() },
      )
      navigate('/login', { replace: true })
    } catch (err) {
      setDeleteError(err.message || 'No se pudo eliminar la cuenta.')
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Información de acceso y sesión deslizante */}
      <section className="profab-card p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--salcot-text-muted)]" />
          <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
            Cuenta y sesión
          </h2>
        </div>

        <div className="salcot-group">
          <div className="salcot-group-row">
            <div className="salcot-cell">
              <span className="salcot-cell-label">
                <User className="w-3 h-3" />
                Tu nombre en el equipo
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <input
                  type="text"
                  value={nombrePerfil}
                  onChange={(e) => setNombrePerfil(e.target.value)}
                  placeholder="Ej. Carlos Méndez"
                  className="salcot-cell-input flex-1"
                />
                {nombrePerfil.trim() && nombrePerfil.trim() !== (usuario?.nombre || '') && (
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={async () => {
                      setSavingProfile(true)
                      try {
                        await updateProfile({ nombre: nombrePerfil.trim() })
                        onToast?.({ type: 'success', message: 'Nombre actualizado.' })
                      } catch (err) {
                        onToast?.({
                          type: 'error',
                          message: err.message || 'No se pudo guardar el nombre.',
                        })
                      } finally {
                        setSavingProfile(false)
                      }
                    }}
                    className="px-3 py-1 rounded-lg profab-btn-primary text-white text-xs font-extrabold cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {savingProfile ? '...' : 'Guardar'}
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="salcot-group-row">
            <div className="salcot-cell">
              <span className="salcot-cell-label">
                <Mail className="w-3 h-3" />
                Correo de acceso
              </span>
              <p className="text-sm font-bold text-[var(--salcot-text)] truncate">
                {usuario?.correo || '—'}
              </p>
            </div>
          </div>
          <div className="salcot-group-row">
            <div className="salcot-cell">
              <span className="salcot-cell-label">
                <Smartphone className="w-3 h-3" />
                Persistencia de sesión
              </span>
              <p className="text-xs sm:text-sm text-[var(--salcot-text-2)] leading-relaxed">
                Sesión continua activa: se renueva automáticamente cada vez que abres Salcot y solo
                pide iniciar sesión de nuevo si pasas <strong>90 días</strong> sin ingresar.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cambio o creación de contraseña */}
      <section className="profab-card p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[var(--salcot-text-muted)]" />
          <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
            {tieneContrasena ? 'Cambiar contraseña' : 'Crear contraseña de respaldo'}
          </h2>
        </div>

        <div className="salcot-group">
          {tieneContrasena && (
            <div className="salcot-group-row">
              <div className="salcot-cell">
                <label className="salcot-cell-label" htmlFor="account-current-pwd">
                  Contraseña actual
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="account-current-pwd"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={contrasenaActual}
                    onChange={(e) => setContrasenaActual(e.target.value)}
                    className="salcot-cell-input flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((prev) => !prev)}
                    aria-label={showCurrent ? 'Ocultar' : 'Ver'}
                    className="p-1 text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="salcot-group-row">
            <div className="salcot-cell">
              <label className="salcot-cell-label" htmlFor="account-new-pwd">
                Nueva contraseña (mín. {MIN_PASSWORD_LENGTH} caracteres)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="account-new-pwd"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={nuevaContrasena}
                  onChange={(e) => setNuevaContrasena(e.target.value)}
                  className="salcot-cell-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Ocultar' : 'Ver'}
                  className="p-1 text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="salcot-group-row">
            <label className="salcot-cell cursor-text" htmlFor="account-confirm-pwd">
              <span className="salcot-cell-label">Confirmar nueva contraseña</span>
              <input
                id="account-confirm-pwd"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmarNueva}
                onChange={(e) => setConfirmarNueva(e.target.value)}
                className="salcot-cell-input"
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          disabled={savingPassword}
          onClick={handleChangePassword}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl profab-btn-primary disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
        >
          {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{savingPassword ? 'Actualizando...' : 'Actualizar contraseña'}</span>
        </button>
      </section>

      {/* Legal, privacidad y versión */}
      <section className="profab-card p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[var(--salcot-text-muted)]" />
          <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
            Legal y soporte
          </h2>
        </div>

        <div className="salcot-group">
          <Link
            to="/privacidad"
            className="salcot-group-row flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--salcot-surface-hover)] transition"
          >
            <span className="text-sm font-semibold text-[var(--salcot-text)]">
              Política de privacidad
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          </Link>

          <Link
            to="/terminos"
            className="salcot-group-row flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--salcot-surface-hover)] transition"
          >
            <span className="text-sm font-semibold text-[var(--salcot-text)]">
              Términos y condiciones de uso
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          </Link>

          <a
            href="mailto:deguz.contacto@gmail.com?subject=Soporte%20Salcot"
            className="salcot-group-row flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--salcot-surface-hover)] transition"
          >
            <div>
              <p className="text-sm font-semibold text-[var(--salcot-text)]">Soporte técnico</p>
              <p className="text-xs text-[var(--salcot-text-muted)]">deguz.contacto@gmail.com</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          </a>

          <div className="salcot-group-row flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs sm:text-sm font-semibold text-[var(--salcot-text-muted)]">
              Versión de Salcot
            </span>
            <span className="text-xs font-bold tabular-nums text-[var(--salcot-text)]">
              v{appVersion}
            </span>
          </div>
        </div>
      </section>

      {/* Zona de peligro: Eliminación de cuenta (requisito obligatorio de Google Play) */}
      <section className="profab-card p-4 sm:p-6 space-y-3 border-rose-500/25">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
            Eliminar cuenta
          </h2>
        </div>

        <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
          {rol === 'DUENO'
            ? 'Esta acción desactiva tu cuenta de forma definitiva, anonimiza tu correo de acceso y elimina la información de los negocios donde eres dueño fundador. No se puede deshacer.'
            : 'Esta acción desactiva tu cuenta personal de forma definitiva, anonimiza tu correo y te retira del equipo (sin afectar los datos del negocio al que fuiste invitado).'}
        </p>

        <button
          type="button"
          onClick={() => {
            setDeletePassword('')
            setDeleteConfirmText('')
            setDeleteError('')
            setShowDeleteModal(true)
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/18 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-bold transition cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Eliminar mi cuenta y datos</span>
        </button>
      </section>

      {/* Modal de doble confirmación para eliminar cuenta */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={() => !deleting && setShowDeleteModal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

            <div className="space-y-1.5">
              <h3
                id="delete-account-title"
                className="text-lg font-extrabold text-[var(--salcot-text)]"
              >
                ¿Eliminar tu cuenta definitivamente?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
                Perderás acceso a <strong className="text-[var(--salcot-text)]">{usuario?.correo}</strong>{' '}
                y a todas tus cotizaciones, clientes y saldos guardados.{' '}
                {tieneContrasena
                  ? 'Para confirmar, escribe tu contraseña actual.'
                  : 'Para confirmar, escribe la palabra ELIMINAR.'}
              </p>
            </div>

            {deleteError && (
              <div className="rounded-xl bg-rose-500/12 border border-rose-500/25 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {deleteError}
              </div>
            )}

            <div className="salcot-group">
              {tieneContrasena ? (
                <div className="salcot-cell">
                  <label className="salcot-cell-label" htmlFor="confirm-delete-pwd">
                    Tu contraseña
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="confirm-delete-pwd"
                      type={showDeletePassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      className="salcot-cell-input flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeletePassword((prev) => !prev)}
                      aria-label={showDeletePassword ? 'Ocultar' : 'Ver'}
                      className="p-1 text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
                    >
                      {showDeletePassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <label className="salcot-cell cursor-text" htmlFor="confirm-delete-word">
                  <span className="salcot-cell-label">Escribe ELIMINAR</span>
                  <input
                    id="confirm-delete-word"
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="ELIMINAR"
                    className="salcot-cell-input uppercase"
                  />
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="py-2.5 px-4 rounded-xl salcot-btn-secondary text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDeleteAccount}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{deleting ? 'Eliminando...' : 'Eliminar cuenta'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
