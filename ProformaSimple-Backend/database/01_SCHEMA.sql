-- =============================================================================
-- PROFAB (ProformaSimple) - Script de estructura de base de datos (MySQL 8+)
-- =============================================================================
-- Convenciones de arquitectura (siguiendo el estándar de Diex / UpNes / KapiBook):
--   * Tablas y columnas en español, minúsculas y snake_case.
--   * Restricciones mínimas en SQL:
--       - Únicamente clave primaria (id BIGINT AUTO_INCREMENT PRIMARY KEY) y
--         valores por defecto en auditoría (date_created, date_modified, is_active).
--       - Todas las columnas de negocio aceptan NULL.
--       - Sin llaves foráneas (FOREIGN KEY), sin UNIQUE, sin CHECK y sin ENUM;
--         las relaciones, unicidad y estados se validan en la capa de servicios
--         del backend (NestJS).
--   * Multi-tenant lógico: cada tabla de negocio se aísla por usuario_id.
--   * Borrado lógico: nada se elimina físicamente; se marca is_active = 0.
--   * Motor InnoDB y codificación utf8mb4 para soportar símbolos de moneda
--     (₡, $, €, Q, S/), acentos y emojis en notas.
--   * Todas las columnas incluyen COMMENT explicando su propósito exacto.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS proformasimple
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE proformasimple;

-- -----------------------------------------------------------------------------
-- 1. usuarios
--    Cuentas de técnicos independientes o talleres que usan Profab.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id                   BIGINT AUTO_INCREMENT PRIMARY KEY
                       COMMENT 'Identificador único autoincremental del usuario',
  correo               VARCHAR(150) NULL
                       COMMENT 'Correo electrónico de acceso del técnico (único a nivel de backend)',
  contrasena_hash      VARCHAR(255) NULL
                       COMMENT 'Hash bcrypt de la contraseña; NULL si se registró únicamente con Google OAuth',
  google_id            VARCHAR(100) NULL
                       COMMENT 'Identificador único retornado por Google OAuth (preparado para fase 2)',
  onboarding_completo  TINYINT(1) NULL
                       COMMENT 'Indica si el técnico ya completó la configuración inicial del negocio (0=No, 1=Sí)',
  ultimo_acceso        DATETIME NULL
                       COMMENT 'Fecha y hora del último inicio de sesión exitoso',
  created_by           BIGINT NULL
                       COMMENT 'ID del usuario que creó el registro (auditoría)',
  modified_by          BIGINT NULL
                       COMMENT 'ID del usuario que realizó la última modificación (auditoría)',
  date_created         DATETIME DEFAULT CURRENT_TIMESTAMP
                       COMMENT 'Fecha y hora de creación del registro',
  date_modified        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                       COMMENT 'Fecha y hora de la última actualización del registro',
  is_active            TINYINT(1) DEFAULT 1
                       COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo/Eliminado',
  KEY idx_usuarios_correo (correo),
  KEY idx_usuarios_google (google_id)
) ENGINE=InnoDB COMMENT='Cuentas de acceso de los técnicos y talleres independientes';

-- -----------------------------------------------------------------------------
-- 2. recuperaciones_contrasena
--    Tokens temporales para restablecer contraseñas olvidadas.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recuperaciones_contrasena (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la solicitud de recuperación',
  usuario_id      BIGINT NULL
                  COMMENT 'ID del usuario (usuarios.id) que solicitó recuperar su contraseña',
  token_hash      VARCHAR(255) NULL
                  COMMENT 'Hash seguro del token enviado al correo (nunca se guarda en texto plano)',
  fecha_expira    DATETIME NULL
                  COMMENT 'Fecha y hora límite en que vence el token de recuperación',
  usado           TINYINT(1) NULL
                  COMMENT 'Indica si el token ya fue utilizado para cambiar la contraseña (0=No, 1=Sí)',
  created_by      BIGINT NULL
                  COMMENT 'ID del usuario que creó el registro (auditoría)',
  modified_by     BIGINT NULL
                  COMMENT 'ID del usuario que modificó el registro (auditoría)',
  date_created    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora en que se generó la solicitud',
  date_modified   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última modificación',
  is_active       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Activo, 0=Anulado',
  KEY idx_recup_usuario (usuario_id)
) ENGINE=InnoDB COMMENT='Solicitudes y tokens temporales de recuperación de contraseña';

