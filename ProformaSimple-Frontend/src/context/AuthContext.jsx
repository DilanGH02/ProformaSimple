import { useCallback, useEffect, useState } from 'react'
import { getToken, setActiveNegocioId, setToken } from '../services/apiClient.js'
import { authApi, invitacionesApi, negocioApi } from '../services/profabApi.js'
import { AuthContext } from './authContextInstance.js'

const SESSION_CACHE_KEY = 'salcot-session-cache'

function readCachedSession() {
  try {
    if (!getToken()) return null
    const raw = localStorage.getItem(SESSION_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.negocio?.id) {
      setActiveNegocioId(parsed.negocio.id)
    }
    return parsed?.usuario ? parsed : null
  } catch {
    return null
  }
}

function writeCachedSession(data) {
  try {
    if (!data?.usuario) {
      localStorage.removeItem(SESSION_CACHE_KEY)
      return
    }
    if (data?.negocio?.id) {
      setActiveNegocioId(data.negocio.id)
    }
    const { accessToken: _omit, ...safeSnapshot } = data
    void _omit
    localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(safeSnapshot))
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }) {
  const [session, setSessionState] = useState(() => readCachedSession())
  const [loading, setLoading] = useState(() => Boolean(getToken()) && !readCachedSession())

  const setSession = useCallback((updater) => {
    setSessionState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      writeCachedSession(next)
      return next
    })
  }, [])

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
    } catch (err) {
      if (err?.status === 401) {
        setToken(null)
        setSession(null)
        return null
      }
      return readCachedSession()
    } finally {
      setLoading(false)
    }
  }, [setSession])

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
        if (err?.status === 401) {
          setToken(null)
          setSession(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [setSession])

  useEffect(() => {
    const onSessionChange = () => {
      if (!getToken()) setSession(null)
    }
    window.addEventListener('profab-session-changed', onSessionChange)
    return () => window.removeEventListener('profab-session-changed', onSessionChange)
  }, [setSession])

  const login = async (correo, contrasena, codigoInvitacion) => {
    const data = await authApi.login(correo, contrasena, codigoInvitacion)
    setSession(data)
    return data
  }

  const loginWithGoogle = async (idToken, codigoInvitacion) => {
    const data = await authApi.loginWithGoogle(idToken, codigoInvitacion)
    setSession(data)
    return data
  }

  const register = async (
    correo,
    contrasena,
    nombreNegocio,
    aceptaTerminos = true,
    extra = {},
  ) => {
    const data = await authApi.register(
      correo,
      contrasena,
      nombreNegocio,
      aceptaTerminos,
      extra,
    )
    setSession(data)
    return data
  }

  const cambiarNegocio = async (negocioId) => {
    const data = await negocioApi.cambiarActivo(negocioId)
    setSession(data)
    return data
  }

  const crearNegocioPropio = async (nombre) => {
    const data = await negocioApi.crearNuevo(nombre)
    setSession(data)
    return data
  }

  const aceptarInvitacion = async (codigo) => {
    const res = await invitacionesApi.aceptar(codigo)
    if (res?.session) {
      setSession(res.session)
    }
    return res
  }

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload)
    setSession(data)
    return data
  }

  const logout = async () => {
    await authApi.logout()
    setSession(null)
  }

  const deleteAccount = async (payload) => {
    const res = await authApi.deleteAccount(payload)
    setSession(null)
    return res
  }

  const updateNegocioState = (negocio, onboardingCompleto = true) => {
    setSession((prev) => {
      if (!prev) return prev
      const updatedMisNegocios = Array.isArray(prev.misNegocios)
        ? prev.misNegocios.map((n) =>
            Number(n.id) === Number(negocio?.id)
              ? {
                  ...n,
                  nombre: negocio.nombre || n.nombre,
                  logoUrl: negocio.logoUrl ?? n.logoUrl,
                }
              : n,
          )
        : []
      return {
        ...prev,
        usuario: {
          ...prev.usuario,
          onboardingCompleto:
            onboardingCompleto ?? prev.usuario.onboardingCompleto,
        },
        misNegocios: updatedMisNegocios,
        negocio,
      }
    })
  }

  const updateSuscripcionState = (suscripcion) => {
    setSession((prev) => (prev ? { ...prev, suscripcion } : prev))
  }

  const rol = session?.rol || session?.negocio?.miRol || 'DUENO'
  const esAdminODueno = rol === 'DUENO' || rol === 'ADMIN'
  const puedeEditar = rol === 'DUENO' || rol === 'ADMIN' || rol === 'TECNICO'
  const esSoloLectura = rol === 'LECTURA'

  return (
    <AuthContext.Provider
      value={{
        session,
        usuario: session?.usuario ?? null,
        negocio: session?.negocio ?? null,
        suscripcion: session?.suscripcion ?? null,
        rol,
        miembro: session?.miembro ?? null,
        misNegocios: session?.misNegocios ?? [],
        esAdminODueno,
        puedeEditar,
        esSoloLectura,
        isAuthenticated: Boolean(session?.usuario),
        loading,
        login,
        loginWithGoogle,
        register,
        cambiarNegocio,
        crearNegocioPropio,
        aceptarInvitacion,
        updateProfile,
        logout,
        deleteAccount,
        refreshSession,
        updateNegocioState,
        updateSuscripcionState,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
