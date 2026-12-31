import { useState } from 'react'
import { Building2, Check, Crown, Sparkles, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'

const PLANS = [
  {
    id: 'GRATIS',
    name: 'Gratis',
    icon: User,
    monthlyPrice: '$0',
    monthlySub: 'Para siempre',
    annualPrice: '$0',
    annualSub: 'Para siempre',
    audience: 'Emprendedor que trabaja solo y está empezando.',
    highlights: [
      'Hasta 40 cotizaciones al mes',
      'Clientes y datos de contacto',
      'Saldos, abonos y seguimiento de pagos',
      'Configuración esencial del negocio',
      'Selección de plantillas PDF gratuitas',
      'Exportar y compartir PDF con identidad Salcot',
      'Anuncios pocos y discretos',
    ],
  },
  {
    id: 'PRO',
    name: 'Pro',
    icon: Crown,
    featured: true,
    badge: 'Más popular',
    monthlyPrice: '$4.99',
    monthlySub: '/ mes',
    annualPrice: '$49.99',
    annualSub: '/ año',
    audience: 'Negocio que cotiza seguido o necesita inventario.',
    highlights: [
      'Cotizaciones ilimitadas',
      'Todas las plantillas y configuraciones del negocio',
      'PDFs 100% limpios sin marca de Salcot',
      'Sin anuncios dentro de la app',
      'Catálogo de productos y servicios',
      'Control de inventario y movimientos',
      'Equipos con QR (administración individual)',
    ],
  },
  {
    id: 'EMPRESA',
    name: 'Empresa',
    icon: Building2,
    monthlyPrice: '$9.99',
    monthlySub: '/ mes',
    annualPrice: '$99.99',
    annualSub: '/ año',
    audience: 'Negocio que trabaja con equipo o administra equipos QR.',
    highlights: [
      'Todo lo incluido en Pro, compartido con tu equipo',
      'Clientes, catálogo e inventario compartidos',
      'Equipos QR con seguimiento y acceso por miembros',
      'Miembros y roles por negocio (solo paga el dueño)',
      'Tus invitados se unen con una cuenta gratuita',
      'Permisos e historial de actividad del equipo',
    ],
  },
]

export default function SuscripcionPage() {
  const { suscripcion } = useAuth()
  const [billing, setBilling] = useState('MENSUAL')

  const esPro = suscripcion?.plan === 'PRO' || suscripcion?.plan === 'EMPRESA'
  const usados = Number(suscripcion?.documentosUsadosMes ?? 0)
  const limite = suscripcion?.limiteDocumentosMes ?? 40
  const pctUso = esPro ? 100 : Math.min(100, Math.round((usados / Math.max(1, limite)) * 100))

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-[var(--salcot-text)]">
            Planes y suscripción
          </h1>
          <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] mt-0.5">
            Elige el plan que mejor se adapta al tamaño de tu negocio
          </p>
        </div>

        <div
          role="group"
          aria-label="Ciclo de facturación"
          className="inline-flex rounded-xl border border-[var(--salcot-border)] bg-[var(--salcot-surface)] p-1 self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setBilling('MENSUAL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              billing === 'MENSUAL'
                ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)]'
                : 'text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)]'
            }`}
          >
            Mensual
          </button>
          <button
            type="button"
            onClick={() => setBilling('ANUAL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              billing === 'ANUAL'
                ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)]'
                : 'text-[var(--salcot-text-muted)] hover:text-[var(--salcot-text)]'
            }`}
          >
            Anual · -17%
          </button>
        </div>
      </div>

      {/* Uso actual + aviso de lanzamiento */}
      <div className="profab-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
              Uso del mes actual
            </span>
            <span className="text-lg sm:text-xl font-extrabold font-mono-num text-[var(--salcot-text)]">
              {esPro ? `${usados} documentos` : `${usados} / ${limite}`}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--salcot-accent-soft)] border border-[var(--salcot-accent)]/30 text-[var(--salcot-accent-text)] text-[11px] font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            Acceso Beta de lanzamiento activo
          </span>
        </div>

        {!esPro && (
          <div className="w-full h-1.5 rounded-full bg-[var(--salcot-surface-2)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                usados >= limite ? 'bg-rose-500' : 'bg-[var(--salcot-accent)]'
              }`}
              style={{ width: `${pctUso}%` }}
            />
          </div>
        )}

        <p className="text-xs text-[var(--salcot-text-muted)]">
          Durante el lanzamiento tienes todas las funciones de <strong>Pro</strong> y{' '}
          <strong>Empresa</strong> desbloqueadas sin costo para que pruebes Salcot al máximo.
        </p>
      </div>

      {/* Tarjetas de los 3 planes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {PLANS.map((plan) => {
          const Icon = plan.icon
          const price = billing === 'ANUAL' ? plan.annualPrice : plan.monthlyPrice
          const sub = billing === 'ANUAL' ? plan.annualSub : plan.monthlySub
          const isCurrentBeta = plan.id === 'EMPRESA'

          return (
            <div
              key={plan.id}
              className={`profab-card p-5 flex flex-col justify-between gap-4 ${
                plan.featured
                  ? 'border-[var(--salcot-accent)]/50 ring-1 ring-[var(--salcot-accent)]/20'
                  : ''
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        plan.featured
                          ? 'bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)]'
                          : 'bg-[var(--salcot-surface-2)] text-[var(--salcot-text-2)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h2 className="text-base font-extrabold text-[var(--salcot-text)]">
                      {plan.name}
                    </h2>
                  </div>

                  {plan.badge && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--salcot-accent)] text-white text-[10px] font-extrabold">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl sm:text-3xl font-extrabold font-mono-num text-[var(--salcot-text)]">
                      {price}
                    </span>
                    <span className="text-xs font-semibold text-[var(--salcot-text-muted)]">
                      {price === '$0' ? '' : `USD ${sub}`}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--salcot-text-muted)] mt-1 leading-snug">
                    {plan.audience}
                  </p>
                </div>

                <ul className="space-y-2 pt-2.5 border-t border-[var(--salcot-border)] text-xs text-[var(--salcot-text-2)]">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[var(--salcot-accent-text)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2">
                <span
                  className={`block w-full text-center py-2 px-3 rounded-xl text-xs font-extrabold border ${
                    isCurrentBeta
                      ? 'bg-[var(--salcot-accent-soft)] border-[var(--salcot-accent)]/30 text-[var(--salcot-accent-text)]'
                      : 'bg-[var(--salcot-surface-2)] border-[var(--salcot-border)] text-[var(--salcot-text-muted)]'
                  }`}
                >
                  {plan.id === 'GRATIS'
                    ? 'Plan inicial gratuito'
                    : isCurrentBeta
                      ? 'Desbloqueado en Beta'
                      : 'Incluido en tu Beta'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