-- -----------------------------------------------------------------------------
-- 3. plantillas
--    Catálogo maestro de plantillas PDF (globales o privadas a medida por usuario).
--    Permite escalar a decenas de plantillas, controlar acceso GRATIS vs PRO
--    desde BD y ofrecer plantillas exclusivas para un negocio específico.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plantillas (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la plantilla PDF',
  usuario_id      BIGINT NULL
                  COMMENT 'NULL = plantilla global disponible para todos; con usuarios.id = plantilla privada hecha a medida solo para ese negocio',
  codigo          VARCHAR(40) NULL
                  COMMENT 'Clave técnica del renderizador en el frontend (ej. moderna_profab, clasica_corporativa, proforma_comercial)',
  nombre          VARCHAR(100) NULL
                  COMMENT 'Nombre comercial mostrado en el carrusel de selección (ej. Clásica Corporativa)',
  subtitulo       VARCHAR(150) NULL
                  COMMENT 'Descripción breve de una línea debajo del nombre en la tarjeta del carrusel',
  descripcion     TEXT NULL
                  COMMENT 'Explicación detallada de los bloques que incluye esta plantilla y para qué tipo de negocio es ideal',
  tier            VARCHAR(10) NULL
                  COMMENT 'Nivel de plan requerido para usarla: GRATIS | PRO (permite activar plantillas Pro sin cambiar código)',
  color_defecto   VARCHAR(20) NULL
                  COMMENT 'Color hexadecimal nativo de la plantilla (ej. #1f2937)',
  etiquetas       TEXT NULL
                  COMMENT 'Arreglo JSON con etiquetas visuales para el carrusel (ej. ["Empresas","Licitaciones","Cédula jurídica"])',
  config_defecto  TEXT NULL
                  COMMENT 'Objeto JSON con preferencias por defecto de la plantilla (ej. {"mostrarPrecioUnitario":true,"ordenCompraDefecto":"No hay"})',
  orden           INT NULL
                  COMMENT 'Posición de ordenamiento visual en el carrusel (1, 2, 3...)',
  created_by      BIGINT NULL
                  COMMENT 'ID del usuario que creó la plantilla (auditoría)',
  modified_by     BIGINT NULL
                  COMMENT 'ID del usuario que modificó la plantilla (auditoría)',
  date_created    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de creación del registro',
  date_modified   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última modificación',
  is_active       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Disponible en catálogo, 0=Desactivada/Oculta',
  KEY idx_plantillas_codigo (codigo),
  KEY idx_plantillas_usuario_orden (usuario_id, orden)
) ENGINE=InnoDB COMMENT='Catálogo escalable de plantillas PDF globales y personalizadas';

