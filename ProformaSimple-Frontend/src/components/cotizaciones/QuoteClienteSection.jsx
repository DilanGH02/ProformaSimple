import { ChevronDown, LayoutTemplate, UserCheck } from 'lucide-react'
import { TERMINOS_DOCUMENTO } from '../../utils/formatters.js'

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
    <section className="p-3 sm:p-5 space-y-2.5 sm:space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-xl font-bold text-[#131025]">Datos del cliente</h2>
        {clienteId && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5">
            <UserCheck className="w-3.5 h-3.5" /> Cliente guardado
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="quote-doc-type">
            Tipo de documento
          </label>
          <select
            id="quote-doc-type"
            value={terminoDocumento}
            onChange={(e) => setTerminoDocumento(e.target.value)}
            className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 border border-violet-200/80 text-sm bg-white"
          >
            {TERMINOS_DOCUMENTO.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="quote-validity">
            Validez (días)
          </label>
          <input
            id="quote-validity"
            type="number"
            min="1"
            max="365"
            value={validezDias}
            onChange={(e) => setValidezDias(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-2 sm:py-2.5 border border-violet-200/80 text-sm font-mono-num"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="relative">
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Nombre del cliente *
          </label>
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
            className="w-full px-2.5 sm:px-3.5 py-2 sm:py-2.5 border border-violet-200/80 text-sm focus:outline-none focus:border-violet-600"
          />

          {showSuggestions && filteredClients.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-violet-200 shadow-lg z-20 overflow-hidden">
              <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-500 bg-violet-50/70 border-b border-violet-100">
                Clientes frecuentes
              </p>
              {filteredClients.map((client) => (
                <button
                  key={client.id}
                  type="button"
                  onMouseDown={() => onSelectClient(client)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-violet-50/60 flex items-center justify-between gap-2 transition cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-800 truncate">
                    {client.nombre}
                  </span>
                  {client.telefonoWhatsapp && (
                    <span className="text-xs font-mono-num text-slate-400 shrink-0">
                      {client.telefonoWhatsapp}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            WhatsApp (opcional)
          </label>
          <input
            type="tel"
            value={clienteTelefono}
            onChange={(e) => setClienteTelefono(e.target.value)}
            placeholder="+506 8888-7777"
            className="w-full px-2.5 sm:px-3.5 py-2 sm:py-2.5 border border-violet-200/80 text-sm focus:outline-none focus:border-violet-600"
          />
        </div>
      </div>

      <label className="business-label">
        Descripción general / Comentarios especiales
        <textarea
          rows={2}
          maxLength={2000}
          value={descripcionGeneral}
          onChange={(e) => setDescripcionGeneral(e.target.value)}
          placeholder="Describe el trabajo, servicio o instrucciones especiales"
          className="business-field"
        />
      </label>

      <div className="border border-violet-200/80 bg-violet-50/35 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExtraDetails((v) => !v)}
          aria-expanded={showExtraDetails}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-violet-900 hover:bg-violet-50 transition cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <LayoutTemplate className="w-4 h-4 shrink-0 text-violet-700" />
            <span className="truncate">
              Más datos del cliente y documento (Plantilla: {activeTemplate.nombre})
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform ${showExtraDetails ? 'rotate-180' : ''}`}
          />
        </button>

        {showExtraDetails && (
          <div className="p-2.5 sm:p-3.5 pt-2 space-y-2.5 sm:space-y-3 border-t border-violet-200/60 bg-white">
            <p className="text-[11px] text-slate-500">
              Solo se muestran los campos habilitados en Mi Negocio para la plantilla{' '}
              <strong>{activeTemplate.nombre}</strong>.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
              <label className="business-label">
                Id. de cliente / Cédula
                <input
                  type="text"
                  maxLength={50}
                  placeholder="N/A"
                  value={clienteCodigo}
                  onChange={(e) => setClienteCodigo(e.target.value)}
                  className="business-field"
                />
              </label>
              <label className="business-label">
                Compañía / Organización
                <input
                  type="text"
                  maxLength={150}
                  placeholder="Ej. Asociación..."
                  value={clienteCompania}
                  onChange={(e) => setClienteCompania(e.target.value)}
                  className="business-field"
                />
              </label>
              <label className="business-label col-span-2 sm:col-span-1">
                Correo del cliente
                <input
                  type="email"
                  maxLength={254}
                  placeholder="cliente@correo.com"
                  value={clienteCorreo}
                  onChange={(e) => setClienteCorreo(e.target.value)}
                  className="business-field"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <label className="business-label">
                Dirección del cliente
                <input
                  type="text"
                  maxLength={255}
                  placeholder="Dirección física"
                  value={clienteDireccion}
                  onChange={(e) => setClienteDireccion(e.target.value)}
                  className="business-field"
                />
              </label>
              <label className="business-label">
                Ciudad / Cantón
                <input
                  type="text"
                  maxLength={100}
                  placeholder="Ej. Siquirres, Limón"
                  value={clienteCiudad}
                  onChange={(e) => setClienteCiudad(e.target.value)}
                  className="business-field"
                />
              </label>
            </div>

            {(fieldOn('vendedor') ||
              fieldOn('ordenCompra') ||
              fieldOn('medioEnvio') ||
              fieldOn('terminos') ||
              fieldOn('tiempoEntrega') ||
              fieldOn('lugarEntrega')) && (
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5 pt-2 border-t border-violet-100">
                {fieldOn('vendedor') && (
                  <label className="business-label">
                    Vendedor / Preparado por
                    <input
                      type="text"
                      maxLength={100}
                      placeholder="Ej. MALFARO"
                      value={vendedor}
                      onChange={(e) => setVendedor(e.target.value)}
                      className="business-field"
                    />
                  </label>
                )}
                {fieldOn('ordenCompra') && (
                  <label className="business-label">
                    N.º Orden de compra
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="No hay"
                      value={ordenCompra}
                      onChange={(e) => setOrdenCompra(e.target.value)}
                      className="business-field"
                    />
                  </label>
                )}
                {fieldOn('medioEnvio') && (
                  <label className="business-label">
                    Medio de envío
                    <input
                      type="text"
                      maxLength={100}
                      placeholder="Entrega directa"
                      value={medioEnvio}
                      onChange={(e) => setMedioEnvio(e.target.value)}
                      className="business-field"
                    />
                  </label>
                )}
                {fieldOn('terminos') && (
                  <label className="business-label">
                    Términos
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="Contado / A convenir"
                      value={terminos}
                      onChange={(e) => setTerminos(e.target.value)}
                      className="business-field"
                    />
                  </label>
                )}
                {fieldOn('tiempoEntrega') && (
                  <label className="business-label">
                    Tiempo de entrega
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="15 días luego del pedido"
                      value={tiempoEntrega}
                      onChange={(e) => setTiempoEntrega(e.target.value)}
                      className="business-field"
                    />
                  </label>
                )}
                {fieldOn('lugarEntrega') && (
                  <label className="business-label">
                    Lugar de entrega
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="Donde indique el cliente"
                      value={lugarEntrega}
                      onChange={(e) => setLugarEntrega(e.target.value)}
                      className="business-field"
                    />
                  </label>
                )}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-violet-100">
              <label className="business-label">
                Otros cargos ({simbolo}) — opcional
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={otrosMonto}
                  onChange={(e) => setOtrosMonto(e.target.value)}
                  className="business-field font-mono-num"
                />
              </label>
            </div>

            {fieldOn('notaLegal') && (
              <label className="business-label">
                Nota legal destacada al pie
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={notaLegal}
                  onChange={(e) => setNotaLegal(e.target.value)}
                  placeholder="Cláusula de disponibilidad o condiciones de crédito..."
                  className="business-field"
                />
              </label>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
