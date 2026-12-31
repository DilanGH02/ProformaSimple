import { api, setActiveNegocioId, setToken } from './apiClient.js'

function syncAuthStorage(res) {
  if (res?.negocio?.id) {
    setActiveNegocioId(res.negocio.id)
  }
  if (res?.accessToken) {
    setToken(res.accessToken)
  }
}

export const authApi = {
  async login(correo, contrasena, codigoInvitacion) {
    const res = await api('/auth/login', {
      method: 'POST',
      auth: false,
      body: {
        correo,
        contrasena,
        ...(codigoInvitacion ? { codigoInvitacion } : {}),
      },
    })
    syncAuthStorage(res)
    return res
  },
  async loginWithGoogle(idToken, codigoInvitacion) {
    const res = await api('/auth/google', {
      method: 'POST',
      auth: false,
      body: {
        idToken,
        ...(codigoInvitacion ? { codigoInvitacion } : {}),
        aceptaTerminos: true,
        terminosVersion: '2026-01',
      },
    })
    syncAuthStorage(res)
    return res
  },
  async register(
    correo,
    contrasena,
    nombreNegocio,
    aceptaTerminos = true,
    extra = {},
  ) {
    const res = await api('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        correo,
        contrasena,
        ...(extra.nombre ? { nombre: extra.nombre } : {}),
        ...(nombreNegocio ? { nombreNegocio } : {}),
        ...(extra.codigoInvitacion ? { codigoInvitacion: extra.codigoInvitacion } : {}),
        aceptaTerminos,
        terminosVersion: '2026-01',
      },
    })
    syncAuthStorage(res)
    return res
  },
  async me(signal) {
    const res = await api('/auth/me', { signal })
    syncAuthStorage(res)
    return res
  },
  updateProfile(data) {
    return api('/auth/profile', {
      method: 'PATCH',
      body: data,
    })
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
  async cambiarActivo(negocioId) {
    const res = await api('/negocio/cambiar-activo', {
      method: 'POST',
      body: { negocioId },
    })
    if (res?.negocio?.id) {
      setActiveNegocioId(res.negocio.id)
    }
    return res
  },
  async crearNuevo(nombre) {
    const res = await api('/negocio/nuevo', {
      method: 'POST',
      body: { nombre },
    })
    if (res?.negocio?.id) {
      setActiveNegocioId(res.negocio.id)
    }
    return res
  },
  async eliminar(payload) {
    const res = await api('/negocio', {
      method: 'DELETE',
      body: payload,
    })
    if (res?.negocio?.id) {
      setActiveNegocioId(res.negocio.id)
    }
    return res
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
  listarMiembros() {
    return api('/negocio/miembros')
  },
  actualizarMiembro(id, data) {
    return api(`/negocio/miembros/${id}`, { method: 'PATCH', body: data })
  },
  removerMiembro(id) {
    return api(`/negocio/miembros/${id}`, { method: 'DELETE' })
  },
  listarInvitaciones() {
    return api('/negocio/invitaciones')
  },
  crearInvitacion(data) {
    return api('/negocio/invitaciones', { method: 'POST', body: data })
  },
  revocarInvitacion(id) {
    return api(`/negocio/invitaciones/${id}`, { method: 'DELETE' })
  },
}

export const invitacionesApi = {
  obtenerInfo(codigo) {
    return api(`/invitaciones/info/${encodeURIComponent(codigo)}`, {
      auth: false,
    })
  },
  async aceptar(codigo) {
    const res = await api('/invitaciones/aceptar', {
      method: 'POST',
      body: { codigo },
    })
    if (res?.session?.negocio?.id) {
      setActiveNegocioId(res.session.negocio.id)
    }
    return res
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
  itemsFrecuentes() {
    return api('/cotizaciones/items-frecuentes')
  },
  listar(filtro = 'todos', q = '', creadoPor = '') {
    const params = new URLSearchParams()
    if (filtro && filtro !== 'todos') params.set('filtro', filtro)
    if (q?.trim()) params.set('q', q.trim())
    if (creadoPor) params.set('creadoPor', String(creadoPor))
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

export const inventarioApi = {
  listarCatalogo(tipo = '', q = '') {
    const params = new URLSearchParams()
    if (tipo) params.set('tipo', tipo)
    if (q?.trim()) params.set('q', q.trim())
    const suffix = params.toString() ? `?${params.toString()}` : ''
    return api(`/inventario/catalogo${suffix}`)
  },
  obtenerCatalogoItem(id) {
    return api(`/inventario/catalogo/${id}`)
  },
  crearCatalogoItem(data) {
    return api('/inventario/catalogo', { method: 'POST', body: data })
  },
  actualizarCatalogoItem(id, data) {
    return api(`/inventario/catalogo/${id}`, { method: 'PATCH', body: data })
  },
  registrarMovimiento(id, data) {
    return api(`/inventario/catalogo/${id}/movimientos`, {
      method: 'POST',
      body: data,
    })
  },
  eliminarCatalogoItem(id) {
    return api(`/inventario/catalogo/${id}`, { method: 'DELETE' })
  },
  listarEquipos(estado = '', q = '') {
    const params = new URLSearchParams()
    if (estado && estado !== 'TODOS') params.set('estado', estado)
    if (q?.trim()) params.set('q', q.trim())
    const suffix = params.toString() ? `?${params.toString()}` : ''
    return api(`/inventario/equipos${suffix}`)
  },
  obtenerEquipo(id) {
    return api(`/inventario/equipos/${id}`)
  },
  crearEquipo(data) {
    return api('/inventario/equipos', { method: 'POST', body: data })
  },
  actualizarEquipo(id, data) {
    return api(`/inventario/equipos/${id}`, { method: 'PATCH', body: data })
  },
  registrarEventoEquipo(id, data) {
    return api(`/inventario/equipos/${id}/historial`, {
      method: 'POST',
      body: data,
    })
  },
  actualizarEventoEquipo(id, eventoId, data) {
    return api(`/inventario/equipos/${id}/historial/${eventoId}`, {
      method: 'PATCH',
      body: data,
    })
  },
  eliminarEventoEquipo(id, eventoId) {
    return api(`/inventario/equipos/${id}/historial/${eventoId}`, {
      method: 'DELETE',
    })
  },
  eliminarEquipo(id) {
    return api(`/inventario/equipos/${id}`, { method: 'DELETE' })
  },
  obtenerFichaPublicaQr(token) {
    return api(`/public/equipos/${encodeURIComponent(token)}`, {
      auth: false,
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
