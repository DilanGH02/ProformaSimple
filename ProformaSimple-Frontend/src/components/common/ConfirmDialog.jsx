import { Loader2 } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="salcot-confirm-dialog-title"
      onClick={() => !busy && onCancel?.()}
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4 safe-bottom"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

        <div className="space-y-1.5">
          <h2
            id="salcot-confirm-dialog-title"
            className="text-lg font-extrabold text-[var(--salcot-text)]"
          >
            {title}
          </h2>
          {message && (
            <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
              {message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="py-2.5 px-4 rounded-xl salcot-btn-secondary text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`py-2.5 px-4 rounded-xl text-white text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5 ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'profab-btn-primary'
            }`}
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
