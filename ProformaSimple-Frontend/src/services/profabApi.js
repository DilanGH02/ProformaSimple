import { api, setToken } from './apiClient.js'

export const authApi = {
  async login(correo, contrasena) {
    const res = await api('/auth/login', {
      method: 'POST',
      auth: false,
      body: { correo, contrasena },
    })
    setToken(res.accessToken)
    return res
  },
  async loginWithGoogle(idToken) {
    const res = await api('/auth/google', {
      method: 'POST',
      auth: false,
      body: {
        idToken,
        aceptaTerminos: true,
        terminosVersion: '2026-01',
      },
    })
    setToken(res.accessToken)
    return res
  },
  async register(correo, contrasena, nombreNegocio, aceptaTerminos = true) {
    const res = await api('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        correo,
        contrasena,
        nombreNegocio,
        aceptaTerminos,
        terminosVersion: '2026-01',
      },
    })
    setToken(res.accessToken)
    return res
  },
  async me(signal) {
    const res = await api('/auth/me', { signal })
    if (res?.accessToken) {
      setToken(res.accessToken)
    }
    return res
  },
  async changePassword({ contrasenaActual, nuevaContrasena }) {
    const res = await api('/auth/change-password', {
      method: 'POST',
      body: { contrasenaActual, nuevaContrasena },
    })
    if (res?.accessToken) {
      setToken(res.accessToken)
    }
    return res
  },
  forgotPassword(correo) {
    return api('/auth/forgot-password', {
      method: 'POST',
      auth: false,
      body: { correo },
    })
  },
  resetPassword({ correo, codigo, nuevaContrasena }) {
    return api('/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: { correo, codigo, nuevaContrasena },
    })
  },
  async deleteAccount(payload) {
    const body =
      typeof payload === 'string' ? { contrasena: payload } : payload || {}
    const res = await api('/auth/account', {
      method: 'DELETE',
      body,
    })
    setToken(null)
    return res
  },
  async logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // Ignorar si ya expiró el token
    } finally {
      setToken(null)
    }
  },
}

export const negocioApi = {
  obtener() {
    return api('/negocio')
  },
  actualizar(data) {
    return api('/negocio', { method: 'PATCH', body: data })
  },
  completarOnboarding(data) {
    return api('/negocio/onboarding', { method: 'POST', body: data })
  },
  subirLogo(file) {
    const formData = new FormData()
    formData.append('file', file)
    return api('/negocio/logo', { method: 'POST', body: formData })
  },
  eliminarLogo() {
    return api('/negocio/logo', { method: 'DELETE' })
  },
  obtenerLogoInline() {
    return api('/negocio/logo-inline')
  },
}

export const clientesApi = {
  listar(q = '') {
    const qs = q ? `?q=${encodeURIComponent(q)}` : ''
    return api(`/clientes${qs}`)
  },
  crear(data) {
    return api('/clientes', { method: 'POST', body: data })
  },
  actualizar(id, data) {
    return api(`/clientes/${id}`, { method: 'PATCH', body: data })
  },
  eliminar(id) {
    return api(`/clientes/${id}`, { method: 'DELETE' })
  },
}

export const cotizacionesApi = {
  resumen() {
    return api('/cotizaciones/resumen')
  },
  listar(filtro = 'todos', q = '') {
    const params = new URLSearchParams()
    if (filtro && filtro !== 'todos') params.set('filtro', filtro)
    if (q?.trim()) params.set('q', q.trim())
    const suffix = params.toString() ? `?${params.toString()}` : ''
    return api(`/cotizaciones${suffix}`)
  },
  detalle(id) {
    return api(`/cotizaciones/${id}`)
  },
  crear(data) {
    return api('/cotizaciones', { method: 'POST', body: data })
  },
  actualizar(id, data) {
    return api(`/cotizaciones/${id}`, { method: 'PATCH', body: data })
  },
  actualizarEstado(id, estado) {
    return api(`/cotizaciones/${id}/estado`, {
      method: 'PATCH',
      body: { estado },
    })
  },
  eliminar(id) {
    return api(`/cotizaciones/${id}`, { method: 'DELETE' })
  },
  registrarAbono(cotizacionId, data) {
    return api(`/cotizaciones/${cotizacionId}/abonos`, {
      method: 'POST',
      body: data,
    })
  },
  anularAbono(cotizacionId, abonoId) {
    return api(`/cotizaciones/${cotizacionId}/abonos/${abonoId}`, {
      method: 'DELETE',
    })
  },
}

export const suscripcionApi = {
  obtener() {
    return api('/suscripcion')
  },
  cambiarPlan(plan, referenciaPago) {
    return api('/suscripcion/cambiar-plan', {
      method: 'POST',
      body: { plan, referenciaPago },
    })
  },
}

export const plantillasApi = {
  listar() {
    return api('/plantillas')
  },
}
