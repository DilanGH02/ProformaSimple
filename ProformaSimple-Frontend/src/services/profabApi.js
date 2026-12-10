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
  async register(correo, contrasena, nombreNegocio) {
    const res = await api('/auth/register', {
      method: 'POST',
      auth: false,
      body: { correo, contrasena, nombreNegocio },
    })
    setToken(res.accessToken)
    return res
  },
  me(signal) {
    return api('/auth/me', { signal })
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
