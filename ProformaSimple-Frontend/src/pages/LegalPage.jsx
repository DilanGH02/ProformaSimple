import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, FileText, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react'
import { useTheme } from '../hooks/useTheme.js'

const EFFECTIVE_DATE = '11 de diciembre de 2026'
const SUPPORT_EMAIL = 'deguz.contacto@gmail.com'

const LEGAL_CONTENT = {
  privacidad: {
    icon: ShieldCheck,
    title: 'Política de Privacidad',
    subtitle: `Última actualización: ${EFFECTIVE_DATE} · Versión 2026-01`,
    sections: [
      {
        heading: '1. Responsable del tratamiento',
        body: 'Salcot (Saldos y Cotizaciones) es una herramienta comercial diseñada para técnicos, profesionales independientes y negocios que necesitan emitir cotizaciones en PDF y llevar control de abonos y saldos.',
      },
      {
        heading: '2. Datos que recopilamos',
        items: [
          'Datos de acceso: correo electrónico y contraseña almacenada de forma cifrada (hash bcrypt).',
          'Datos del negocio: nombre comercial, razón social, cédula jurídica o física, teléfono, correo comercial, dirección, logo e instrucciones de pago que decidas configurar para tus documentos PDF.',
          'Datos operativos: directorio de clientes, cotizaciones, proformas, ítems y abonos registrados dentro de tu cuenta.',
        ],
      },
      {
        heading: '3. Cómo utilizamos tu información',
        items: [
          'Prestar el servicio de creación de cotizaciones, generación de documentos PDF y control de saldos por cobrar.',
          'Mantener tu sesión segura y sincronizada entre la versión web y la aplicación móvil Android.',
          'No vendemos, alquilamos ni compartimos tu información ni la de tus clientes con terceros con fines publicitarios.',
        ],
      },
      {
        heading: '4. Almacenamiento y seguridad',
        body: 'Todas las comunicaciones entre tu dispositivo y nuestros servidores se realizan mediante cifrado HTTPS/TLS. Las contraseñas nunca se guardan en texto plano y los archivos de logotipo se almacenan en infraestructura en la nube segura (Cloudflare R2).',
      },
      {
        heading: '5. Tus derechos y eliminación de cuenta',
        body: 'Puedes consultar, modificar o eliminar tus datos en cualquier momento directamente desde la aplicación en la sección Mi Negocio → Cuenta → Eliminar cuenta, o solicitarlo escribiendo a nuestro correo de soporte. Al eliminar tu cuenta, tus datos personales se anonimizan y los registros asociados se desactivan de forma definitiva.',
      },
      {
        heading: '6. Contacto',
        body: `Si tienes consultas sobre privacidad o protección de datos, puedes escribirnos a ${SUPPORT_EMAIL}.`,
      },
    ],
  },
  terminos: {
    icon: FileText,
    title: 'Términos y Condiciones de Uso',
    subtitle: `Última actualización: ${EFFECTIVE_DATE} · Versión 2026-01`,
    sections: [
      {
        heading: '1. Aceptación de los términos',
        body: 'Al crear una cuenta o utilizar Salcot en su versión web o aplicación Android, aceptas estos Términos y Condiciones y nuestra Política de Privacidad.',
      },
      {
        heading: '2. Naturaleza del servicio',
        body: 'Salcot es una herramienta de apoyo administrativo para elaborar cotizaciones, proformas, presupuestos, estados de cuenta y comprobantes internos de abono. Los documentos generados por Salcot tienen carácter exclusivamente comercial y NO sustituyen una factura electrónica ni un comprobante fiscal oficial ante las autoridades tributarias de tu país.',
      },
      {
        heading: '3. Cuenta y responsabilidad del usuario',
        items: [
          'Eres responsable de la exactitud de los precios, impuestos, condiciones comerciales y datos fiscales que configures en tus documentos.',
          'Debes mantener la confidencialidad de tu contraseña y notificarnos si detectas acceso no autorizado.',
        ],
      },
      {
        heading: '4. Uso aceptable',
        body: 'Te comprometes a utilizar Salcot únicamente para actividades comerciales lícitas y a no intentar vulnerar la seguridad, disponibilidad ni integridad de la plataforma.',
      },
      {
        heading: '5. Disponibilidad y cambios',
        body: 'Trabajamos para mantener el servicio disponible de forma continua, aunque pueden existir mantenimientos programados o mejoras técnicas. Podemos actualizar estos términos cuando incorporemos nuevas funciones, notificando la nueva fecha de vigencia en esta página.',
      },
      {
        heading: '6. Cancelación y eliminación',
        body: 'Puedes dejar de usar Salcot y eliminar tu cuenta en cualquier momento desde Mi Negocio → Cuenta sin penalizaciones.',
      },
    ],
  },
  'eliminar-cuenta': {
    icon: Trash2,
    title: 'Eliminación de Cuenta y Datos',
    subtitle: 'Guía oficial para eliminar tu cuenta de Salcot (Web y Android)',
    sections: [
      {
        heading: 'Cómo eliminar tu cuenta al instante desde la app',
        items: [
          '1. Inicia sesión en Salcot (en la app Android o en salcot.pages.dev).',
          '2. Entra en la pestaña Mi Negocio.',
          '3. Abre la pestaña Cuenta.',
          '4. En la sección "Eliminar cuenta", toca "Eliminar mi cuenta" y confirma con tu contraseña.',
        ],
      },
      {
        heading: 'Qué datos se eliminan',
        items: [
          'Se desactiva tu acceso de inmediato y se elimina/anonimiza tu correo electrónico y credenciales.',
          'Se desactivan y desvinculan los datos de tu negocio, logotipo, clientes, cotizaciones y registros de abonos asociados a tu cuenta.',
        ],
      },
      {
        heading: '¿No tienes acceso a la app?',
        body: `Si ya desinstalaste la app o no recuerdas tu contraseña, puedes solicitar la eliminación manual enviando un correo desde la dirección registrada a ${SUPPORT_EMAIL} con el asunto "Eliminar cuenta Salcot". Procesamos las solicitudes en un plazo máximo de 7 días hábiles.`,
      },
    ],
  },
}

