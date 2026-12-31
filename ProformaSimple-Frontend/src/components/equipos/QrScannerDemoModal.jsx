import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, QrCode, ScanLine, Search, X } from 'lucide-react'

function extractTokenFromScannedValue(raw) {
  const clean = String(raw || '').trim()
  if (!clean) return ''
  const match = /\/q\/([^/?#]+)/i.exec(clean)
  if (match && match[1]) {
    return decodeURIComponent(match[1])
  }
  return clean
}

export default function QrScannerDemoModal({
  open,
  equipos = [],
  productos = [],
  onClose,
  onSelectEquipo,
  onSelectProducto,
}) {
  const [manualCode, setManualCode] = useState('')
  const [notFound, setNotFound] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraHint, setCameraHint] = useState('')
  const videoRef = useRef(null)

  const matchItem = useCallback(
    (rawValue) => {
      const token = extractTokenFromScannedValue(rawValue).toLowerCase()
      if (!token) return null

      const eq = equipos.find(
        (item) =>
          (item.publicToken || '').toLowerCase() === token ||
          (item.codigoQr || '').toLowerCase() === token ||
          (item.serie || '').toLowerCase() === token,
      )
      if (eq) return { type: 'EQUIPO', item: eq }

      const prod = productos.find(
        (item) =>
          (item.sku || '').toLowerCase() === token ||
          (item.nombre || '').toLowerCase() === token,
      )
      if (prod) return { type: 'PRODUCTO', item: prod }

      return null
    },
    [equipos, productos],
  )

  const handleMatched = useCallback(
    (matched) => {
      if (!matched) return
      if (matched.type === 'EQUIPO') {
        onSelectEquipo?.(matched.item)
      } else {
        onSelectProducto?.(matched.item)
      }
    },
    [onSelectEquipo, onSelectProducto],
  )

  useEffect(() => {
    if (!open) return
    let stream = null
    let rafId = null
    let cancelled = false

    const startScanner = async () => {
      if (
        typeof window === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        !('BarcodeDetector' in window)
      ) {
        setCameraHint('Ingresa el código QR o serie abajo para abrir la unidad al instante.')
        return
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
          setCameraActive(true)
        }

        let detector
        try {
          detector = new window.BarcodeDetector({
            formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e'],
          })
        } catch {
          detector = new window.BarcodeDetector({ formats: ['qr_code'] })
        }
        const scanLoop = async () => {
          if (cancelled || !videoRef.current) return
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current)
              if (codes && codes.length > 0 && codes[0].rawValue) {
                const found = matchItem(codes[0].rawValue)
                if (found) {
                  handleMatched(found)
                  return
                }
              }
            }
          } catch {
            // ignore transient frame error
          }
          rafId = requestAnimationFrame(scanLoop)
        }
        rafId = requestAnimationFrame(scanLoop)
      } catch {
        setCameraActive(false)
        setCameraHint('Sin acceso a cámara. Busca por código QR, SKU o serie abajo.')
      }
    }

    startScanner()

    return () => {
      cancelled = true
      if (rafId) cancelAnimationFrame(rafId)
      if (stream) stream.getTracks().forEach((t) => t.stop())
      setCameraActive(false)
    }
  }, [open, matchItem, handleMatched])

  if (!open) return null

  const handleLookup = (e) => {
    e.preventDefault()
    if (!manualCode.trim()) return
    const match = matchItem(manualCode)
    if (!match) {
      setNotFound(`No encontramos ningún ítem o unidad con código "${manualCode.trim()}".`)
      return
    }
    setNotFound('')
    setManualCode('')
    handleMatched(match)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="qr-scanner-title" className="text-lg font-extrabold text-[var(--salcot-text)]">
              Escanear o buscar código
            </h2>
            <p className="text-xs text-[var(--salcot-text-muted)]">
              Apunta la cámara al QR o código de barras, o escribe el SKU / código
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escáner"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visor de cámara */}
        <div className="relative rounded-2xl bg-[#09090d] border border-[var(--salcot-border-strong)] h-48 flex flex-col items-center justify-center gap-2 overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover ${
              cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
          <div className="relative z-10 w-32 h-32 rounded-2xl border-2 border-[var(--salcot-accent)] flex items-center justify-center bg-black/20">
            {cameraActive ? (
              <ScanLine className="w-9 h-9 text-white/80 animate-pulse" />
            ) : (
              <Camera className="w-9 h-9 text-[var(--salcot-accent-text)]" />
            )}
          </div>
          <p className="relative z-10 text-[11px] font-semibold text-white/80 px-4 text-center">
            {cameraActive
              ? 'Apunta al código QR de la etiqueta'
              : cameraHint || 'Iniciando lector QR...'}
          </p>
        </div>

        {(equipos.length > 0 || productos.length > 0) && (
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
              Acceso rápido reciente
            </p>
            <div className="flex flex-wrap gap-1.5">
              {equipos.slice(0, 4).map((eq) => (
                <button
                  key={`eq-${eq.id}`}
                  type="button"
                  onClick={() => onSelectEquipo?.(eq)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] border border-[var(--salcot-border)] text-xs font-bold text-[var(--salcot-text)] cursor-pointer transition"
                >
                  <QrCode className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />
                  <span className="font-mono-num">{eq.codigoQr}</span>
                </button>
              ))}
              {productos.slice(0, 4).map((prod) => (
                <button
                  key={`prd-${prod.id}`}
                  type="button"
                  onClick={() => onSelectProducto?.(prod)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] border border-[var(--salcot-border)] text-xs font-bold text-[var(--salcot-text)] cursor-pointer transition"
                >
                  <ScanLine className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="font-mono-num">{prod.sku}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Búsqueda manual por código, SKU o serie */}
        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--salcot-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value)
                setNotFound('')
              }}
              placeholder={productos[0]?.sku || equipos[0]?.codigoQr || 'Ej. PRD-001 o EXT-001'}
              className="salcot-input pl-9 uppercase font-mono-num"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl profab-btn-primary text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            Abrir
          </button>
        </form>
        {notFound && <p className="text-xs font-semibold text-rose-500">{notFound}</p>}
      </div>
    </div>
  )
}
