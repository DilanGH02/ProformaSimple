import { useEffect, useState } from 'react'
import { ArrowUpRight, Download, X } from 'lucide-react'
import { API_URL } from '../../services/apiClient.js'
import { getNativeAppVersion, isNativeApp } from '../../services/nativeBridge.js'

function parseSemver(version) {
  const parts = String(version || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0)
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0]
}

function isOlderVersion(current, target) {
  const a = parseSemver(current)
  const b = parseSemver(target)
  for (let i = 0; i < 3; i++) {
    if (a[i] < b[i]) return true
    if (a[i] > b[i]) return false
  }
  return false
}

function readPreviewUpdateParam() {
  if (typeof window === 'undefined') return null
  const mode = new URLSearchParams(window.location.search).get('previewUpdate')
  if (mode !== 'optional' && mode !== 'forced') return null
  return {
    forced: mode === 'forced',
    installedVersion: '1.0.0',
    latestVersion: '1.1.0',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.salcot.app',
    releaseNotes:
      'Mejoras en el diseño de cotizaciones PDF, soporte offline mejorado y correcciones generales.',
  }
}

export default function AppUpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState(() => readPreviewUpdateParam())
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (readPreviewUpdateParam() || !isNativeApp()) return

    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)

    async function checkForUpdate() {
      try {
        const installedVersion = await getNativeAppVersion()
        if (!installedVersion || cancelled) return

        const res = await fetch(`${API_URL}/health/version`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!res.ok || cancelled) return

        const data = await res.json()
        const latest = data?.latestVersion
        const minSupported = data?.minSupportedVersion || latest
        const forced = Boolean(minSupported && isOlderVersion(installedVersion, minSupported))
        const available = Boolean(latest && isOlderVersion(installedVersion, latest))

        if (!cancelled && (forced || available)) {
          setUpdateInfo({
            forced,
            installedVersion,
            latestVersion: latest || minSupported,
            playStoreUrl:
              data?.playStoreUrl ||
              'https://play.google.com/store/apps/details?id=com.salcot.app',
            releaseNotes: data?.releaseNotes || '',
          })
        }
      } catch {
        // Sin conexión o timeout: no interrumpir al usuario (soporte offline)
      } finally {
        clearTimeout(timer)
      }
    }

    checkForUpdate()
    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  if (!updateInfo || (!updateInfo.forced && dismissed)) return null

  const openStore = () => {
    window.open(updateInfo.playStoreUrl, '_system')
  }

  if (updateInfo.forced) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="salcot-force-update-title"
        className="fixed inset-0 z-[100] bg-[var(--salcot-canvas)] flex flex-col items-center justify-center p-6 text-center"
      >
        <div className="w-full max-w-sm profab-card p-6 space-y-5">
          <img
            src="/salcot-logo.png"
            alt="Salcot"
            className="w-16 h-16 mx-auto object-contain drop-shadow-md"
          />

          <div className="space-y-1.5">
            <h2
              id="salcot-force-update-title"
              className="text-xl font-extrabold text-[var(--salcot-text)]"
            >
              Actualización necesaria
            </h2>
            <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] leading-relaxed">
              Para seguir usando Salcot actualiza a la versión{' '}
              <strong className="text-[var(--salcot-text)]">v{updateInfo.latestVersion}</strong> en
              Google Play.
            </p>
            {updateInfo.releaseNotes && (
              <p className="text-xs text-[var(--salcot-text-2)] bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] rounded-xl p-3 mt-2 text-left">
                {updateInfo.releaseNotes}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={openStore}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl profab-btn-primary text-white text-sm font-extrabold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Actualizar en Google Play</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="salcot-soft-update-title"
      className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--salcot-border-strong)] mx-auto -mt-1" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/salcot-logo.png"
              alt="Salcot"
              className="w-12 h-12 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <h2
                id="salcot-soft-update-title"
                className="text-base font-extrabold text-[var(--salcot-text)]"
              >
                Nueva versión disponible
              </h2>
              <p className="text-xs text-[var(--salcot-text-muted)]">
                Salcot v{updateInfo.latestVersion} lista en Google Play
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Cerrar aviso de actualización"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--salcot-text-muted)] hover:bg-[var(--salcot-surface-2)] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {updateInfo.releaseNotes && (
          <p className="text-xs text-[var(--salcot-text-2)] bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] rounded-xl p-3 leading-relaxed">
            {updateInfo.releaseNotes}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="py-2.5 px-4 rounded-xl salcot-btn-secondary text-xs font-bold cursor-pointer"
          >
            Más tarde
          </button>
          <button
            type="button"
            onClick={openStore}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl profab-btn-primary text-white text-xs font-extrabold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Actualizar</span>
          </button>
        </div>
      </div>
    </div>
  )
}
