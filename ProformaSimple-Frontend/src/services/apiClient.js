const PRODUCTION_FALLBACK_API_URL = 'https://salcot-api.onrender.com/api'
const rawConfiguredUrl = (import.meta.env.VITE_API_URL || '').trim()
const isNativeCapacitor =
  typeof window !== 'undefined' &&
  Boolean(window.Capacitor?.isNativePlatform?.() || window.Capacitor?.getPlatform?.() === 'android')

const resolvedUrl =
  import.meta.env.PROD &&
  isNativeCapacitor &&
  (!rawConfiguredUrl || /localhost|127\.0\.0\.1/i.test(rawConfiguredUrl) || rawConfiguredUrl.startsWith('/'))
    ? PRODUCTION_FALLBACK_API_URL
    : rawConfiguredUrl || '/api'

export const API_URL = resolvedUrl.replace(/\/+$/, '')

const TOKEN_KEY = 'profab-access-token'
const ACTIVE_NEGOCIO_KEY = 'salcot-active-negocio-id'

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export const getActiveNegocioId = () => {
  const raw = localStorage.getItem(ACTIVE_NEGOCIO_KEY)
  return raw && /^\d+$/.test(raw) ? Number(raw) : null
}

export function setActiveNegocioId(negocioId) {
  if (negocioId && Number(negocioId) > 0) {
    localStorage.setItem(ACTIVE_NEGOCIO_KEY, String(Number(negocioId)))
  } else {
    localStorage.removeItem(ACTIVE_NEGOCIO_KEY)
  }
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ACTIVE_NEGOCIO_KEY)
  }
  window.dispatchEvent(new Event('profab-session-changed'))
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', body, auth = true, negocioId, signal } = {}) {
  const headers = new Headers()
  const token = getToken()
  if (auth && token) {
    headers.set('Authorization', `Bearer ${token}`)
    const targetNegocioId = negocioId ?? getActiveNegocioId()
    if (targetNegocioId) {
      headers.set('X-Negocio-Id', String(targetNegocioId))
    }
  }

  const isFormData = body instanceof FormData
  if (body !== undefined && !isFormData) {
    headers.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(
      'No pudimos conectarnos en este momento. Revisa tu conexión a internet e inténtalo de nuevo.',
      0,
    )
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    if (auth && response.status === 401) {
      setToken(null)
    }
    const detail = payload?.message || payload?.error
    throw new ApiError(
      Array.isArray(detail)
        ? detail.join('. ')
        : typeof detail === 'string'
          ? detail
          : 'No se pudo completar la operación.',
      response.status,
    )
  }

  return payload
}
