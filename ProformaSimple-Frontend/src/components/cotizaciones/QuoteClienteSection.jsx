import {
  CalendarClock,
  ChevronDown,
  FileText,
  LayoutTemplate,
  Phone,
  User,
  UserCheck,
} from 'lucide-react'
import { TERMINOS_DOCUMENTO } from '../../utils/formatters.js'

const VALIDITY_PRESETS = [7, 15, 30]

export default function QuoteClienteSection({
  terminoDocumento,
  setTerminoDocumento,
  validezDias,
  setValidezDias,
  clienteId,
  setClienteId,
  clienteNombre,
  setClienteNombre,
  clienteTelefono,
  setClienteTelefono,
  clienteCodigo,
  setClienteCodigo,
  clienteCompania,
  setClienteCompania,
  clienteDireccion,
  setClienteDireccion,
  clienteCiudad,
  setClienteCiudad,
  clienteCorreo,
  setClienteCorreo,
  descripcionGeneral,
  setDescripcionGeneral,
  showSuggestions,
  setShowSuggestions,
  filteredClients,
  onSelectClient,
  showExtraDetails,
  setShowExtraDetails,
  activeTemplate,
  fieldOn,
  vendedor,
  setVendedor,
  ordenCompra,
  setOrdenCompra,
  medioEnvio,
  setMedioEnvio,
  terminos,
  setTerminos,
  tiempoEntrega,
  setTiempoEntrega,
  lugarEntrega,
  setLugarEntrega,
  otrosMonto,
  setOtrosMonto,
  notaLegal,
  setNotaLegal,
  simbolo,
}) {
  return (
    <section className="p-4 sm:p-5 space-y-3.5 sm:space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[var(--salcot-text)] truncate">
          <User className="w-4 h-4 text-[var(--salcot-text-muted)] shrink-0" />
          <span className="truncate">Cliente y documento</span>
        </h2>
        {clienteId && (
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] text-[11px] font-semibold text-[var(--salcot-text-2)] px-2 py-0.5 shrink-0">
            <UserCheck className="w-3 h-3 text-emerald-500" /> Guardado
          </span>
        )}
      </div>

      {/* Grupo 1: Documento + Validez con pills rápidos 7d · 15d · 30d */}
      <div className="salcot-group">
        <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)] salcot-group-row">
          <label className="salcot-cell" htmlFor="quote-doc-type">
            <span className="salcot-cell-label">
              <FileText className="w-3 h-3" /> Tipo de documento
            </span>
            <select
              id="quote-doc-type"
              value={terminoDocumento}
              onChange={(e) => setTerminoDocumento(e.target.value)}
              className="salcot-cell-input"
            >
              {TERMINOS_DOCUMENTO.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="salcot-cell" htmlFor="quote-validity">
            <span className="salcot-cell-label">
              <CalendarClock className="w-3 h-3" /> Validez (días)
            </span>
            <div className="flex items-center gap-1.5">
              <input
                id="quote-validity"
                type="number"
                min="1"
                max="365"
                value={validezDias}
                onChange={(e) => setValidezDias(e.target.value)}
                className="salcot-cell-input font-mono-num"
              />
              <span className="text-xs font-bold text-[var(--salcot-text-muted)] shrink-0">
                días
              </span>
            </div>
          </label>
        </div>

        {/* Pills rápidos de validez */}
        <div className="px-3.5 py-2 flex items-center justify-between gap-2 bg-[var(--salcot-surface)]/50">
          <span className="text-[11px] font-bold text-[var(--salcot-text-muted)]">
            Validez rápida
          </span>
          <div className="flex items-center gap-1.5">
            {VALIDITY_PRESETS.map((days) => {
              const active = Number(validezDias) === days
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => setValidezDias(String(days))}
                  aria-pressed={active}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--salcot-chip-active-bg)] text-[var(--salcot-chip-active-text)]'
                      : 'bg-[var(--salcot-surface)] border border-[var(--salcot-border)] text-[var(--salcot-text-2)] hover:text-[var(--salcot-text)]'
                  }`}
                >
                  {days}d
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Grupo 2: Cliente, WhatsApp y Descripción agrupados */}
      <div className="salcot-group salcot-group--visible">
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--salcot-border)] salcot-group-row">
          <div className="relative">
            <label className="salcot-cell rounded-t-[0.85rem] sm:rounded-tr-none">
              <span className="salcot-cell-label">
                <User className="w-3 h-3" /> Nombre del cliente *
              </span>
              <input
                type="text"
                value={clienteNombre}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
                onChange={(e) => {
                  setClienteNombre(e.target.value)
                  setClienteId(null)
                  setShowSuggestions(true)
                }}
                placeholder="Ej. Soda La Esquina"
                className="salcot-cell-input"
              />
            </label>

            {showSuggestions && filteredClients.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 rounded-2xl bg-[var(--salcot-surface)] border border-[var(--salcot-border-strong)] shadow-xl z-20 overflow-hidden">
                <p className="px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--salcot-text-muted)] bg-[var(--salcot-surface-2)] border-b border-[var(--salcot-border)]">
                  Clientes frecuentes
                </p>
                {filteredClients.map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    onMouseDown={() => onSelectClient(client)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[var(--salcot-surface-2)] flex items-center justify-between gap-2.5 transition cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[var(--salcot-text)] truncate">
                      {client.nombre}
                    </span>
                    {client.telefonoWhatsapp && (
                      <span className="text-xs font-mono-num text-[var(--salcot-text-muted)] shrink-0">
                        {client.telefonoWhatsapp}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="salcot-cell sm:rounded-tr-[0.85rem]">
            <span className="salcot-cell-label">
              <Phone className="w-3 h-3" /> WhatsApp (opcional)
            </span>
            <input
              type="tel"
              value={clienteTelefono}
              onChange={(e) => setClienteTelefono(e.target.value)}
              placeholder="+506 8888-7777"
              className="salcot-cell-input font-mono-num"
            />
          </label>
        </div>

        <label className="salcot-cell rounded-b-[0.85rem]">
          <span className="salcot-cell-label">Descripción general / Comentarios especiales</span>
          <textarea
            rows={2}
            maxLength={2000}
            value={descripcionGeneral}
            onChange={(e) => setDescripcionGeneral(e.target.value)}
            placeholder="Describe el trabajo, servicio o instrucciones especiales"
            className="salcot-cell-input resize-none"
          />
        </label>
      </div>

      {/* Acordeón de datos adicionales de plantilla */}
      <div className="rounded-2xl border border-[var(--salcot-border)] bg-[var(--salcot-surface-2)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExtraDetails((v) => !v)}
          aria-expanded={showExtraDetails}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-[var(--salcot-text)] hover:bg-[var(--salcot-surface-hover)] transition cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <LayoutTemplate className="w-4 h-4 shrink-0 text-[var(--salcot-accent-text)]" />
            <span className="truncate">Más datos de plantilla ({activeTemplate.nombre})</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-[var(--salcot-text-muted)] transition-transform ${
              showExtraDetails ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showExtraDetails && (
          <div className="p-3 sm:p-4 space-y-3 border-t border-[var(--salcot-border)] bg-[var(--salcot-surface)]">
            <p className="text-[11px] text-[var(--salcot-text-muted)]">
              Campos habilitados en Mi Negocio para{' '}
              <strong className="text-[var(--salcot-text)]">{activeTemplate.nombre}</strong>.
            </p>

            <div className="salcot-group">
              <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-[var(--salcot-border)] salcot-group-row">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Id. / Cédula</span>
                  <input
                    type="text"
                    maxLength={50}
                    placeholder="N/A"
                    value={clienteCodigo}
                    onChange={(e) => setClienteCodigo(e.target.value)}
                    className="salcot-cell-input font-mono-num"
                  />
                </label>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Compañía</span>
                  <input
                    type="text"
                    maxLength={150}
                    placeholder="Ej. Asociación..."
                    value={clienteCompania}
                    onChange={(e) => setClienteCompania(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
                <label className="salcot-cell col-span-2 sm:col-span-1 border-t sm:border-t-0 border-[var(--salcot-border)]">
                  <span className="salcot-cell-label">Correo del cliente</span>
                  <input
                    type="email"
                    maxLength={254}
                    placeholder="cliente@correo.com"
                    value={clienteCorreo}
                    onChange={(e) => setClienteCorreo(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[var(--salcot-border)]">
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Dirección</span>
                  <input
                    type="text"
                    maxLength={255}
                    placeholder="Dirección física"
                    value={clienteDireccion}
                    onChange={(e) => setClienteDireccion(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Ciudad / Cantón</span>
                  <input
                    type="text"
                    maxLength={100}
                    placeholder="Ej. Siquirres, Limón"
                    value={clienteCiudad}
                    onChange={(e) => setClienteCiudad(e.target.value)}
                    className="salcot-cell-input"
                  />
                </label>
              </div>
            </div>

            {(fieldOn('vendedor') ||
              fieldOn('ordenCompra') ||
              fieldOn('medioEnvio') ||
              fieldOn('terminos') ||
              fieldOn('tiempoEntrega') ||
              fieldOn('lugarEntrega')) && (
              <div className="salcot-group">
                <div className="grid grid-cols-2 divide-x divide-y divide-[var(--salcot-border)]">
                  {fieldOn('vendedor') && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Vendedor / Preparado</span>
                      <input
                        type="text"
                        maxLength={100}
                        placeholder="Ej. MALFARO"
                        value={vendedor}
                        onChange={(e) => setVendedor(e.target.value)}
                        className="salcot-cell-input"
                      />
                    </label>
                  )}
                  {fieldOn('ordenCompra') && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">N.º Orden compra</span>
                      <input
                        type="text"
                        maxLength={80}
                        placeholder="No hay"
                        value={ordenCompra}
                        onChange={(e) => setOrdenCompra(e.target.value)}
                        className="salcot-cell-input"
                      />
                    </label>
                  )}
                  {fieldOn('medioEnvio') && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Medio de envío</span>
                      <input
                        type="text"
                        maxLength={100}
                        placeholder="Entrega directa"
                        value={medioEnvio}
                        onChange={(e) => setMedioEnvio(e.target.value)}
                        className="salcot-cell-input"
                      />
                    </label>
                  )}
                  {fieldOn('terminos') && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Términos</span>
                      <input
                        type="text"
                        maxLength={150}
                        placeholder="Contado / A convenir"
                        value={terminos}
                        onChange={(e) => setTerminos(e.target.value)}
                        className="salcot-cell-input"
                      />
                    </label>
                  )}
                  {fieldOn('tiempoEntrega') && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Tiempo de entrega</span>
                      <input
                        type="text"
                        maxLength={150}
                        placeholder="15 días luego del pedido"
                        value={tiempoEntrega}
                        onChange={(e) => setTiempoEntrega(e.target.value)}
                        className="salcot-cell-input"
                      />
                    </label>
                  )}
                  {fieldOn('lugarEntrega') && (
                    <label className="salcot-cell">
                      <span className="salcot-cell-label">Lugar de entrega</span>
                      <input
                        type="text"
                        maxLength={150}
                        placeholder="Donde indique el cliente"
                        value={lugarEntrega}
                        onChange={(e) => setLugarEntrega(e.target.value)}
                        className="salcot-cell-input"
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            <div className="salcot-group">
              <label className="salcot-cell salcot-group-row">
                <span className="salcot-cell-label">Otros cargos ({simbolo}) — opcional</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={otrosMonto}
                  onChange={(e) => setOtrosMonto(e.target.value)}
                  className="salcot-cell-input font-mono-num"
                />
              </label>

              {fieldOn('notaLegal') && (
                <label className="salcot-cell">
                  <span className="salcot-cell-label">Nota legal destacada al pie</span>
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={notaLegal}
                    onChange={(e) => setNotaLegal(e.target.value)}
                    placeholder="Cláusula de disponibilidad o condiciones de crédito..."
                    className="salcot-cell-input resize-none"
                  />
                </label>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
