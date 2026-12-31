import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import {
  getCategoriaMeta,
  getEquipoEstado,
  getOperationalStatusMeta,
} from '../data/inventarioDemo.js'
import { inventarioApi } from '../services/profabApi.js'
import { formatDateShort } from '../utils/formatters.js'

export default function EquipoPublicoPage() {
  const { codigo } = useParams()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [ficha, setFicha] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      inventarioApi
        .obtenerFichaPublicaQr(codigo)
        .then((res) => {
          if (active) setFicha(res)
        })
        .catch((err) => {
          if (active) {
            setError(
              err.message || 'No encontramos una ficha activa asociada a este código QR.',
            )
          }
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [codigo])

  if (loading) {
    return (
      <div className="profab-shell min-h-screen profab-canvas py-16 px-4 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--salcot-accent-text)]" />
        <p className="text-sm font-semibold text-[var(--salcot-text-muted)]">
          Consultando ficha técnica QR...
        </p>
      </div>
    )
  }

  if (error || !ficha?.equipo) {
    return (
      <div className="profab-shell min-h-screen profab-canvas py-12 px-4 flex items-center justify-center">
        <div className="max-w-sm w-full profab-card p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7 text-rose-500" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-extrabold text-[var(--salcot-text)]">
              Ficha QR no disponible
            </h1>
            <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/inventario' : '/login')}
            className="w-full py-3 px-4 rounded-xl profab-btn-primary text-white text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            {isAuthenticated ? 'Volver a Inventario' : 'Ir a Salcot'}
          </button>
        </div>
      </div>
    )
  }

  const { equipo, negocio } = ficha
  const estado = getEquipoEstado(equipo?.proximoVencimiento)
  const opMeta = getOperationalStatusMeta(equipo?.estadoOperativo)
  const catMeta = getCategoriaMeta(equipo?.categoria)
  const providerName = negocio?.nombre || 'Proveedor Salcot'
  const providerPhone = (negocio?.telefonoWhatsapp || '').replace(/[^\d]/g, '')
  const waMsg = encodeURIComponent(
    `Hola ${providerName}, escaneé el QR del equipo ${equipo.codigoQr} (${equipo.nombre}) y solicito información o servicio técnico.`,
  )

  const statusTone =
    estado.code === 'VENCIDO'
      ? {
          bg: 'bg-rose-500/12 border-rose-500/35',
          text: 'text-rose-500',
          title: 'Revisión o plazo vencido',
          desc: 'Este equipo requiere atención técnica o renovación.',
        }
      : estado.code === 'POR_VENCER'
        ? {
            bg: 'bg-amber-500/12 border-amber-500/35',
            text: 'text-amber-500',
            title: `Próximo mantenimiento (${estado.label})`,
            desc: `Contacta a ${providerName} para agendar revisión o renovación.`,
          }
        : {
            bg: 'bg-emerald-500/12 border-emerald-500/35',
            text: 'text-emerald-500',
            title: `Equipo verificado · ${opMeta.label}`,
            desc: `Registro activo y respaldado por ${providerName}.`,
          }

  return (
    <div className="profab-shell min-h-screen profab-canvas py-6 px-4">
      <div className="max-w-md mx-auto space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/inventario' : '/login')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] cursor-pointer transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAuthenticated ? 'Volver a Inventario' : 'Ir a Salcot'}</span>
          </button>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
            <QrCode className="w-3 h-3 text-[var(--salcot-accent-text)]" />
            Ficha pública QR
          </span>
        </div>

        <section className="profab-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[var(--salcot-border)] flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] flex items-center justify-center overflow-hidden p-1 shrink-0">
              <img
                src={negocio?.logoUrl || '/salcot-logo.png'}
                alt={providerName}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
                Control y respaldo de
              </p>
              <h1 className="text-sm font-extrabold text-[var(--salcot-text)] truncate">
                {providerName}
              </h1>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className={`rounded-2xl border p-4 flex items-start gap-3 ${statusTone.bg}`}>
              {estado.code === 'VENCIDO' || estado.code === 'POR_VENCER' ? (
                <ShieldAlert className={`w-6 h-6 shrink-0 mt-0.5 ${statusTone.text}`} />
              ) : (
                <ShieldCheck className={`w-6 h-6 shrink-0 mt-0.5 ${statusTone.text}`} />
              )}
              <div>
                <p className={`text-sm font-extrabold ${statusTone.text}`}>{statusTone.title}</p>
                <p className="text-xs text-[var(--salcot-text-2)] mt-0.5">{statusTone.desc}</p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--salcot-surface-2)] text-[11px] font-extrabold font-mono-num text-[var(--salcot-text)]">
                  {equipo.codigoQr}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--salcot-surface-2)] text-[11px] font-bold text-[var(--salcot-text-2)]">
                  {catMeta.label}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-[var(--salcot-text)] leading-tight pt-1">
                {equipo.nombre}
              </h2>
              {(equipo.capacidad || equipo.marca) && (
                <p className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                  {[equipo.marca, equipo.capacidad].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>

            <div className="salcot-group">
              <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--salcot-text-muted)]">Estado</span>
                <strong className="text-[var(--salcot-text)]">{opMeta.label}</strong>
              </div>
              {equipo.clienteNombre && (
                <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--salcot-text-muted)]">Asignado a</span>
                  <strong className="text-[var(--salcot-text)] text-right">
                    {equipo.clienteNombre}
                  </strong>
                </div>
              )}
              <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--salcot-text-muted)] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Ubicación
                </span>
                <strong className="text-[var(--salcot-text)] text-right">
                  {equipo.ubicacion || '—'}
                </strong>
              </div>
              <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--salcot-text-muted)]">N.º de serie</span>
                <strong className="text-[var(--salcot-text)] font-mono-num">
                  {equipo.serie || '—'}
                </strong>
              </div>
              {equipo.numeroPlaca && (
                <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--salcot-text-muted)]">N.º de placa</span>
                  <strong className="text-[var(--salcot-text)] font-mono-num">
                    {equipo.numeroPlaca}
                  </strong>
                </div>
              )}
              {equipo.fechaFabricacion && (
                <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--salcot-text-muted)]">Fecha de fabricación</span>
                  <strong className="text-[var(--salcot-text)]">
                    {formatDateShort(equipo.fechaFabricacion)}
                  </strong>
                </div>
              )}
              <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--salcot-text-muted)]">Último registro</span>
                <strong className="text-[var(--salcot-text)]">
                  {equipo.ultimaRevision ? formatDateShort(equipo.ultimaRevision) : '—'}
                </strong>
              </div>
              {equipo.proximoVencimiento && (
                <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--salcot-text-muted)]">Próximo mantenimiento</span>
                  <strong className={`${statusTone.text} text-right`}>
                    {formatDateShort(equipo.proximoVencimiento)}
                    {equipo.proximaAccion ? ` · ${equipo.proximaAccion}` : ''}
                  </strong>
                </div>
              )}
              {equipo.pruebaHidrostatica && (
                <div className="salcot-group-row px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--salcot-text-muted)]">Prueba hidrostática</span>
                  <strong className="text-[var(--salcot-text)]">
                    {formatDateShort(equipo.pruebaHidrostatica)}
                  </strong>
                </div>
              )}
            </div>

            {providerPhone && (
              <a
                href={`https://wa.me/${providerPhone}?text=${waMsg}`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Contactar por WhatsApp</span>
              </a>
            )}

            <div className="space-y-2 pt-2 border-t border-[var(--salcot-border)]">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Historial de seguimiento
              </p>
              {(equipo.historial || []).map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl bg-[var(--salcot-surface-2)]/60 border border-[var(--salcot-border)] p-3 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[var(--salcot-text)]">{h.tipo}</span>
                      <span className="text-[10px] font-mono-num text-[var(--salcot-text-muted)]">
                        {formatDateShort(h.fecha)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--salcot-text-2)] mt-0.5">{h.nota}</p>
                    {h.tecnico && (
                      <p className="text-[10px] text-[var(--salcot-text-muted)] mt-0.5">
                        Responsable: {h.tecnico}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <p className="text-center text-[11px] text-[var(--salcot-text-muted)]">
          Control digital de inventario impulsado por{' '}
          <Link to="/login" className="font-bold text-[var(--salcot-text)] hover:underline">
            Salcot
          </Link>
        </p>
      </div>
    </div>
  )
}
