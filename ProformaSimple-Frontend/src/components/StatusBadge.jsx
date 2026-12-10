const STYLES = {
  PENDIENTE: 'bg-amber-100/90 text-amber-800 border-amber-200',
  APROBADA: 'bg-violet-100/90 text-violet-800 border-violet-200',
  PAGADA: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
  RECHAZADA: 'bg-rose-100/90 text-rose-800 border-rose-200',
}

const LABELS = {
  PENDIENTE: 'Pendiente',
  APROBADA: 'Con saldo',
  PAGADA: 'Pagada',
  RECHAZADA: 'Rechazada',
}

export default function StatusBadge({ estado, size = 'sm' }) {
  const key = (estado || 'PENDIENTE').toUpperCase()
  const style = STYLES[key] || STYLES.PENDIENTE
  const label = LABELS[key] || key

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold border whitespace-nowrap ${style} ${
        size === 'md' ? 'text-xs px-3 py-1' : 'text-[11px] px-2.5 py-0.5'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 ${
          key === 'PAGADA'
            ? 'bg-emerald-500'
            : key === 'APROBADA'
              ? 'bg-violet-600'
              : key === 'RECHAZADA'
                ? 'bg-rose-500'
                : 'bg-amber-500'
        }`}
      />
      {label}
    </span>
  )
}