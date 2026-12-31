export const ROLES_META = {
  DUENO: {
    id: 'DUENO',
    label: 'Dueño',
    shortLabel: 'Dueño',
    desc: 'Control total del negocio, facturación, equipo y configuración.',
    badgeClass:
      'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
  },
  ADMIN: {
    id: 'ADMIN',
    label: 'Administrador',
    shortLabel: 'Admin',
    desc: 'Ve todas las cotizaciones y saldos, administra catálogo, equipos e invitaciones.',
    badgeClass:
      'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  },
  TECNICO: {
    id: 'TECNICO',
    label: 'Técnico / Vendedor',
    shortLabel: 'Técnico',
    desc: 'Emite sus propias cotizaciones, registra abonos y actualiza bitácoras QR y stock.',
    badgeClass:
      'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
  },
  LECTURA: {
    id: 'LECTURA',
    label: 'Solo lectura',
    shortLabel: 'Lectura',
    desc: 'Consulta historial, saldos, catálogo y fichas QR sin realizar cambios.',
    badgeClass:
      'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-muted)] border-[var(--salcot-border-strong)]',
  },
}

export const INVITABLE_ROLES = [
  ROLES_META.TECNICO,
  ROLES_META.ADMIN,
  ROLES_META.LECTURA,
]

export function getRolMeta(rol) {
  return ROLES_META[rol] || ROLES_META.LECTURA
}

export function buildInviteUrl(tokenOrCode) {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://salcot.pages.dev'
  return `${origin}/invitacion/${encodeURIComponent(tokenOrCode)}`
}

export function buildWhatsAppInviteHref({ negocioNombre, rol, codigo, token }) {
  const rolMeta = getRolMeta(rol)
  const link = buildInviteUrl(token || codigo)
  const text = [
    `Hola, te invito a unirte al equipo de *${negocioNombre || 'nuestro negocio'}* en *Salcot* con el rol de *${rolMeta.label}*.`,
    '',
    `Entra directo desde este enlace:`,
    link,
    '',
    `O ingresa este código en la app: *${codigo}*`,
  ].join('\n')

  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
