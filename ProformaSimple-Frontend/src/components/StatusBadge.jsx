import { Check, Clock, CircleDot, X } from 'lucide-react'

const META = {
  PENDIENTE: {
    label: 'Pendiente',
    icon: Clock,
    iconColor: 'text-[var(--salcot-text-muted)]',
  },
  APROBADA: {
    label: 'Con saldo',
    icon: CircleDot,
    iconColor: 'text-[var(--salcot-accent-text)]',
  },
  PAGADA: {
    label: 'Pagada',
    icon: Check,
    iconColor: 'text-[var(--salcot-text)]',
  },
  RECHAZADA: {
    label: 'Rechazada',
    icon: X,
    iconColor: 'text-[var(--salcot-text-muted)]',
  },
}

export default function StatusBadge({ estado, size = 'sm' }) {
  const key = (estado || 'PENDIENTE').toUpperCase()
  const { label, icon: Icon, iconColor } = META[key] || META.PENDIENTE

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-semibold border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)] whitespace-nowrap ${
        size === 'md' ? 'text-xs px-2.5 py-1' : 'text-[11px] px-2 py-0.5'
      }`}
    >
      <Icon aria-hidden="true" className={`w-3 h-3 shrink-0 stroke-[2.2] ${iconColor}`} />
      <span>{label}</span>
    </span>
  )
}