-- -----------------------------------------------------------------------------
-- 4. negocios
--    Perfil comercial del técnico o taller (relación 1 a 1 con usuarios en MVP).
--    Almacena datos del encabezado, moneda, impuestos, consecutivo y plantilla fija.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS negocios (
  id                       BIGINT AUTO_INCREMENT PRIMARY KEY
                           COMMENT 'Identificador único del perfil de negocio',
  usuario_id               BIGINT NULL
                           COMMENT 'ID del técnico propietario (usuarios.id); relación 1 a 1 en MVP',
  plantilla_id             BIGINT NULL
                           COMMENT 'ID de la plantilla PDF fija elegida por el negocio (plantillas.id). Las nuevas cotizaciones heredan esta plantilla',
  nombre                   VARCHAR(150) NULL
                           COMMENT 'Nombre comercial del taller o del técnico (aparece en el encabezado del PDF, ej. Extintores Siquirres)',
  razon_social             VARCHAR(150) NULL
                           COMMENT 'Razón social o nombre legal de la empresa o persona física (ej. DIPAU E.I.R.L). Aparece en encabezados formales y bloque de pago',
  cedula_juridica          VARCHAR(40) NULL
                           COMMENT 'Identificación fiscal del emisor: cédula jurídica, cédula física, DIMEX, RFC, NIT o RUC (ej. 3-105-919399)',
  telefono_whatsapp        VARCHAR(25) NULL
                           COMMENT 'Número de teléfono / WhatsApp del negocio (ej. +50688887777)',
  correo                   VARCHAR(254) NULL
                           COMMENT 'Correo electrónico comercial mostrado en el encabezado de los documentos',
  direccion                VARCHAR(255) NULL
                           COMMENT 'Dirección física o comercial mostrada en el encabezado de los documentos',
  pais                     VARCHAR(2) NULL
                           COMMENT 'Código de país ISO 3166-1 alfa-2 (ej. CR, MX, CO, PE, US, PA)',
  moneda                   VARCHAR(3) NULL
                           COMMENT 'Código de moneda ISO 4217 (ej. CRC, USD, MXN, COP, PEN)',
  simbolo_moneda           VARCHAR(5) NULL
                           COMMENT 'Símbolo visual de la moneda para mostrar en pantalla y PDF (ej. ₡, $, S/)',
  termino_documento        VARCHAR(20) NULL
                           COMMENT 'Nombre legal/comercial del documento: PROFORMA | COTIZACION | PRESUPUESTO',
  impuesto_nombre          VARCHAR(30) NULL
                           COMMENT 'Etiqueta del impuesto por defecto (ej. IVA, ITBMS, IGV)',
  impuesto_porcentaje      DECIMAL(5,2) NULL
                           COMMENT 'Porcentaje de impuesto por defecto (ej. 13.00 para 13%)',
  aplica_impuesto_defecto  TINYINT(1) NULL
                           COMMENT 'Define si el interruptor de impuesto inicia activado en nuevas cotizaciones (0=No, 1=Sí)',
  datos_pago               TEXT NULL
                           COMMENT 'Instrucciones de pago mostradas en el PDF (SINPE Móvil, IBAN, cheque a nombre de..., Nequi, CLABE, etc.)',
  logo_url                 MEDIUMTEXT NULL
                           COMMENT 'URL o imagen en Data URL (base64 optimizado) del logo del negocio; NULL usa encabezado tipográfico',
  garantia_defecto         TEXT NULL
                           COMMENT 'Texto prellenado de observaciones, condiciones o garantía para nuevas cotizaciones',
  vendedor_defecto         VARCHAR(100) NULL
                           COMMENT 'Nombre, iniciales o código del vendedor / "Preparado por" por defecto (ej. MALFARO). Se prellena solo en nuevas cotizaciones',
  nota_legal_defecto       TEXT NULL
                           COMMENT 'Cláusula o nota legal destacada al pie del PDF (ej. disponibilidad en bodega, condiciones de crédito)',
  color_primario           VARCHAR(20) NULL
                           COMMENT 'Color hexadecimal de acento opcional elegido por el negocio (ej. #1f2937, #1e3a8a). NULL usa plantillas.color_defecto',
  plantilla_config         TEXT NULL
                           COMMENT 'JSON extensible con preferencias y defaults propios del negocio sobre su plantilla (ej. ordenCompraDefecto, medioEnvioDefecto, terminosDefecto, tiempoEntregaDefecto, lugarEntregaDefecto, mostrarPrecioUnitario)',
  validez_dias_defecto     INT NULL
                           COMMENT 'Cantidad de días de vigencia por defecto de una cotización (ej. 15)',
  siguiente_consecutivo    INT NULL
                           COMMENT 'Próximo número consecutivo a asignar; se bloquea con SELECT ... FOR UPDATE al crear',
  created_by               BIGINT NULL
                           COMMENT 'ID del usuario que creó el registro (auditoría)',
  modified_by              BIGINT NULL
                           COMMENT 'ID del usuario que modificó el registro (auditoría)',
  date_created             DATETIME DEFAULT CURRENT_TIMESTAMP
                           COMMENT 'Fecha y hora de creación del perfil de negocio',
  date_modified            DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                           COMMENT 'Fecha y hora de la última actualización del negocio',
  is_active                TINYINT(1) DEFAULT 1
                           COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo',
  KEY idx_negocios_usuario (usuario_id),
  KEY idx_negocios_plantilla (plantilla_id)
) ENGINE=InnoDB COMMENT='Perfil comercial y configuración por defecto de cada técnico o empresa';

