const configuredUrl = import.meta.env.VITE_API_URL || '/api'
export const API_URL = configuredUrl.replace(/\/+$/, '')

const TOKEN_KEY = 'profab-access-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
  window.dispatchEvent(new Event('profab-session-changed'))
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = new Headers()
  const token = getToken()
  if (auth && token) {
    headers.set('Authorization', `Bearer ${token}`)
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
      'No se pudo conectar con el servidor de ProformaSimple. Verifica que el backend esté en ejecución.',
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
