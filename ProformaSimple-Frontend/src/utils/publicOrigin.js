const PUBLIC_WEB_FALLBACK_ORIGIN = 'https://salcot.pages.dev'

/**
 * Devuelve el origen web público para enlaces compartibles (QR públicos e invitaciones).
 * En Capacitor (Android/iOS), window.location.origin apunta a localhost, por lo que
 * siempre se resuelve al dominio público de producción.
 */
export function getPublicWebOrigin() {
  const configured = (import.meta.env.VITE_PUBLIC_WEB_URL || '').trim().replace(/\/+$/, '')
  if (typeof window === 'undefined') return configured || PUBLIC_WEB_FALLBACK_ORIGIN

  const isNative = Boolean(
    window.Capacitor?.isNativePlatform?.() ||
      window.Capacitor?.getPlatform?.() === 'android' ||
      window.Capacitor?.getPlatform?.() === 'ios',
  )
  const origin = window.location?.origin || ''
  const isLocalOrigin = /^(https?|capacitor|ionic):\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
    origin,
  )

  if (isNative || !origin || isLocalOrigin) {
    return configured || PUBLIC_WEB_FALLBACK_ORIGIN
  }
  return origin
}