-- -----------------------------------------------------------------------------
-- 5. clientes
--    Directorio maestro de clientes reutilizables por cada negocio (multi-tenant).
--    Al seleccionar un cliente al cotizar, todos estos campos se autocompletan.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY
                      COMMENT 'Identificador único del cliente',
  usuario_id          BIGINT NULL
                      COMMENT 'ID del técnico dueño de este cliente (usuarios.id)',
  nombre              VARCHAR(150) NULL
                      COMMENT 'Nombre completo, contacto o razón social principal del cliente',
  codigo_cliente      VARCHAR(50) NULL
                      COMMENT 'Código interno, Id. de cliente o número de cédula del cliente (ej. CLI-042 o 3-002-123456)',
  compania            VARCHAR(150) NULL
                      COMMENT 'Empresa, institución o asociación a la que pertenece el cliente (ej. Asociación de Desarrollo de Pocora)',
  direccion           VARCHAR(255) NULL
                      COMMENT 'Dirección física del cliente para mostrar en "Cotizar para" o como lugar de entrega',
  ciudad              VARCHAR(100) NULL
                      COMMENT 'Ciudad, cantón o provincia del cliente (ej. Siquirres, Limón)',
  correo              VARCHAR(254) NULL
                      COMMENT 'Correo electrónico del cliente para mostrar en proformas formales o facilitar envíos',
  telefono_whatsapp   VARCHAR(25) NULL
                      COMMENT 'Número de WhatsApp del cliente para enviarle la proforma o recibo directo',
  created_by          BIGINT NULL
                      COMMENT 'ID del usuario que creó el registro (auditoría)',
  modified_by         BIGINT NULL
                      COMMENT 'ID del usuario que modificó el registro (auditoría)',
  date_created        DATETIME DEFAULT CURRENT_TIMESTAMP
                      COMMENT 'Fecha y hora en que se registró el cliente',
  date_modified       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                      COMMENT 'Fecha y hora de la última edición del cliente',
  is_active           TINYINT(1) DEFAULT 1
                      COMMENT 'Borrado lógico: 1=Activo, 0=Eliminado',
  KEY idx_clientes_usuario_nombre (usuario_id, nombre)
) ENGINE=InnoDB COMMENT='Directorio maestro de clientes frecuentes reutilizables al cotizar';

