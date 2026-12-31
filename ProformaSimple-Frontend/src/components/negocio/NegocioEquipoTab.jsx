import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  MessageCircle,
  Plus,
  Send,
  Shield,
  Store,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import ConfirmDialog from '../common/ConfirmDialog.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { negocioApi } from '../../services/profabApi.js'
import { formatDateShort } from '../../utils/formatters.js'
import {
  buildInviteUrl,
  buildWhatsAppInviteHref,
  getRolMeta,
  INVITABLE_ROLES,
} from '../../utils/roles.js'

export default function NegocioEquipoTab({ onToast }) {
  const {
    usuario,
    negocio,
    rol,
    esAdminODueno,
    misNegocios,
    cambiarNegocio,
    aceptarInvitacion,
    crearNegocioPropio,
  } = useAuth()

  const [miembros, setMiembros] = useState([])
  const [invitaciones, setInvitaciones] = useState([])
  const [loading, setLoading] = useState(true)

  // Crear invitación
  const [inviteRol, setInviteRol] = useState('TECNICO')
  const [inviteCorreo, setInviteCorreo] = useState('')
  const [creatingInvite, setCreatingInvite] = useState(false)
  const [createdInvite, setCreatedInvite] = useState(null)
  const [copiedField, setCopiedField] = useState('')

  // Unirse a otro negocio con código
  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)

  // Crear nuevo negocio propio independiente
  const [showNewBizForm, setShowNewBizForm] = useState(false)
  const [newBizName, setNewBizName] = useState('')
  const [creatingBiz, setCreatingBiz] = useState(false)

  // Acciones sobre miembros / invitaciones
  const [busyMemberId, setBusyMemberId] = useState(null)
  const [pendingRemoveMember, setPendingRemoveMember] = useState(null)

  const loadEquipo = useCallback(async () => {
    setLoading(true)
    try {
      const [membersList, invitesList] = await Promise.all([
        negocioApi.listarMiembros(),
        esAdminODueno ? negocioApi.listarInvitaciones() : Promise.resolve([]),
      ])
      setMiembros(Array.isArray(membersList) ? membersList : [])
      setInvitaciones(Array.isArray(invitesList) ? invitesList : [])
    } catch (err) {
      onToast?.({
        type: 'error',
        message: err.message || 'No se pudo cargar el equipo del negocio.',
      })
    } finally {
      setLoading(false)
    }
  }, [esAdminODueno, onToast])

  useEffect(() => {
    const t = setTimeout(() => {
      loadEquipo()
    }, 0)
    return () => clearTimeout(t)
  }, [loadEquipo, negocio?.id])

  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(label)
      setTimeout(() => setCopiedField(''), 1800)
      onToast?.({ type: 'success', message: `${label} copiado al portapapeles.` })
    } catch {
      onToast?.({ type: 'error', message: 'No se pudo copiar automáticamente.' })
    }
  }

  const handleCreateInvitation = async (e) => {
    e.preventDefault()
    setCreatingInvite(true)
    try {
      const res = await negocioApi.crearInvitacion({
        rol: inviteRol,
        ...(inviteCorreo.trim() ? { correo: inviteCorreo.trim() } : {}),
      })
      setCreatedInvite(res)
      setInviteCorreo('')
      await loadEquipo()
      onToast?.({
        type: 'success',
        message: `Invitación creada (código ${res.codigo}). Lista para enviar por WhatsApp.`,
      })
    } catch (err) {
      onToast?.({
        type: 'error',
        message: err.message || 'No se pudo generar la invitación.',
      })
    } finally {
      setCreatingInvite(false)
    }
  }

  const handleChangeMemberRole = async (miembro, nuevoRol) => {
    setBusyMemberId(miembro.id)
    try {
      const updated = await negocioApi.actualizarMiembro(miembro.id, { rol: nuevoRol })
      setMiembros(Array.isArray(updated) ? updated : miembros)
      onToast?.({
        type: 'success',
        message: `Rol de ${miembro.nombreMostrado} actualizado a ${getRolMeta(nuevoRol).label}.`,
      })
    } catch (err) {
      onToast?.({ type: 'error', message: err.message || 'No se pudo cambiar el rol.' })
    } finally {
      setBusyMemberId(null)
    }
  }

  const executeRemoveMember = async () => {
    if (!pendingRemoveMember) return
    const target = pendingRemoveMember
    setBusyMemberId(target.id)
    try {
      await negocioApi.removerMiembro(target.id)
      setPendingRemoveMember(null)
      await loadEquipo()
      onToast?.({
        type: 'success',
        message: `${target.nombreMostrado} fue removido del equipo.`,
      })
    } catch (err) {
      onToast?.({ type: 'error', message: err.message || 'No se pudo remover al miembro.' })
    } finally {
      setBusyMemberId(null)
    }
  }

  const handleRevokeInvite = async (invId) => {
    try {
      await negocioApi.revocarInvitacion(invId)
      if (createdInvite?.id === invId) setCreatedInvite(null)
      await loadEquipo()
      onToast?.({ type: 'success', message: 'Invitación cancelada.' })
    } catch (err) {
      onToast?.({ type: 'error', message: err.message || 'No se pudo cancelar la invitación.' })
    }
  }

  const handleJoinByCode = async (e) => {
    e.preventDefault()
    if (!joinCode.trim()) return
    setJoining(true)
    try {
      const res = await aceptarInvitacion(joinCode.trim())
      setJoinCode('')
      onToast?.({
        type: 'success',
        message: `¡Te uniste a ${res?.joined?.negocioNombre || 'nuevo negocio'}!`,
      })
    } catch (err) {
      onToast?.({
        type: 'error',
        message: err.message || 'Código inválido o vencido.',
      })
    } finally {
      setJoining(false)
    }
  }

  const handleCreateOwnBusiness = async (e) => {
    e.preventDefault()
    if (!newBizName.trim()) return
    setCreatingBiz(true)
    try {
      await crearNegocioPropio(newBizName.trim())
      setNewBizName('')
      setShowNewBizForm(false)
      onToast?.({
        type: 'success',
        message: 'Nuevo negocio creado y seleccionado como activo.',
      })
    } catch (err) {
      onToast?.({
        type: 'error',
        message: err.message || 'No se pudo crear el negocio.',
      })
    } finally {
      setCreatingBiz(false)
    }
  }

  const myRoleMeta = getRolMeta(rol)
  const pendingInvites = invitaciones.filter((i) => i.estado === 'PENDIENTE')

  return (
    <div className="space-y-4">
      {/* Resumen de membresía actual y cambio rápido si pertenece a varios negocios */}
      <section className="profab-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--salcot-accent-soft)] border border-[var(--salcot-accent)]/30 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-[var(--salcot-accent-text)]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)] truncate">
                Equipo de {negocio?.nombre || 'Mi Negocio'}
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Tu rol activo:{' '}
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${myRoleMeta.badgeClass}`}
                >
                  {myRoleMeta.label}
                </span>
              </p>
            </div>
          </div>

          {misNegocios.length > 1 && (
            <div className="sm:w-72 w-full">
              <select
                aria-label="Cambiar negocio activo"
                value={negocio?.id || ''}
                onChange={(e) => {
                  const id = Number(e.target.value)
                  if (id && id !== Number(negocio?.id)) {
                    cambiarNegocio(id)
                  }
                }}
                className="salcot-input cursor-pointer font-bold"
              >
                {misNegocios.map((biz) => (
                  <option key={biz.id} value={biz.id}>
                    {biz.nombre} ({getRolMeta(biz.rol).shortLabel})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Generador de invitaciones (solo DUENO y ADMIN) */}
      {esAdminODueno && (
        <section className="profab-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-2.5">
            <UserPlus className="w-4 h-4 text-[var(--salcot-accent-text)] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
                Invitar miembro al negocio
              </h3>
              <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
                Genera un enlace para WhatsApp y un código corto para asociar técnicos, administradores o visores a tu inventario y cotizaciones.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {INVITABLE_ROLES.map((r) => {
              const selected = inviteRol === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setInviteRol(r.id)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selected
                      ? 'border-[var(--salcot-accent)] bg-[var(--salcot-accent-soft)]'
                      : 'border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/40 hover:border-[var(--salcot-border-strong)]'
                  }`}
                >
                  <p className="text-xs font-extrabold text-[var(--salcot-text)]">{r.label}</p>
                  <p className="text-[11px] text-[var(--salcot-text-muted)] mt-1 leading-snug">
                    {r.desc}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              value={inviteCorreo}
              onChange={(e) => setInviteCorreo(e.target.value)}
              placeholder="Correo específico (opcional — déjalo vacío para compartir por WhatsApp)"
              className="salcot-input flex-1"
            />
            <button
              type="button"
              disabled={creatingInvite}
              onClick={handleCreateInvitation}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl profab-btn-primary text-white text-xs sm:text-sm font-extrabold cursor-pointer shrink-0 disabled:opacity-60"
            >
              {creatingInvite ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Generar invitación</span>
            </button>
          </div>

          {/* Tarjeta destacada con la invitación recién creada lista para WhatsApp */}
          {createdInvite && (
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/8 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Invitación lista · Rol {getRolMeta(createdInvite.rol).label}
                  </p>
                  <p className="text-xs text-[var(--salcot-text-2)] mt-0.5">
                    Válida por 7 días. Envíala por WhatsApp o pásale el código corto:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatedInvite(null)}
                  className="p-1 text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)]">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--salcot-text-muted)] block">
                      Código corto
                    </span>
                    <strong className="text-lg font-extrabold font-mono-num tracking-wider text-[var(--salcot-text)]">
                      {createdInvite.codigo}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(createdInvite.codigo, 'Código')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg salcot-btn-secondary text-xs font-bold cursor-pointer"
                  >
                    {copiedField === 'Código' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copiar</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(
                      buildInviteUrl(createdInvite.token || createdInvite.codigo),
                      'Enlace',
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl salcot-btn-secondary text-xs font-extrabold cursor-pointer"
                >
                  {copiedField === 'Enlace' ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>Copiar enlace</span>
                </button>

                <a
                  href={buildWhatsAppInviteHref({
                    negocioNombre: createdInvite.negocioNombre || negocio?.nombre,
                    rol: createdInvite.rol,
                    codigo: createdInvite.codigo,
                    token: createdInvite.token,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Enviar por WhatsApp</span>
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Lista de miembros activos */}
      <section className="profab-card p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[var(--salcot-text-muted)]" />
            <span>Miembros activos ({miembros.length})</span>
          </h3>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-[var(--salcot-text-muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Cargando miembros...</span>
          </div>
        ) : (
          <div className="divide-y divide-[var(--salcot-border)] rounded-xl border border-[var(--salcot-border)] overflow-hidden">
            {miembros.map((m) => {
              const meta = getRolMeta(m.rol)
              const esYo = Number(m.usuarioId) === Number(usuario?.id)
              const esDueno = m.rol === 'DUENO'
              const puedeModificar =
                esAdminODueno &&
                !esDueno &&
                !(rol === 'ADMIN' && m.rol === 'ADMIN' && !esYo)

              return (
                <div
                  key={m.id}
                  className="p-3.5 bg-[var(--salcot-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[var(--salcot-surface-2)] border border-[var(--salcot-border-strong)] flex items-center justify-center text-xs font-extrabold text-[var(--salcot-text)] shrink-0">
                      {(m.nombreMostrado || 'M').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-extrabold text-[var(--salcot-text)] truncate">
                          {m.nombreMostrado}
                        </p>
                        {esYo && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--salcot-surface-2)] text-[var(--salcot-text-muted)]">
                            Tú
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--salcot-text-muted)] truncate">
                        {m.correo}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {puedeModificar ? (
                      <>
                        <select
                          aria-label={`Rol de ${m.nombreMostrado}`}
                          disabled={busyMemberId === m.id}
                          value={m.rol}
                          onChange={(e) => handleChangeMemberRole(m, e.target.value)}
                          className="salcot-input py-1.5 px-2.5 text-xs font-bold w-auto cursor-pointer"
                        >
                          {INVITABLE_ROLES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyMemberId === m.id}
                          onClick={() => setPendingRemoveMember(m)}
                          title="Remover del equipo"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-extrabold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Invitaciones pendientes (solo DUENO / ADMIN) */}
      {esAdminODueno && pendingInvites.length > 0 && (
        <section className="profab-card p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[var(--salcot-text)]">
            Invitaciones pendientes ({pendingInvites.length})
          </h3>
          <div className="space-y-2">
            {pendingInvites.map((inv) => {
              const rMeta = getRolMeta(inv.rol)
              return (
                <div
                  key={inv.id}
                  className="rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/40 p-3 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-num text-sm font-extrabold text-[var(--salcot-text)]">
                        {inv.codigo}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${rMeta.badgeClass}`}
                      >
                        {rMeta.label}
                      </span>
                      {inv.correo && (
                        <span className="text-xs text-[var(--salcot-text-muted)] truncate">
                          · {inv.correo}
                        </span>
                      )}
                    </div>
                    {inv.fechaExpira && (
                      <p className="text-[11px] text-[var(--salcot-text-muted)]">
                        Vence: {formatDateShort(String(inv.fechaExpira).slice(0, 10))}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={buildWhatsAppInviteHref({
                        negocioNombre: negocio?.nombre,
                        rol: inv.rol,
                        codigo: inv.codigo,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(inv.codigo, 'Código')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg salcot-btn-secondary text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Código</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevokeInvite(inv.id)}
                      title="Cancelar invitación"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Unirse a otro negocio con código o crear un negocio propio adicional */}
      <section className="profab-card p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-2.5">
            <KeyRound className="w-4 h-4 text-[var(--salcot-accent-text)] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-[var(--salcot-text)]">
                Unirme a otro negocio con código
              </h3>
              <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
                Si otro taller o empresa te compartió un código (ej. 84K-29P), ingrésalo aquí.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNewBizForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full salcot-btn-secondary text-xs font-bold cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{showNewBizForm ? 'Cancelar' : 'Crear otro negocio propio'}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Ej. 84K-29P"
            className="salcot-input font-mono-num uppercase sm:max-w-xs"
          />
          <button
            type="button"
            disabled={joining || !joinCode.trim()}
            onClick={handleJoinByCode}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl salcot-btn-secondary text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Unirme al negocio</span>
          </button>
        </div>

        {showNewBizForm && (
          <div className="rounded-xl border border-[var(--salcot-border-strong)] bg-[var(--salcot-surface-2)]/50 p-3.5 space-y-2.5">
            <p className="text-xs font-bold text-[var(--salcot-text)]">
              Crear un negocio propio independiente
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newBizName}
                onChange={(e) => setNewBizName(e.target.value)}
                placeholder="Nombre comercial de tu nuevo negocio"
                className="salcot-input flex-1"
              />
              <button
                type="button"
                disabled={creatingBiz || !newBizName.trim()}
                onClick={handleCreateOwnBusiness}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl profab-btn-primary text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {creatingBiz ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>Crear negocio</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingRemoveMember)}
        title="¿Remover miembro del equipo?"
        message={
          pendingRemoveMember
            ? `${pendingRemoveMember.nombreMostrado} (${pendingRemoveMember.correo}) dejará de tener acceso al inventario, clientes y cotizaciones de ${negocio?.nombre}.`
            : ''
        }
        confirmLabel="Remover del equipo"
        busy={Boolean(pendingRemoveMember && busyMemberId === pendingRemoveMember.id)}
        onCancel={() => setPendingRemoveMember(null)}
        onConfirm={executeRemoveMember}
      />
    </div>
  )
}