export default function LegalPage({ type = 'privacidad' }) {
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()
  const doc = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacidad
  const Icon = doc.icon

  return (
    <div className="min-h-screen bg-[var(--salcot-canvas)] text-[var(--salcot-text)] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[var(--salcot-border)] bg-[var(--salcot-surface)]/95 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/login'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full salcot-btn-secondary text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver
          </button>

          <Link to="/" className="flex items-center gap-2">
            <img src="/salcot-logo.png" alt="Salcot" className="w-7 h-7 object-contain" />
            <span className="text-base font-extrabold tracking-tight text-[var(--salcot-text)]">
              Sal<span className="text-[var(--salcot-emerald)]">cot</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--salcot-surface-2)] hover:bg-[var(--salcot-surface-hover)] border border-[var(--salcot-border)] text-[var(--salcot-text-2)] transition cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5">
        <div className="profab-card p-5 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[var(--salcot-border)] pb-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--salcot-text-muted)]">
              <Icon className="w-4 h-4 text-[var(--salcot-accent-text)]" />
              <span>Documento legal · Salcot</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--salcot-text)]">
              {doc.title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--salcot-text-muted)]">{doc.subtitle}</p>
          </div>

          <div className="space-y-5">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[var(--salcot-text)]">
                  {section.heading}
                </h2>
                {section.body && (
                  <p className="text-xs sm:text-sm text-[var(--salcot-text-2)] leading-relaxed">
                    {section.body}
                  </p>
                )}
                {section.items && (
                  <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-[var(--salcot-text-2)] leading-relaxed">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="pt-5 border-t border-[var(--salcot-border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--salcot-text-muted)]">
            <div className="flex flex-wrap items-center gap-4 font-semibold">
              <Link
                to="/privacidad"
                className={
                  type === 'privacidad'
                    ? 'text-[var(--salcot-accent-text)] font-bold'
                    : 'hover:text-[var(--salcot-text)]'
                }
              >
                Privacidad
              </Link>
              <Link
                to="/terminos"
                className={
                  type === 'terminos'
                    ? 'text-[var(--salcot-accent-text)] font-bold'
                    : 'hover:text-[var(--salcot-text)]'
                }
              >
                Términos de uso
              </Link>
              <Link
                to="/eliminar-cuenta"
                className={
                  type === 'eliminar-cuenta'
                    ? 'text-[var(--salcot-accent-text)] font-bold'
                    : 'hover:text-[var(--salcot-text)]'
                }
              >
                Eliminar cuenta
              </Link>
            </div>
            <span>Salcot · Saldos y Cotizaciones</span>
          </div>
        </div>
      </main>
    </div>
  )
}