-- -----------------------------------------------------------------------------
-- 6. cotizaciones
--    Registro central y ligero del sistema (montos, estado, saldos y búsqueda).
--    Los campos detallados de plantilla y snapshot extendido del cliente viven
--    en la tabla satélite 1 a 1 `cotizacion_metadatos`.
--    Una misma cotización sirve para emitir:
--      * 0 abonos               -> PROFORMA / COTIZACIÓN / PRESUPUESTO
--      * >=1 abono y saldo > 0  -> ESTADO DE CUENTA / COMPROBANTE DE ABONO
--      * saldo = 0              -> RECIBO DE DINERO / CANCELADO (sello PAGADO)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizaciones (
  id                    BIGINT AUTO_INCREMENT PRIMARY KEY
                        COMMENT 'Identificador único de la cotización',
  usuario_id            BIGINT NULL
                        COMMENT 'ID del técnico emisor (usuarios.id); aísla los datos por cuenta',
  cliente_id            BIGINT NULL
                        COMMENT 'Referencia al cliente maestro guardado en `clientes.id`',
  plantilla_id          BIGINT NULL
                        COMMENT 'Snapshot histórico de la plantilla (`plantillas.id`) con la que se emitió esta cotización (Opción A)',
  consecutivo           INT NULL
                        COMMENT 'Número correlativo por usuario (1 se muestra como #0001)',
  cliente_nombre        VARCHAR(150) NULL
                        COMMENT 'Copia histórica rápida del nombre del cliente (usada para listado, búsqueda y PDF sin JOIN)',
  cliente_telefono      VARCHAR(25) NULL
                        COMMENT 'Copia histórica rápida del WhatsApp del cliente (usada para envío directo)',
  fecha_emision         DATE NULL
                        COMMENT 'Fecha de emisión mostrada en el documento (YYYY-MM-DD)',
  validez_dias          INT NULL
                        COMMENT 'Cantidad de días de vigencia de la oferta comercial (defecto 15)',
  descripcion_general   TEXT NULL
                        COMMENT 'Descripción general, comentarios o instrucciones especiales de la cotización',
  notas_garantia        TEXT NULL
                        COMMENT 'Observaciones, condiciones de trabajo o garantía específica de esta cotización',
  subtotal              DECIMAL(14,2) NULL
                        COMMENT 'Suma de los montos de todas las líneas activas en cotizacion_items',
  aplica_impuesto       TINYINT(1) NULL
                        COMMENT 'Indica si esta cotización incluye impuesto (0=No, 1=Sí)',
  impuesto_nombre       VARCHAR(30) NULL
                        COMMENT 'Copia histórica del nombre del impuesto aplicado (ej. IVA)',
  impuesto_porcentaje   DECIMAL(5,2) NULL
                        COMMENT 'Copia histórica del porcentaje de impuesto aplicado (ej. 13.00)',
  monto_impuesto        DECIMAL(14,2) NULL
                        COMMENT 'Monto calculado del impuesto (subtotal * impuesto_porcentaje / 100)',
  otros_monto           DECIMAL(14,2) NULL
                        COMMENT 'Cargos adicionales opcionales fuera de las líneas (ej. flete, envío o recargos); suma al total',
  total                 DECIMAL(14,2) NULL
                        COMMENT 'Monto total final de la cotización (subtotal + monto_impuesto + otros_monto)',
  total_abonado         DECIMAL(14,2) NULL
                        COMMENT 'Suma recalculada de los abonos activos (is_active = 1) asociados',
  saldo_pendiente       DECIMAL(14,2) NULL
                        COMMENT 'Monto restante por cobrar (total - total_abonado)',
  estado                VARCHAR(20) NULL
                        COMMENT 'Estado comercial: PENDIENTE | APROBADA | RECHAZADA | PAGADA',
  created_by            BIGINT NULL
                        COMMENT 'ID del usuario que creó la cotización (auditoría)',
  modified_by           BIGINT NULL
                        COMMENT 'ID del usuario que realizó el último cambio (auditoría)',
  date_created          DATETIME DEFAULT CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora exacta de creación (usada para el conteo mensual del plan)',
  date_modified         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de última modificación',
  is_active             TINYINT(1) DEFAULT 1
                        COMMENT 'Borrado lógico: 1=Activa, 0=Anulada/Eliminada',
  KEY idx_cotizaciones_usuario_estado (usuario_id, estado),
  KEY idx_cotizaciones_usuario_fecha (usuario_id, fecha_emision),
  KEY idx_cotizaciones_usuario_consecutivo (usuario_id, consecutivo),
  KEY idx_cotizaciones_plantilla (plantilla_id)
) ENGINE=InnoDB COMMENT='Registro central de proformas, estados de cuenta y recibos';

