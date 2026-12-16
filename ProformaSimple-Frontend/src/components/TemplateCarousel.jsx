import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Crown, Eye, Lock, Sparkles } from 'lucide-react'
import { PDF_TEMPLATES } from '../services/pdf/templateMeta.js'
import { plantillasApi } from '../services/profabApi.js'

function TemplateMiniPreview({ templateId, negocio, colorOverride, compact = false }) {
  const accent = colorOverride || negocio?.colorPrimario || '#1f2937'
  const nombre = negocio?.nombre || 'Mi Negocio'
  const razon = negocio?.razonSocial || 'MI EMPRESA S.R.L.'
  const cedula = negocio?.cedulaJuridica || '3-101-000000'
  const vendedor = negocio?.vendedorDefecto || 'VENTAS'
  const logoUrl = negocio?.logoUrl || ''
  const previewAspect = compact ? 'aspect-[210/228]' : 'aspect-[210/250]'

  if (templateId === 'clasica_corporativa') {
    return (
      <div className={`w-full ${previewAspect} bg-white border border-slate-200 p-2 text-[6px] leading-tight text-slate-800 flex flex-col justify-between select-none overflow-hidden shadow-inner`}>
        <div className="space-y-1.5">
          {/* Encabezado 3 columnas */}
          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-3 flex items-center justify-center h-8 bg-slate-50 border border-slate-200 overflow-hidden p-0.5">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="font-bold text-[7px]" style={{ color: accent }}>
                  LOGO
                </span>
              )}
            </div>
            <div className="col-span-5 text-center space-y-0.5">
              <p className="font-bold text-[6.5px] truncate">{razon}</p>
              <p className="text-[5.5px] text-slate-600 truncate">{cedula}</p>
              <p className="font-bold text-[6px] truncate">{nombre}</p>
            </div>
            <div className="col-span-4 text-right space-y-0.5">
              <p className="font-extrabold text-[8.5px] tracking-wide text-slate-300">COTIZACIÓN</p>
              <div className="flex justify-end gap-1 text-[5px]">
                <span className="font-bold">FECHA</span>
                <span className="font-bold text-emerald-700">20/11/2026</span>
              </div>
              <div className="flex justify-end gap-1 text-[5px]">
                <span>Preparado:</span>
                <span className="bg-slate-200 px-1 font-bold truncate max-w-[34px]">{vendedor}</span>
              </div>
            </div>
          </div>

          {/* Cotizar para */}
          <div className="space-y-0.5 pt-0.5">
            <p className="font-bold italic text-[5.5px]">Cotizar para</p>
            <div className="grid grid-cols-12 gap-1 items-center">
              <span className="col-span-3 text-slate-500 italic">Nombre:</span>
              <span className="col-span-9 bg-slate-200/80 px-1 py-0.5 font-bold truncate">
                COMERCIAL EJEMPLO S.A.
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 items-center">
              <span className="col-span-3 text-slate-500 italic">Dirección:</span>
              <span className="col-span-9 bg-slate-200/80 px-1 py-0.5 truncate">
                Avenida Central, San José
              </span>
            </div>
          </div>

          {/* Franja 4 columnas */}
          <div className="border border-slate-500">
            <div
              className="grid grid-cols-4 text-[4.5px] font-bold text-center border-b border-slate-500"
              style={{ backgroundColor: `${accent}18` }}
            >
              <span className="py-0.5 border-r border-slate-400">VENDEDOR</span>
              <span className="py-0.5 border-r border-slate-400">ORDEN COMPRA</span>
              <span className="py-0.5 border-r border-slate-400">ENVÍO</span>
              <span className="py-0.5">TÉRMINOS</span>
            </div>
            <div className="grid grid-cols-4 text-[5px] text-center py-0.5">
              <span className="border-r border-slate-300 truncate px-0.5">{vendedor}</span>
              <span className="border-r border-slate-300">No hay</span>
              <span className="border-r border-slate-300">Directo</span>
              <span>Contado</span>
            </div>
          </div>

          {/* Tabla */}
          <div className="border border-slate-600">
            <div
              className="grid grid-cols-12 text-[4.8px] font-bold border-b border-slate-600"
              style={{ backgroundColor: `${accent}18` }}
            >
              <span className="col-span-2 text-center py-0.5 border-r border-slate-400">CANT.</span>
              <span className="col-span-5 text-center py-0.5 border-r border-slate-400">DESCRIPCIÓN</span>
              <span className="col-span-2 text-center py-0.5 border-r border-slate-400">P. UNIT</span>
              <span className="col-span-3 text-center py-0.5">PRECIO</span>
            </div>
            <div className="divide-y divide-slate-200 min-h-[42px]">
              <div className="grid grid-cols-12 py-0.5 px-0.5">
                <span className="col-span-2 text-center">1</span>
                <span className="col-span-5 truncate">MANTENIMIENTO GENERAL</span>
                <span className="col-span-2 text-right">45,000</span>
                <span className="col-span-3 text-right font-semibold">₡45,000</span>
              </div>
              <div className="grid grid-cols-12 py-0.5 px-0.5">
                <span className="col-span-2 text-center">1</span>
                <span className="col-span-5 truncate">INSTALACIÓN EQUIPO</span>
                <span className="col-span-2 text-right">75,000</span>
                <span className="col-span-3 text-right font-semibold">₡75,000</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pie + nota roja */}
        <div className="space-y-1 pt-1">
          <div className="grid grid-cols-12 gap-1.5 items-end">
            <div className="col-span-6 border border-slate-500 p-1 text-center text-[4.8px] text-slate-700">
              Favor emitir pago a nombre de: {razon}
            </div>
            <div className="col-span-6 space-y-0.5 text-[5px]">
              <div className="flex justify-between">
                <span>SUB TOTAL</span>
                <span className="border border-slate-400 px-1">₡120,000</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>TOTAL</span>
                <span
                  className="border border-slate-600 px-1"
                  style={{ backgroundColor: `${accent}18` }}
                >
                  ₡120,000
                </span>
              </div>
            </div>
          </div>
          <p className="text-[4.6px] font-bold text-red-700 leading-snug">
            NOTA: Cotización válida por los días indicados. Sujeta a disponibilidad.
          </p>
        </div>
      </div>
    )
  }

  if (templateId === 'proforma_comercial') {
    return (
      <div className={`w-full ${previewAspect} bg-white border border-slate-200 p-2 text-[6px] leading-tight text-slate-800 flex flex-col justify-between select-none overflow-hidden shadow-inner`}>
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-1">
            <div className="w-10 h-7 bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-0.5">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="font-bold text-[6.5px]" style={{ color: accent }}>
                  LOGO
                </span>
              )}
            </div>
            <div className="text-right">
              <p className="font-extrabold text-[8px] text-slate-900">FACTURA PROFORMA</p>
              <p className="text-[5px] text-slate-500 truncate max-w-[80px]">{nombre}</p>
              <p className="text-[4.8px] text-slate-500">Céd. {cedula}</p>
            </div>
          </div>

          <div className="border border-slate-500 divide-y divide-slate-300 text-[5px]">
            <div className="grid grid-cols-12">
              <span className="col-span-8 px-1 py-0.5 font-bold truncate border-r border-slate-400">
                CLIENTE: COMERCIAL EJEMPLO
              </span>
              <span className="col-span-4 px-1 py-0.5 font-bold">Fecha: 20 nov</span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-8 px-1 py-0.5 border-r border-slate-400">
                CONDICIONES: A CONVENIR
              </span>
              <span className="col-span-4 px-1 py-0.5">#0001</span>
            </div>
          </div>

          <div className="border border-slate-500">
            <div
              className="grid grid-cols-12 text-[5px] font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              <span className="col-span-2 text-center py-0.5">CANT.</span>
              <span className="col-span-6 text-center py-0.5">DESCRIPCIÓN</span>
              <span className="col-span-4 text-center py-0.5">TOTAL</span>
            </div>
            <div className="divide-y divide-slate-200 min-h-[48px]">
              <div className="grid grid-cols-12 py-0.5 px-1">
                <span className="col-span-2 text-center">1</span>
                <span className="col-span-6 truncate">MANTENIMIENTO PREVENTIVO</span>
                <span className="col-span-4 text-right">₡45,000</span>
              </div>
              <div className="grid grid-cols-12 py-0.5 px-1">
                <span className="col-span-2 text-center">1</span>
                <span className="col-span-6 truncate">INSTALACIÓN DE EQUIPO</span>
                <span className="col-span-4 text-right">₡75,000</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border border-slate-500 grid grid-cols-12 text-[4.8px]">
          <div className="col-span-3 border-r border-slate-400">
            <div className="text-white font-bold text-center py-0.5" style={{ backgroundColor: accent }}>
              RESPONSABLE
            </div>
            <p className="p-1 text-center font-bold truncate">{vendedor}</p>
          </div>
          <div className="col-span-5 border-r border-slate-400">
            <div className="text-white font-bold text-center py-0.5" style={{ backgroundColor: accent }}>
              Entrega / Lugar
            </div>
            <p className="p-1 text-center text-slate-600">15 días · Donde indique cliente</p>
          </div>
          <div className="col-span-4 divide-y divide-slate-300">
            <div className="flex justify-between px-1 py-0.5">
              <span>SUB-TOTAL</span>
              <span>₡131,000</span>
            </div>
            <div className="flex justify-between px-1 py-0.5 font-bold bg-slate-100">
              <span>TOTAL</span>
              <span>₡131,000</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Default: moderna_profab
  return (
    <div className={`w-full ${previewAspect} bg-white border border-slate-200 p-2 text-[6px] leading-tight text-slate-800 flex flex-col justify-between select-none overflow-hidden shadow-inner`}>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 pb-1 border-b-2" style={{ borderColor: accent }}>
          <div className="w-10 h-7 bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-0.5 shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="font-bold text-[6.5px]" style={{ color: accent }}>
                LOGO
              </span>
            )}
          </div>
          <div className="min-w-0 border-l pl-1.5 border-slate-300">
            <p className="font-bold text-[7px] truncate">{nombre}</p>
            <p className="text-[4.8px] text-slate-500 truncate">+506 8888-7777</p>
            <p className="text-[4.8px] text-slate-500 truncate">San José, Costa Rica</p>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-1.5 items-center">
          <div className="col-span-7 text-center">
            <p className="font-extrabold text-[8px]" style={{ color: accent }}>
              PROFORMA
            </p>
          </div>
          <div className="col-span-5 border border-slate-400 text-[4.8px]">
            <div className="text-white font-bold text-center py-0.5" style={{ backgroundColor: accent }}>
              N.º 00001
            </div>
            <div className="px-1 py-0.5 flex justify-between">
              <span>Fecha</span>
              <span>20 nov</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 text-[4.8px]">
          <div className="border border-slate-300">
            <div className="bg-slate-200 px-1 py-0.5 font-bold">Datos del cliente</div>
            <p className="px-1 py-0.5 truncate">Nombre: Cliente Demo</p>
          </div>
          <div className="border border-slate-300">
            <div className="bg-slate-200 px-1 py-0.5 font-bold">Detalles</div>
            <p className="px-1 py-0.5 truncate">Servicio técnico general</p>
          </div>
        </div>

        <div className="border border-slate-400">
          <div
            className="grid grid-cols-12 text-[4.8px] font-bold text-white"
            style={{ backgroundColor: accent }}
          >
            <span className="col-span-1 text-center py-0.5">#</span>
            <span className="col-span-6 px-1 py-0.5">Descripción</span>
            <span className="col-span-2 text-center py-0.5">Cant</span>
            <span className="col-span-3 text-right px-1 py-0.5">Total</span>
          </div>
          <div className="divide-y divide-slate-200 min-h-[38px]">
            <div className="grid grid-cols-12 py-0.5 px-1">
              <span className="col-span-1 text-center">1</span>
              <span className="col-span-6 truncate">Mantenimiento equipo</span>
              <span className="col-span-2 text-center">1</span>
              <span className="col-span-3 text-right">₡45,000</span>
            </div>
            <div className="grid grid-cols-12 py-0.5 px-1">
              <span className="col-span-1 text-center">2</span>
              <span className="col-span-6 truncate">Repuesto original</span>
              <span className="col-span-2 text-center">1</span>
              <span className="col-span-3 text-right">₡25,000</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-end">
          <div className="w-1/2 border border-slate-400 text-[5px]">
            <div className="flex justify-between px-1 py-0.5">
              <span>Subtotal</span>
              <span>₡70,000</span>
            </div>
            <div
              className="flex justify-between px-1 py-0.5 font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              <span>Total</span>
              <span>₡70,000</span>
            </div>
          </div>
        </div>
        <div className="border border-slate-300 rounded px-1.5 py-0.5 text-[4.8px] text-slate-600 flex justify-between">
          <span className="font-bold">Formas de pago:</span>
          <span>SINPE · IBAN</span>
        </div>
      </div>
    </div>
  )
}

