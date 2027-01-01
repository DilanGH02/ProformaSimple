import { useState } from 'react'
import { Boxes, QrCode, Sparkles, Users, X } from 'lucide-react'

const WHATS_NEW_KEY = 'salcot_whats_new_v1_1_1_seen'

const HIGHLIGHTS = [
  {
    icon: Boxes,
    title: 'Catálogo e Inventario',
    desc: 'Guarda tus productos con stock o en modo solo precio, jálalos al cotizar y clona proformas anteriores en un toque.',
  },
  {
    icon: QrCode,
    title: 'Control de Equipos con QR',
    desc: 'Lleva el historial de mantenimientos, alertas y préstamos de cada unidad, con ficha pública por WhatsApp y escáner rápido.',
  },
  {
    icon: Users,
    title: 'Trabajo en equipo e invitaciones',
    desc: 'Invita técnicos, administradores o visores a tu negocio con código corto y administra múltiples negocios desde tu cuenta.',
  },
]

function hasSeenWhatsNew() {
  try {
    return localStorage.getItem(WHATS_NEW_KEY) === '1'
  } catch {
    return true
  }
}

export default function WhatsNewModal() {
  const [open, setOpen] = useState(() => !hasSeenWhatsNew())

  if (!open) return null

  const handleClose = () => {
    try {
      localStorage.setItem(WHATS_NEW_KEY, '1')
    } catch {
      // ignore storage errors
    }
    setOpen(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-2xl"
      >
        <div className="shrink-0 px-5 pt-4 pb-3 sm:px-6 sm:pt-5 border-b border-[var(--salcot-border)] flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--salcot-accent-soft)] border border-[var(--salcot-accent)]/30 text-[var(--salcot-accent-text)] text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
              <Sparkles className="w-3 h-3" />
              Novedades · Versión 1.1
            </span>
            <h2
              id="whats-new-title"
              className="text-lg sm:text-xl font-extrabold text-[var(--salcot-text)] leading-tight"
            >
              ¡Salcot se actualizó!
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
              Esto es lo nuevo que ya tienes disponible en tu cuenta:
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar novedades"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)]/55 p-3.5 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[var(--salcot-accent-soft)] border border-[var(--salcot-accent)]/25 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[var(--salcot-accent-text)]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-[var(--salcot-text)] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--salcot-text-muted)] leading-relaxed mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="shrink-0 px-5 pb-5 pt-3 sm:px-6 border-t border-[var(--salcot-border)]">
          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2.5 px-4 rounded-xl profab-btn-primary text-white text-sm font-extrabold cursor-pointer"
          >
            ¡Entendido, explorar!
          </button>
        </div>
      </div>
    </div>
  )
}