-- -----------------------------------------------------------------------------
-- 7. cotizacion_metadatos
--    Tabla satélite 1 a 1 con `cotizaciones`.
--    Aísla el snapshot extendido del cliente, los campos comerciales propios de
--    plantillas formales y el JSON extensible (`datos_extra`) para que
--    `cotizaciones` se mantenga ligera y ordenada.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizacion_metadatos (
  id                 BIGINT AUTO_INCREMENT PRIMARY KEY
                     COMMENT 'Identificador único del registro de metadatos',
  cotizacion_id      BIGINT NULL
                     COMMENT 'ID de la cotización asociada (`cotizaciones.id`, relación 1 a 1)',
  plantilla_codigo   VARCHAR(40) NULL
                     COMMENT 'Snapshot del código técnico de plantilla al emitir (ej. clasica_corporativa), respaldo inmutable del renderizador',
  cliente_codigo     VARCHAR(50) NULL
                     COMMENT 'Snapshot del Id. de cliente o cédula del cliente al momento de emitir',
  cliente_compania   VARCHAR(150) NULL
                     COMMENT 'Snapshot de la compañía u organización del cliente al momento de emitir',
  cliente_direccion  VARCHAR(255) NULL
                     COMMENT 'Snapshot de la dirección física del cliente al momento de emitir',
  cliente_ciudad     VARCHAR(100) NULL
                     COMMENT 'Snapshot de la ciudad o cantón del cliente al momento de emitir',
  cliente_correo     VARCHAR(254) NULL
                     COMMENT 'Snapshot del correo electrónico del cliente al momento de emitir',
  vendedor           VARCHAR(100) NULL
                     COMMENT 'Vendedor, responsable o "Preparado por" de esta cotización (ej. MALFARO)',
  orden_compra       VARCHAR(80) NULL
                     COMMENT 'Número de orden de compra o referencia interna del cliente (ej. OC-2026-014 o "No hay")',
  medio_envio        VARCHAR(100) NULL
                     COMMENT 'Medio de envío o modalidad de entrega acordada (ej. Entrega directa, Encomienda)',
  terminos           VARCHAR(150) NULL
                     COMMENT 'Términos o condiciones comerciales específicas (ej. Contado, A convenir, Crédito 30 días)',
  nota_legal         TEXT NULL
                     COMMENT 'Snapshot de la nota legal destacada al pie del PDF (ej. disponibilidad en bodega)',
  datos_extra        TEXT NULL
                     COMMENT 'JSON extensible para campos de futuras plantillas o industrias específicas (ej. {"tiempoEntrega":"15 días","lugarEntrega":"Donde indique el cliente","placa":"ABC-123"})',
  created_by         BIGINT NULL
                     COMMENT 'ID del usuario que creó el registro (auditoría)',
  modified_by        BIGINT NULL
                     COMMENT 'ID del usuario que modificó el registro (auditoría)',
  date_created       DATETIME DEFAULT CURRENT_TIMESTAMP
                     COMMENT 'Fecha y hora de creación del registro',
  date_modified      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                     COMMENT 'Fecha y hora de última modificación',
  is_active          TINYINT(1) DEFAULT 1
                     COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo',
  KEY idx_cot_meta_cotizacion (cotizacion_id)
) ENGINE=InnoDB COMMENT='Metadatos comerciales, datos de plantilla y snapshot extendido del cliente por cotización';

-- -----------------------------------------------------------------------------
-- 8. cotizacion_items
--    Detalle de cada línea de trabajo, repuesto o servicio de una cotización.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizacion_items (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la línea de detalle',
  cotizacion_id   BIGINT NULL
                  COMMENT 'ID de la cotización a la que pertenece (cotizaciones.id)',
  orden           INT NULL
                  COMMENT 'Posición de ordenamiento visual de la línea en el PDF (1, 2, 3...)',
  descripcion     VARCHAR(255) NULL
                  COMMENT 'Descripción clara del trabajo, mano de obra o repuesto',
  cantidad        DECIMAL(12,3) NULL
                  COMMENT 'Cantidad de unidades, horas o servicios cotizados',
  precio_unitario DECIMAL(14,2) NULL
                  COMMENT 'Precio unitario por cada unidad cotizada',
  monto           DECIMAL(14,2) NULL
                  COMMENT 'Importe total de esta línea (cantidad * precio_unitario)',
  created_by      BIGINT NULL
                  COMMENT 'ID del usuario que creó la línea (auditoría)',
  modified_by     BIGINT NULL
                  COMMENT 'ID del usuario que modificó la línea (auditoría)',
  date_created    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de creación de la línea',
  date_modified   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última actualización',
  is_active       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Activa, 0=Eliminada',
  KEY idx_items_cotizacion_orden (cotizacion_id, orden)
) ENGINE=InnoDB COMMENT='Líneas o rubros individuales incluidos en cada cotización';

