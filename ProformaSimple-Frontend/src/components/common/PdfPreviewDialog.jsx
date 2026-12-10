import { X } from 'lucide-react'

export default function PdfPreviewDialog({ dialogRef, title, previewUrl, onClose }) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="pdf-preview-dialog-title"
      onClose={onClose}
      className="fixed inset-0 m-auto w-[calc(100%-1.5rem)] max-w-5xl bg-white text-slate-900 border border-violet-200 shadow-2xl overflow-hidden backdrop:bg-[#190e2d]/65"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200 px-4 py-3 bg-violet-50/40">
        <h2 id="pdf-preview-dialog-title" className="text-base sm:text-lg font-bold text-slate-900">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener"
              className="text-xs sm:text-sm font-bold text-violet-800 underline"
            >
              Abrir PDF en otra pestaña
            </a>
          )}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Cerrar vista previa"
            className="p-2 text-violet-900 hover:bg-violet-100 cursor-pointer"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>
      {previewUrl && (
        <iframe
          src={previewUrl}
          title={title}
          className="block w-full h-[min(75dvh,50rem)] bg-slate-100"
        />
      )}
    </dialog>
  )
}
