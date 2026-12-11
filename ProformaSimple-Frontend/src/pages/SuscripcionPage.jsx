import { useState } from 'react'
import { CheckCircle2, Crown, Loader2, Sparkles } from 'lucide-react'
import Toast from '../components/Toast.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { suscripcionApi } from '../services/profabApi.js'

export default function SuscripcionPage() {
  const { suscripcion, updateSuscripcionState } = useAuth()
  const [changingPlan, setChangingPlan] = useState(false)
  const [toast, setToast] = useState(null)

  const handleTogglePlan = async (targetPlan) => {
    setChangingPlan(true)
    try {
      const updated = await suscripcionApi.cambiarPlan(targetPlan)
      updateSuscripcionState(updated)
      setToast({
        type: 'success',
        message:
          targetPlan === 'PRO'
            ? '¡Plan Pro activado! Documentos ilimitados y PDFs sin marca de agua.'
            : 'Plan cambiado a Gratis (5 documentos/mes).',
      })
    } catch (err) {
      setToast({ type: 'error', message: err.message })
    } finally {
      setChangingPlan(false)
    }
  }

  const esPro = suscripcion?.plan === 'PRO'
  const usados = Number(suscripcion?.documentosUsadosMes ?? 0)
  const limite = suscripcion?.limiteDocumentosMes ?? 5
  const pctUso = esPro ? 100 : Math.min(100, Math.round((usados / limite) * 100))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--salcot-text)]">
          Suscripción
        </h1>
        <p className="text-xs text-[var(--salcot-text-muted)] mt-0.5">
          Administra tu plan y consumo mensual de documentos
        </p>
      </div>

      <div className="space-y-4">
        <div className="profab-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)]">
              Uso del mes actual
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] text-[var(--salcot-text)] text-xs font-bold px-2.5 py-1">
              {esPro && <Crown className="w-3.5 h-3.5 text-[var(--salcot-accent-text)]" />}
              Plan {esPro ? 'Pro' : 'Gratis'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-2xl font-extrabold font-mono-num text-[var(--salcot-text)]">
                {esPro ? `${usados} documentos` : `${usados} de ${limite} documentos`}
              </span>
              {!esPro && (
                <span className="text-xs font-extrabold text-[var(--salcot-accent-text)]">
                  {pctUso}%
                </span>
              )}
            </div>
            {!esPro && (
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${Math.min(10, Math.max(1, limite))}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: Math.min(10, Math.max(1, limite)) }).map((_, i) => {
                  const filled =
                    limite <= 10 ? i < usados : i < Math.round((pctUso / 100) * 10)
                  return (
                    <span
                      key={i}
                      className={`h-1.5 rounded-xs transition-colors ${
                        filled
                          ? usados >= limite
                            ? 'bg-rose-500'
                            : 'bg-[var(--salcot-text)]'
                          : 'bg-[var(--salcot-border-strong)]/60'
                      }`}
                    />
                  )
                })}
              </div>
            )}
            <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)] mt-2.5">
              {esPro
                ? 'Tienes generación ilimitada durante todo el mes.'
                : 'El contador se reinicia automáticamente el día 1 de cada mes.'}
            </p>
          </div>
        </div>

        {/* Tarjeta Pro sobria de alto contraste */}
        <div className="rounded-2xl bg-[#14141b] border border-white/12 text-white p-6 space-y-5 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Salcot Pro
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold font-mono-num">$8 USD</span>
              <span className="text-xs text-white/70"> / mes</span>
            </div>
          </div>

          <p className="text-sm text-white/85 leading-relaxed">
            Ideal para talleres y técnicos activos que cotizan todos los días (₡4,500 CRC/mes).
          </p>

          <ul className="space-y-2.5 text-sm text-white/95">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Proformas, estados de cuenta y recibos ilimitados
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              PDFs 100% limpios sin marca de agua de Salcot
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Respaldo histórico ilimitado de clientes y abonos
            </li>
          </ul>

          {esPro ? (
            <button
              type="button"
              disabled={changingPlan}
              onClick={() => handleTogglePlan('GRATIS')}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold cursor-pointer transition disabled:opacity-60"
            >
              {changingPlan ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Cambiar a Plan Gratis (pruebas)'
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={changingPlan}
              onClick={() => handleTogglePlan('PRO')}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-white hover:bg-white/90 text-[#09090d] text-sm font-extrabold cursor-pointer transition disabled:opacity-60"
            >
              {changingPlan ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Crown className="w-4 h-4 text-violet-700" />
                  Activar Plan Pro ahora
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