-- -----------------------------------------------------------------------------
-- 9. abonos
--    Pagos parciales o totales aplicados a una cotización ("tarjeta de saldos").
--    Regla clave: el adelanto inicial también se registra aquí como primer abono.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS abonos (
  id                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único del abono/pago registrado',
  cotizacion_id     BIGINT NULL
                    COMMENT 'ID de la cotización a la que abona este pago (cotizaciones.id)',
  monto             DECIMAL(14,2) NULL
                    COMMENT 'Monto recibido; el backend valida que sea > 0 y <= saldo_pendiente',
  metodo_pago       VARCHAR(20) NULL
                    COMMENT 'Medio de pago: SINPE | EFECTIVO | TRANSFERENCIA | TARJETA | OTRO',
  fecha_pago        DATE NULL
                    COMMENT 'Fecha real en que el cliente realizó el pago (YYYY-MM-DD)',
  referencia        VARCHAR(100) NULL
                    COMMENT 'Número de comprobante, recibo SINPE o referencia bancaria opcional',
  nota              VARCHAR(255) NULL
                    COMMENT 'Observación breve del pago (ej. Adelanto inicial para compra de repuestos)',
  created_by        BIGINT NULL
                    COMMENT 'ID del usuario que registró el abono (auditoría)',
  modified_by       BIGINT NULL
                    COMMENT 'ID del usuario que anuló o editó el abono (auditoría)',
  date_created      DATETIME DEFAULT CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de registro del abono en el sistema',
  date_modified     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de última modificación',
  is_active         TINYINT(1) DEFAULT 1
                    COMMENT 'Borrado lógico: 1=Válido (suma al total_abonado), 0=Anulado',
  KEY idx_abonos_cotizacion_fecha (cotizacion_id, fecha_pago)
) ENGINE=InnoDB COMMENT='Historial cronológico de abonos y adelantos por cotización';

-- -----------------------------------------------------------------------------
-- 10. suscripciones
--     Control del plan comercial de cada técnico (GRATIS con tope mensual vs PRO).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suscripciones (
  id                     BIGINT AUTO_INCREMENT PRIMARY KEY
                         COMMENT 'Identificador único de la suscripción',
  usuario_id             BIGINT NULL
                         COMMENT 'ID del usuario titular de la suscripción (usuarios.id)',
  plan                   VARCHAR(10) NULL
                         COMMENT 'Tipo de plan contratado: GRATIS | PRO',
  limite_documentos_mes  INT NULL
                         COMMENT 'Máximo de cotizaciones activas por mes (ej. 5 en GRATIS; NULL = ilimitado en PRO)',
  fecha_inicio           DATE NULL
                         COMMENT 'Fecha de inicio de vigencia del plan actual',
  fecha_fin              DATE NULL
                         COMMENT 'Fecha de vencimiento del periodo (NULL si no tiene vencimiento programado)',
  estado                 VARCHAR(20) NULL
                         COMMENT 'Estado de la suscripción: ACTIVA | VENCIDA | CANCELADA | PRUEBA',
  referencia_pago        VARCHAR(100) NULL
                         COMMENT 'ID de transacción o referencia manual del cobro del plan Pro',
  created_by             BIGINT NULL
                         COMMENT 'ID del usuario que creó el registro (auditoría)',
  modified_by            BIGINT NULL
                         COMMENT 'ID del usuario que modificó el registro (auditoría)',
  date_created           DATETIME DEFAULT CURRENT_TIMESTAMP
                         COMMENT 'Fecha y hora de creación de la suscripción',
  date_modified          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                         COMMENT 'Fecha y hora de última modificación',
  is_active              TINYINT(1) DEFAULT 1
                         COMMENT 'Borrado lógico: 1=Activa, 0=Histórica/Inactiva',
  KEY idx_suscripciones_usuario_estado (usuario_id, estado)
) ENGINE=InnoDB COMMENT='Planes de suscripción y límites mensuales de generación de documentos';
