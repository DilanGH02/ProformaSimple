import { useEffect, useState } from 'react'
import { Check, Download, ExternalLink, FileText, Loader2, Share2, X } from 'lucide-react'
import {
  isNativeApp,
  savePdfFromUrlToDeviceNatively,
  sharePdfFromUrlNatively,
} from '../../services/nativeBridge.js'

let pdfjsLibPromise = null

async function loadPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([lib, workerMod]) => {
      lib.GlobalWorkerOptions.workerSrc = workerMod.default
      return lib
    })
  }
  return pdfjsLibPromise
}

export default function PdfPreviewDialog({
  dialogRef,
  title,
  previewUrl,
  loading = false,
  fileName = 'vista-previa-salcot.pdf',
  onClose,
}) {
  const [renderState, setRenderState] = useState({
    url: '',
    pages: [],
    error: false,
  })

  useEffect(() => {
    if (!previewUrl) return

    let cancelled = false
    let pdfDoc = null

    async function renderPdfPages() {
      try {
        const [pdfjsLib, response] = await Promise.all([loadPdfJs(), fetch(previewUrl)])
        const buffer = await response.arrayBuffer()
        if (cancelled) return

        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
        pdfDoc = await loadingTask.promise
        if (cancelled) return

        const dpr = Math.min(window.devicePixelRatio || 1.5, 2)
        const targetWidth = Math.min(window.innerWidth - 32, 820)
        const pages = []

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
          const page = await pdfDoc.getPage(pageNum)
          const baseViewport = page.getViewport({ scale: 1 })
          const scale = (targetWidth / baseViewport.width) * dpr
          const viewport = page.getViewport({ scale })

          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          const ctx = canvas.getContext('2d')

          await page.render({ canvasContext: ctx, viewport }).promise
          if (cancelled) return

          pages.push({
            pageNum,
            src: canvas.toDataURL('image/png'),
          })
        }

        if (!cancelled) {
          setRenderState({ url: previewUrl, pages, error: false })
        }
      } catch {
        if (!cancelled) {
          setRenderState({ url: previewUrl, pages: [], error: true })
        }
      }
    }

    renderPdfPages()

    return () => {
      cancelled = true
      pdfDoc?.destroy?.()
    }
  }, [previewUrl])

  const isSynced = Boolean(previewUrl) && renderState.url === previewUrl
  const isBusy = loading || (Boolean(previewUrl) && !isSynced)
  const renderedPages = isSynced ? renderState.pages : []
  const renderError = isSynced ? renderState.error : false
  const nativeMode = isNativeApp()

  const [savingNative, setSavingNative] = useState(false)
  const [savedNote, setSavedNote] = useState('')

  const handleNativeShare = async () => {
    if (!previewUrl) return
    try {
      await sharePdfFromUrlNatively({ url: previewUrl, filename: fileName, title })
    } catch {
      // El usuario canceló o falló el intent nativo
    }
  }

  const handleNativeSave = async () => {
    if (!previewUrl || savingNative) return
    setSavingNative(true)
    setSavedNote('')
    try {
      const res = await savePdfFromUrlToDeviceNatively({ url: previewUrl, filename: fileName })
      setSavedNote(`Guardado en ${res.locationLabel}`)
    } catch {
      setSavedNote('No se pudo guardar. Usa Compartir para guardarlo.')
    } finally {
      setSavingNative(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="pdf-preview-dialog-title"
      onClose={() => {
        setSavedNote('')
        onClose?.()
      }}
      className="fixed inset-0 m-auto w-[calc(100%-0.75rem)] sm:w-[calc(100%-2rem)] max-w-4xl rounded-2xl bg-[var(--salcot-surface)] text-[var(--salcot-text)] border border-[var(--salcot-border)] shadow-2xl overflow-hidden backdrop:bg-black/80"
    >
      {/* Barra superior: título a la izquierda, Guardar + Compartir/Abrir + X siempre arriba a la derecha */}
      <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-[var(--salcot-border)] px-3.5 sm:px-5 py-3 bg-[var(--salcot-surface)]">
        <h2
          id="pdf-preview-dialog-title"
          className="text-xs sm:text-base font-extrabold text-[var(--salcot-text)] truncate min-w-0 flex-1"
        >
          {title}
        </h2>

        <div className="flex items-center gap-1.5 shrink-0">
          {previewUrl &&
            (nativeMode ? (
              <>
                <button
                  type="button"
                  onClick={handleNativeSave}
                  disabled={savingNative}
                  aria-label="Guardar PDF en el celular"
                  title="Guardar PDF en Documentos/Salcot"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full salcot-btn-secondary text-[11px] sm:text-xs font-bold transition cursor-pointer disabled:opacity-60"
                >
                  {savingNative ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedNote.startsWith('Guardado') ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Guardar</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full profab-btn-primary text-white text-[11px] sm:text-xs font-bold transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartir</span>
                </button>
              </>
            ) : (
              <>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full profab-btn-primary text-white text-[11px] sm:text-xs font-bold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir</span>
                </a>
                <a
                  href={previewUrl}
                  download={fileName}
                  aria-label="Descargar PDF"
                  title="Descargar PDF"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full salcot-btn-secondary text-[11px] sm:text-xs font-bold transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Descargar</span>
                </a>
              </>
            ))}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Cerrar vista previa"
            title="Cerrar"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-2)] hover:bg-[var(--salcot-surface-2)] cursor-pointer shrink-0 transition"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>

      {savedNote && (
        <div className="px-4 py-2 text-xs font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-b border-emerald-500/20 text-center">
          {savedNote}
        </div>
      )}

      {/* Cuerpo: renderizado real en imagen/canvas compatible con Android, iOS y Desktop */}
      <div className="h-[min(78dvh,50rem)] overflow-y-auto bg-[var(--salcot-canvas)] p-2.5 sm:p-5">
        {isBusy ? (
          <div className="flex flex-col items-center justify-center gap-2.5 h-full text-slate-600 px-4 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-violet-700" />
            <p className="text-xs sm:text-sm font-semibold">Generando PDF real con tus datos...</p>
          </div>
        ) : renderError ? (
          <div className="flex flex-col items-center justify-center gap-3 h-full text-slate-700 px-4 text-center">
            <FileText className="w-10 h-10 text-violet-700" />
            <p className="text-sm font-bold">Tu PDF real está listo</p>
            <p className="text-xs text-slate-500 max-w-xs">
              Usa los botones de arriba para abrirlo o descargarlo en tu dispositivo.
            </p>
            {previewUrl && (
              <a
                href={previewUrl}
                download={fileName}
                className="inline-flex items-center gap-2 px-4 py-2 bg-violet-700 text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                Descargar PDF
              </a>
            )}
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4 flex flex-col items-center">
            {renderedPages.map((page) => (
              <div
                key={page.pageNum}
                className="w-full max-w-[780px] bg-white shadow-lg border border-slate-300/80 overflow-hidden"
              >
                <img
                  src={page.src}
                  alt={`Página ${page.pageNum} del PDF`}
                  className="block w-full h-auto"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </dialog>
  )
}