export default function TemplateCarousel({
  value,
  onChange,
  negocio,
  colorOverride,
  onPreviewPdf,
  compact = false,
}) {
  const trackRef = useRef(null)
  const [templates, setTemplates] = useState(() =>
    PDF_TEMPLATES.map((t) => ({
      id: t.id,
      codigo: t.id,
      nombre: t.nombre,
      subtitulo: t.subtitulo,
      descripcion: t.descripcion,
      tier: t.tier === 'PRO' ? 'PRO' : 'GRATIS',
      etiquetas: t.tags || [],
      esPrivada: false,
      disponible: true,
    })),
  )

  useEffect(() => {
    let active = true
    plantillasApi
      .listar()
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return
        setTemplates(
          rows.map((row) => ({
            id: row.id,
            codigo: row.codigo,
            nombre: row.nombre,
            subtitulo: row.subtitulo || '',
            descripcion: row.descripcion || '',
            tier: row.tier === 'PRO' ? 'PRO' : 'GRATIS',
            etiquetas: Array.isArray(row.etiquetas) ? row.etiquetas : [],
            esPrivada: Boolean(row.esPrivada),
            disponible: row.disponible !== false,
          })),
        )
      })
      .catch(() => {
        // Mantiene el catálogo local de respaldo si aún no responde la API
      })
    return () => {
      active = false
    }
  }, [])

  const scrollTrack = (direction) => {
    const el = trackRef.current
    if (!el) return
    const delta = Math.max(240, el.clientWidth * 0.78) * direction
    el.scrollBy({ left: delta, behavior: 'smooth' })
  }

  const scrollToIndex = (index) => {
    const el = trackRef.current
    if (!el) return
    const card = el.children[index]
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            Desliza para comparar estilos. Toca una tarjeta para dejarla como tu plantilla fija.
          </p>
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label="Plantilla anterior"
              className="w-8 h-8 rounded-full flex items-center justify-center salcot-btn-secondary cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              aria-label="Siguiente plantilla"
              className="w-8 h-8 rounded-full flex items-center justify-center salcot-btn-secondary cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div
        ref={trackRef}
        className={`flex ${compact ? 'gap-2.5 pb-1' : 'gap-3.5 pb-2'} overflow-x-auto -mx-1 px-1 snap-x snap-mandatory scroll-smooth no-scrollbar`}
      >
        {templates.map((tpl, idx) => {
          const selected = value === tpl.codigo
          const locked = !tpl.disponible
          return (
            <div
              key={`${tpl.id}-${tpl.codigo}`}
              role="radio"
              aria-checked={selected}
              aria-disabled={locked}
              tabIndex={0}
              onClick={() => {
                if (locked) return
                onChange(tpl.codigo, tpl)
                scrollToIndex(idx)
              }}
              onKeyDown={(e) => {
                if (!locked && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  onChange(tpl.codigo, tpl)
                }
              }}
              className={`snap-center shrink-0 rounded-2xl ${
                compact
                  ? 'w-[66vw] max-w-[228px] sm:w-[240px] p-2.5'
                  : 'w-[76vw] max-w-[265px] sm:w-[270px] p-3.5'
              } flex flex-col justify-between border-2 text-left transition ${
                locked
                  ? 'border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] opacity-80 cursor-not-allowed'
                  : selected
                    ? 'border-[var(--salcot-accent)] bg-[var(--salcot-surface-2)] shadow-md ring-2 ring-[var(--salcot-accent-soft)] cursor-pointer'
                    : 'border-[var(--salcot-border)] bg-[var(--salcot-surface)] hover:border-[var(--salcot-border-strong)] cursor-pointer'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-extrabold text-[var(--salcot-text)] truncate">{tpl.nombre}</p>
                      {tpl.esPrivada && (
                        <span className="inline-flex items-center gap-0.5 rounded-full text-[10px] font-bold bg-[var(--salcot-accent-soft)] text-[var(--salcot-accent-text)] px-2 py-0.5">
                          <Sparkles className="w-2.5 h-2.5" /> A medida
                        </span>
                      )}
                      {tpl.tier === 'PRO' && (
                        <span className="inline-flex items-center gap-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 px-2 py-0.5">
                          <Crown className="w-2.5 h-2.5" /> PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--salcot-text-muted)] truncate">{tpl.subtitulo}</p>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center border transition ${
                      locked
                        ? 'bg-[var(--salcot-surface-2)] border-[var(--salcot-border-strong)] text-[var(--salcot-text-muted)]'
                        : selected
                          ? 'bg-[var(--salcot-accent)] border-transparent text-white'
                          : 'border-[var(--salcot-border-strong)] bg-[var(--salcot-surface)] text-transparent'
                    }`}
                  >
                    {locked ? <Lock className="w-3 h-3" /> : <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>

                <div className="pdf-paper-preview rounded-xl overflow-hidden border border-[var(--salcot-border)]">
                  <TemplateMiniPreview
                    templateId={tpl.codigo}
                    negocio={negocio}
                    colorOverride={colorOverride}
                    compact={compact}
                  />
                </div>

                {!compact && (
                  <p className="text-[11px] text-[var(--salcot-text-2)] leading-snug">{tpl.descripcion}</p>
                )}
              </div>

              <div className={`${compact ? 'pt-2 mt-2' : 'pt-2.5 mt-2.5'} border-t border-[var(--salcot-border)] flex items-center justify-between gap-1.5`}>
                <div className="flex flex-wrap gap-1 min-w-0">
                  {tpl.etiquetas.slice(0, compact ? 1 : 2).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-bold rounded-full bg-[var(--salcot-surface-2)] border border-[var(--salcot-border)] text-[var(--salcot-text-2)] px-2 py-0.5 truncate"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {onPreviewPdf && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onPreviewPdf(tpl.codigo)
                    }}
                    className={`inline-flex items-center gap-1 rounded-full ${
                      compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
                    } profab-btn-primary font-bold text-white cursor-pointer shrink-0 transition`}
                  >
                    <Eye className="w-3 h-3" />
                    {compact ? 'Ver PDF' : 'Ver PDF real'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Indicadores de posición táctiles */}
      <div className="flex items-center justify-center gap-2 pt-0.5">
        {templates.map((tpl, idx) => {
          const active = value === tpl.codigo
          return (
            <button
              key={`dot-${tpl.id}-${tpl.codigo}`}
              type="button"
              onClick={() => {
                if (tpl.disponible) onChange(tpl.codigo, tpl)
                scrollToIndex(idx)
              }}
              aria-label={`Seleccionar plantilla ${tpl.nombre}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                active
                  ? 'w-6 bg-[var(--salcot-accent)]'
                  : 'w-2 bg-[var(--salcot-border-strong)] hover:bg-[var(--salcot-text-muted)]'
              }`}
            />
          )
        })}
      </div>
    </div>
  )
}
