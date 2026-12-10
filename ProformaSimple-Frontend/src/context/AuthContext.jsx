import { useCallback, useEffect, useState } from 'react'
import { getToken, setToken } from '../services/apiClient.js'
import { authApi } from '../services/profabApi.js'
import { AuthContext } from './authContextInstance.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  const refreshSession = useCallback(async () => {
    if (!getToken()) {
      setSession(null)
      setLoading(false)
      return null
    }
    try {
      const data = await authApi.me()
      setSession(data)
      return data
    } catch {
      setToken(null)
      setSession(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!getToken()) return
    let active = true
    const controller = new AbortController()

    authApi
      .me(controller.signal)
      .then((data) => {
        if (active) setSession(data)
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return
        setToken(null)
        setSession(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    const onSessionChange = () => {
      if (!getToken()) setSession(null)
    }
    window.addEventListener('profab-session-changed', onSessionChange)
    return () => window.removeEventListener('profab-session-changed', onSessionChange)
  }, [])

  const login = async (correo, contrasena) => {
    const data = await authApi.login(correo, contrasena)
    setSession(data)
    return data
  }

  const register = async (correo, contrasena, nombreNegocio) => {
    const data = await authApi.register(correo, contrasena, nombreNegocio)
    setSession(data)
    return data
  }

  const logout = async () => {
    await authApi.logout()
    setSession(null)
  }

  const updateNegocioState = (negocio, onboardingCompleto = true) => {
    setSession((prev) =>
      prev
        ? {
            ...prev,
            usuario: {
              ...prev.usuario,
              onboardingCompleto: onboardingCompleto ?? prev.usuario.onboardingCompleto,
            },
            negocio,
          }
        : prev,
    )
  }

  const updateSuscripcionState = (suscripcion) => {
    setSession((prev) => (prev ? { ...prev, suscripcion } : prev))
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        usuario: session?.usuario ?? null,
        negocio: session?.negocio ?? null,
        suscripcion: session?.suscripcion ?? null,
        isAuthenticated: Boolean(session?.usuario),
        loading,
        login,
        register,
        logout,
        refreshSession,
        updateNegocioState,
        updateSuscripcionState,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
