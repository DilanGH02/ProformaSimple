import { CheckCircle2, AlertCircle, X } from 'lucide-react'

export default function Toast({ toast, onClose }) {
  if (!toast) return null

  const isError = toast.type === 'error'

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto z-50 flex justify-end pointer-events-none">
      <div
        role="status"
        className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border max-w-md w-full sm:w-auto transition-all ${
          isError
            ? 'bg-rose-950 text-rose-50 border-rose-800'
            : 'bg-[#2E1065] text-white border-violet-700/80'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
        )}
        <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-violet-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="Cerrar aviso"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}