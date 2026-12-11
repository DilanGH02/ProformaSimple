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
    <div className="mx-auto max-w-xl space-y-3.5 md:space-y-5">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="flex items-center gap-3">
        <Crown aria-hidden="true" className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 text-[#65218d]" />
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#131025]">Suscripción</h1>
      </div>

      <div className="space-y-3 md:space-y-4">
        <div className="profab-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Uso del mes actual
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 ${
                esPro ? 'bg-violet-900 text-amber-300' : 'bg-violet-100 text-violet-900'
              }`}
            >
              {esPro && <Crown className="w-3.5 h-3.5" />}
              Plan {esPro ? 'Pro' : 'Gratis'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-2xl font-extrabold font-mono-num text-slate-900">
                {esPro ? `${usados} documentos` : `${usados} de ${limite} documentos`}
              </span>
              {!esPro && <span className="text-xs font-bold text-violet-700">{pctUso}%</span>}
            </div>
            {!esPro && (
              <div className="h-2.5 bg-violet-100 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    usados >= limite
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-violet-600 to-purple-500'
                  }`}
                  style={{ width: `${pctUso}%` }}
                />
              </div>
            )}
            <p className="text-sm text-slate-500 mt-2">
              {esPro
                ? 'Tienes generación ilimitada durante todo el mes.'
                : 'El contador se reinicia automáticamente el día 1 de cada mes.'}
            </p>
          </div>
        </div>

        <div className="profab-pro-card bg-gradient-to-br from-[#240B4C] via-[#3B1278] to-[#5B21B6] text-white p-6 space-y-4 shadow-md">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" /> Salcot Pro
            </div>
            <div className="text-right">
              <span className="text-xl font-extrabold font-mono-num">$8 USD</span>
              <span className="text-xs text-violet-200"> / mes</span>
            </div>
          </div>

          <p className="text-sm text-violet-100/90 leading-relaxed">
            Ideal para talleres y técnicos activos que cotizan todos los días (₡4,500 CRC/mes).
          </p>

          <ul className="space-y-2 text-sm text-violet-100">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Proformas, estados de cuenta y recibos ilimitados
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              PDFs 100% limpios sin marca de agua de Salcot
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Respaldo histórico ilimitado de clientes y abonos
            </li>
          </ul>

          {esPro ? (
            <button
              type="button"
              disabled={changingPlan}
              onClick={() => handleTogglePlan('GRATIS')}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold cursor-pointer transition disabled:opacity-60"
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
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-white hover:bg-violet-50 text-violet-950 text-sm font-extrabold cursor-pointer transition disabled:opacity-60"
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
