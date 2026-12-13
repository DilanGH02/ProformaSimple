import { useEffect } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined
    const duration = toast.type === 'error' ? 5500 : 4000
    const timer = setTimeout(() => onClose?.(), duration)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null

  const isError = toast.type === 'error'

  return (
    <div className="fixed top-[4.6rem] sm:top-[4.75rem] right-3.5 left-3.5 sm:left-auto sm:right-5 z-[85] flex justify-center sm:justify-end pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border max-w-md w-full sm:w-auto transition-all ${
          isError
            ? 'bg-rose-950 text-rose-50 border-rose-500/45'
            : 'bg-[#15151C] text-white border-white/15'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
        )}
        <p className="text-xs sm:text-sm font-semibold leading-snug flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          aria-label="Cerrar aviso"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
