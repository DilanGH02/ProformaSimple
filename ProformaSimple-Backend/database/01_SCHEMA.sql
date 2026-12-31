-- =============================================================================
-- SALCOT - Script maestro de estructura de base de datos (MySQL 8+ / TiDB Cloud)
-- =============================================================================
-- Convenciones de arquitectura:
--   * Tablas en español, minúsculas y snake_case (compatible con Linux y TiDB).
--   * Columnas en español, MAYÚSCULAS y UPPER_SNAKE_CASE para distinguirlas
--     claramente de las variables camelCase del código durante depuración.
--   * Restricciones mínimas en SQL:
--       - Únicamente clave primaria (ID BIGINT AUTO_INCREMENT PRIMARY KEY) y
--         valores por defecto en auditoría (DATE_CREATED, DATE_MODIFIED, IS_ACTIVE).
--       - Todas las columnas de negocio aceptan NULL.
--       - Sin llaves foráneas (FOREIGN KEY), sin UNIQUE, sin CHECK y sin ENUM;
--         las relaciones, unicidad y estados se validan en la capa de servicios
--         del backend (NestJS).
--   * Multi-tenant lógico por organización: cada tabla de negocio se aísla por
--     NEGOCIO_ID (conservando USUARIO_ID/CREATED_BY para compatibilidad y auditoría).
--   * Borrado lógico: nada se elimina físicamente; se marca IS_ACTIVE = 0.
--   * Motor InnoDB y codificación utf8mb4 para soportar símbolos de moneda
--     (₡, $, €, Q, S/), acentos y emojis en notas.
--   * Todas las columnas incluyen COMMENT explicando su propósito exacto.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS salcot
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE salcot;

-- -----------------------------------------------------------------------------
-- 1. usuarios
--    Cuentas personales de acceso (dueños, administradores o técnicos invitados).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  ID                    BIGINT AUTO_INCREMENT PRIMARY KEY
                        COMMENT 'Identificador único autoincremental del usuario',
  CORREO                VARCHAR(150) NULL
                        COMMENT 'Correo electrónico de acceso del usuario (único a nivel de backend)',
  NOMBRE                VARCHAR(120) NULL
                        COMMENT 'Nombre completo o alias del usuario para mostrar en el equipo de trabajo',
  CONTRASENA_HASH       VARCHAR(255) NULL
                        COMMENT 'Hash bcrypt de la contraseña; NULL si se registró únicamente con Google OAuth',
  GOOGLE_ID             VARCHAR(100) NULL
                        COMMENT 'Identificador único retornado por Google OAuth',
  ONBOARDING_COMPLETO   TINYINT(1) NULL
                        COMMENT 'Indica si el usuario ya completó la configuración inicial o se unió a un negocio (0=No, 1=Sí)',
  ULTIMO_NEGOCIO_ID     BIGINT NULL
                        COMMENT 'ID del último negocio seleccionado por el usuario (negocios.ID) para abrirlo directo al iniciar sesión',
  ULTIMO_ACCESO         DATETIME NULL
                        COMMENT 'Fecha y hora del último inicio de sesión exitoso',
  TERMINOS_ACEPTADOS_AT DATETIME NULL
                        COMMENT 'Fecha y hora en que el usuario aceptó los Términos de uso y la Política de privacidad',
  TERMINOS_VERSION      VARCHAR(20) NULL
                        COMMENT 'Versión de los Términos de uso y Política de privacidad aceptados (ej. 2026-01)',
  FECHA_ELIMINACION     DATETIME NULL
                        COMMENT 'Fecha y hora en que el usuario solicitó la eliminación definitiva de su cuenta',
  CREATED_BY            BIGINT NULL
                        COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY           BIGINT NULL
                        COMMENT 'ID del usuario que realizó la última modificación (auditoría)',
  DATE_CREATED          DATETIME DEFAULT CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de creación del registro',
  DATE_MODIFIED         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de la última actualización del registro',
  IS_ACTIVE             TINYINT(1) DEFAULT 1
                        COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo/Eliminado',
  KEY idx_usuarios_correo (CORREO),
  KEY idx_usuarios_google (GOOGLE_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Cuentas de acceso personales de dueños, administradores y técnicos';

-- -----------------------------------------------------------------------------
-- 2. recuperaciones_contrasena
--    Tokens temporales para restablecer contraseñas olvidadas.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recuperaciones_contrasena (
  ID              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la solicitud de recuperación',
  USUARIO_ID      BIGINT NULL
                  COMMENT 'ID del usuario (usuarios.ID) que solicitó recuperar su contraseña',
  TOKEN_HASH      VARCHAR(255) NULL
                  COMMENT 'Hash seguro del código/token enviado al correo (nunca se guarda en texto plano)',
  FECHA_EXPIRA    DATETIME NULL
                  COMMENT 'Fecha y hora límite en que vence el código de recuperación',
  USADO           TINYINT(1) NULL
                  COMMENT 'Indica si el código ya fue utilizado para cambiar la contraseña (0=No, 1=Sí)',
  CREATED_BY      BIGINT NULL
                  COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY     BIGINT NULL
                  COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora en que se generó la solicitud',
  DATE_MODIFIED   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Activo, 0=Anulado',
  KEY idx_recup_usuario (USUARIO_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Solicitudes y códigos temporales de recuperación de contraseña';

-- -----------------------------------------------------------------------------
-- 3. plantillas
--    Catálogo maestro de plantillas PDF (globales o privadas a medida por negocio).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plantillas (
  ID              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la plantilla PDF',
  USUARIO_ID      BIGINT NULL
                  COMMENT 'Compatibilidad histórica: NULL = global; con usuarios.ID = dueño original de plantilla privada',
  NEGOCIO_ID      BIGINT NULL
                  COMMENT 'NULL = plantilla global; con negocios.ID = plantilla privada disponible para todo el equipo de ese negocio',
  CODIGO          VARCHAR(40) NULL
                  COMMENT 'Clave técnica del renderizador en el frontend (ej. moderna_profab, clasica_corporativa, proforma_comercial)',
  NOMBRE          VARCHAR(100) NULL
                  COMMENT 'Nombre comercial mostrado en el carrusel de selección (ej. Clásica Corporativa)',
  SUBTITULO       VARCHAR(150) NULL
                  COMMENT 'Descripción breve de una línea debajo del nombre en la tarjeta del carrusel',
  DESCRIPCION     TEXT NULL
                  COMMENT 'Explicación detallada de los bloques que incluye esta plantilla y para qué tipo de negocio es ideal',
  TIER            VARCHAR(10) NULL
                  COMMENT 'Nivel de plan requerido para usarla: GRATIS | PRO',
  COLOR_DEFECTO   VARCHAR(20) NULL
                  COMMENT 'Color hexadecimal nativo de la plantilla (ej. #1f2937)',
  ETIQUETAS       TEXT NULL
                  COMMENT 'Arreglo JSON con etiquetas visuales para el carrusel',
  CONFIG_DEFECTO  TEXT NULL
                  COMMENT 'Objeto JSON con preferencias por defecto de la plantilla',
  ORDEN           INT NULL
                  COMMENT 'Posición de ordenamiento visual en el carrusel (1, 2, 3...)',
  CREATED_BY      BIGINT NULL
                  COMMENT 'ID del usuario que creó la plantilla (auditoría)',
  MODIFIED_BY     BIGINT NULL
                  COMMENT 'ID del usuario que modificó la plantilla (auditoría)',
  DATE_CREATED    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de creación del registro',
  DATE_MODIFIED   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Disponible en catálogo, 0=Desactivada/Oculta',
  KEY idx_plantillas_codigo (CODIGO),
  KEY idx_plantillas_usuario_orden (USUARIO_ID, ORDEN),
  KEY idx_plantillas_negocio_orden (NEGOCIO_ID, ORDEN)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Catálogo escalable de plantillas PDF globales y personalizadas';

-- -----------------------------------------------------------------------------
-- 4. negocios
--    Entidad central del modelo Multi-Tenant (organización, taller o empresa).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS negocios (
  ID                       BIGINT AUTO_INCREMENT PRIMARY KEY
                           COMMENT 'Identificador único del negocio (inquilino / tenant principal)',
  USUARIO_ID               BIGINT NULL
                           COMMENT 'ID del usuario propietario fundador del negocio (usuarios.ID)',
  PLANTILLA_ID             BIGINT NULL
                           COMMENT 'ID de la plantilla PDF fija elegida por el negocio (plantillas.ID)',
  NOMBRE                   VARCHAR(150) NULL
                           COMMENT 'Nombre comercial del taller o negocio (aparece en el encabezado del PDF)',
  RAZON_SOCIAL             VARCHAR(150) NULL
                           COMMENT 'Razón social o nombre legal de la empresa o persona física',
  CEDULA_JURIDICA          VARCHAR(40) NULL
                           COMMENT 'Identificación fiscal del emisor: cédula jurídica, física, DIMEX, RFC, NIT o RUC',
  TELEFONO_WHATSAPP        VARCHAR(25) NULL
                           COMMENT 'Número de teléfono / WhatsApp del negocio (ej. +50688887777)',
  CORREO                   VARCHAR(254) NULL
                           COMMENT 'Correo electrónico comercial mostrado en el encabezado de los documentos',
  DIRECCION                VARCHAR(255) NULL
                           COMMENT 'Dirección física o comercial mostrada en el encabezado de los documentos',
  PAIS                     VARCHAR(2) NULL
                           COMMENT 'Código de país ISO 3166-1 alfa-2 (ej. CR, MX, CO, PE, US, PA)',
  MONEDA                   VARCHAR(3) NULL
                           COMMENT 'Código de moneda ISO 4217 (ej. CRC, USD, MXN, COP, PEN)',
  SIMBOLO_MONEDA           VARCHAR(5) NULL
                           COMMENT 'Símbolo visual de la moneda para mostrar en pantalla y PDF (ej. ₡, $, S/)',
  TERMINO_DOCUMENTO        VARCHAR(20) NULL
                           COMMENT 'Nombre legal/comercial del documento: PROFORMA | COTIZACION | PRESUPUESTO',
  IMPUESTO_NOMBRE          VARCHAR(30) NULL
                           COMMENT 'Etiqueta del impuesto por defecto (ej. IVA, ITBMS, IGV)',
  IMPUESTO_PORCENTAJE      DECIMAL(5,2) NULL
                           COMMENT 'Porcentaje de impuesto por defecto (ej. 13.00 para 13%)',
  APLICA_IMPUESTO_DEFECTO  TINYINT(1) NULL
                           COMMENT 'Define si el interruptor de impuesto inicia activado en nuevas cotizaciones (0=No, 1=Sí)',
  DATOS_PAGO               TEXT NULL
                           COMMENT 'Instrucciones de pago mostradas en el PDF (SINPE Móvil, IBAN, cheque, etc.)',
  LOGO_URL                 MEDIUMTEXT NULL
                           COMMENT 'URL pública en Cloudflare R2 o imagen optimizada del logo del negocio',
  GARANTIA_DEFECTO         TEXT NULL
                           COMMENT 'Texto prellenado de observaciones, condiciones o garantía para nuevas cotizaciones',
  VENDEDOR_DEFECTO         VARCHAR(100) NULL
                           COMMENT 'Nombre, iniciales o código del vendedor / "Preparado por" por defecto',
  NOTA_LEGAL_DEFECTO       TEXT NULL
                           COMMENT 'Cláusula o nota legal destacada al pie del PDF',
  COLOR_PRIMARIO           VARCHAR(20) NULL
                           COMMENT 'Color hexadecimal de acento opcional elegido por el negocio',
  PLANTILLA_CONFIG         TEXT NULL
                           COMMENT 'JSON extensible con preferencias y defaults propios del negocio sobre su plantilla',
  VALIDEZ_DIAS_DEFECTO     INT NULL
                           COMMENT 'Cantidad de días de vigencia por defecto de una cotización (ej. 15)',
  SIGUIENTE_CONSECUTIVO    INT NULL
                           COMMENT 'Próximo número consecutivo de cotización por negocio; bloqueado con FOR UPDATE',
  MODULO_CATALOGO          TINYINT(1) DEFAULT 1
                           COMMENT 'Interruptor visual: 1=Muestra Catálogo y Stock + botón Elegir del catálogo, 0=Oculto',
  MODULO_EQUIPOS_QR        TINYINT(1) DEFAULT 1
                           COMMENT 'Interruptor visual: 1=Muestra pestaña de Control de Equipos QR, 0=Oculto',
  SIGUIENTE_EQUIPO_SEQ     INT DEFAULT 1
                           COMMENT 'Próximo número correlativo por negocio para generar códigos QR limpios (ej. EXT-001)',
  CREATED_BY               BIGINT NULL
                           COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY              BIGINT NULL
                           COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED             DATETIME DEFAULT CURRENT_TIMESTAMP
                           COMMENT 'Fecha y hora de creación del perfil de negocio',
  DATE_MODIFIED            DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                           COMMENT 'Fecha y hora de la última actualización del negocio',
  IS_ACTIVE                TINYINT(1) DEFAULT 1
                           COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo',
  KEY idx_negocios_usuario (USUARIO_ID),
  KEY idx_negocios_plantilla (PLANTILLA_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Perfil comercial, módulos activos y configuración de cada negocio (tenant)';

-- -----------------------------------------------------------------------------
-- 5. clientes
--    Directorio maestro de clientes compartido por el equipo del negocio.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
  ID                  BIGINT AUTO_INCREMENT PRIMARY KEY
                      COMMENT 'Identificador único del cliente',
  NEGOCIO_ID          BIGINT NULL
                      COMMENT 'ID del negocio propietario de este cliente (negocios.ID)',
  USUARIO_ID          BIGINT NULL
                      COMMENT 'ID del usuario que registró originalmente al cliente (compatibilidad/auditoría)',
  NOMBRE              VARCHAR(150) NULL
                      COMMENT 'Nombre completo, contacto o razón social principal del cliente',
  CODIGO_CLIENTE      VARCHAR(50) NULL
                      COMMENT 'Código interno, Id. de cliente o número de cédula del cliente',
  COMPANIA            VARCHAR(150) NULL
                      COMMENT 'Empresa, institución o asociación a la que pertenece el cliente',
  DIRECCION           VARCHAR(255) NULL
                      COMMENT 'Dirección física del cliente para mostrar en "Cotizar para" o lugar de entrega',
  CIUDAD              VARCHAR(100) NULL
                      COMMENT 'Ciudad, cantón o provincia del cliente',
  CORREO              VARCHAR(254) NULL
                      COMMENT 'Correo electrónico del cliente',
  TELEFONO_WHATSAPP   VARCHAR(25) NULL
                      COMMENT 'Número de WhatsApp del cliente para enviarle la proforma o recibo directo',
  CREATED_BY          BIGINT NULL
                      COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY         BIGINT NULL
                      COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED        DATETIME DEFAULT CURRENT_TIMESTAMP
                      COMMENT 'Fecha y hora en que se registró el cliente',
  DATE_MODIFIED       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                      COMMENT 'Fecha y hora de la última edición del cliente',
  IS_ACTIVE           TINYINT(1) DEFAULT 1
                      COMMENT 'Borrado lógico: 1=Activo, 0=Eliminado',
  KEY idx_clientes_negocio_nombre (NEGOCIO_ID, NOMBRE),
  KEY idx_clientes_usuario_nombre (USUARIO_ID, NOMBRE)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Directorio maestro de clientes frecuentes por negocio';

-- -----------------------------------------------------------------------------
-- 6. cotizaciones
--    Registro central de proformas, estados de cuenta y recibos por negocio.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizaciones (
  ID                    BIGINT AUTO_INCREMENT PRIMARY KEY
                        COMMENT 'Identificador único de la cotización',
  NEGOCIO_ID            BIGINT NULL
                        COMMENT 'ID del negocio emisor de la cotización (negocios.ID); llave multi-tenant',
  USUARIO_ID            BIGINT NULL
                        COMMENT 'ID del usuario/técnico que emitió la cotización (usuarios.ID)',
  CLIENTE_ID            BIGINT NULL
                        COMMENT 'Referencia al cliente maestro guardado en `clientes.ID`',
  PLANTILLA_ID          BIGINT NULL
                        COMMENT 'Snapshot histórico de la plantilla (`plantillas.ID`) con la que se emitió',
  CONSECUTIVO           INT NULL
                        COMMENT 'Número correlativo por negocio (1 se muestra como #0001)',
  CLIENTE_NOMBRE        VARCHAR(150) NULL
                        COMMENT 'Copia histórica rápida del nombre del cliente',
  CLIENTE_TELEFONO      VARCHAR(25) NULL
                        COMMENT 'Copia histórica rápida del WhatsApp del cliente',
  FECHA_EMISION         DATE NULL
                        COMMENT 'Fecha de emisión mostrada en el documento (YYYY-MM-DD)',
  VALIDEZ_DIAS          INT NULL
                        COMMENT 'Cantidad de días de vigencia de la oferta comercial (defecto 15)',
  DESCRIPCION_GENERAL   TEXT NULL
                        COMMENT 'Descripción general, comentarios o instrucciones especiales de la cotización',
  NOTAS_GARANTIA        TEXT NULL
                        COMMENT 'Observaciones, condiciones de trabajo o garantía específica de esta cotización',
  SUBTOTAL              DECIMAL(14,2) NULL
                        COMMENT 'Suma de los montos de todas las líneas activas en cotizacion_items',
  APLICA_IMPUESTO       TINYINT(1) NULL
                        COMMENT 'Indica si esta cotización incluye impuesto (0=No, 1=Sí)',
  IMPUESTO_NOMBRE       VARCHAR(30) NULL
                        COMMENT 'Copia histórica del nombre del impuesto aplicado (ej. IVA)',
  IMPUESTO_PORCENTAJE   DECIMAL(5,2) NULL
                        COMMENT 'Copia histórica del porcentaje de impuesto aplicado (ej. 13.00)',
  MONTO_IMPUESTO        DECIMAL(14,2) NULL
                        COMMENT 'Monto calculado del impuesto (SUBTOTAL * IMPUESTO_PORCENTAJE / 100)',
  OTROS_MONTO           DECIMAL(14,2) NULL
                        COMMENT 'Cargos adicionales opcionales fuera de las líneas (flete, envío, recargos)',
  TOTAL                 DECIMAL(14,2) NULL
                        COMMENT 'Monto total final de la cotización (SUBTOTAL + MONTO_IMPUESTO + OTROS_MONTO)',
  TOTAL_ABONADO         DECIMAL(14,2) NULL
                        COMMENT 'Suma recalculada de los abonos activos (IS_ACTIVE = 1) asociados',
  SALDO_PENDIENTE       DECIMAL(14,2) NULL
                        COMMENT 'Monto restante por cobrar (TOTAL - TOTAL_ABONADO)',
  ESTADO                VARCHAR(20) NULL
                        COMMENT 'Estado comercial: PENDIENTE | APROBADA | RECHAZADA | PAGADA',
  CREATED_BY            BIGINT NULL
                        COMMENT 'ID del usuario que creó la cotización (permite filtrar vista de TECNICO y "Hecha por")',
  MODIFIED_BY           BIGINT NULL
                        COMMENT 'ID del usuario que realizó el último cambio (auditoría)',
  DATE_CREATED          DATETIME DEFAULT CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora exacta de creación (usada para el conteo mensual del plan)',
  DATE_MODIFIED         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE             TINYINT(1) DEFAULT 1
                        COMMENT 'Borrado lógico: 1=Activa, 0=Anulada/Eliminada',
  KEY idx_cotizaciones_negocio_estado (NEGOCIO_ID, ESTADO),
  KEY idx_cotizaciones_negocio_fecha (NEGOCIO_ID, FECHA_EMISION),
  KEY idx_cotizaciones_negocio_consecutivo (NEGOCIO_ID, CONSECUTIVO),
  KEY idx_cotizaciones_negocio_creador (NEGOCIO_ID, CREATED_BY),
  KEY idx_cotizaciones_usuario_estado (USUARIO_ID, ESTADO),
  KEY idx_cotizaciones_usuario_fecha (USUARIO_ID, FECHA_EMISION),
  KEY idx_cotizaciones_usuario_consecutivo (USUARIO_ID, CONSECUTIVO),
  KEY idx_cotizaciones_plantilla (PLANTILLA_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Registro central de proformas, estados de cuenta y recibos';

-- -----------------------------------------------------------------------------
-- 7. cotizacion_metadatos
--    Tabla satélite 1 a 1 con `cotizaciones` para metadatos de plantilla y cliente.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizacion_metadatos (
  ID                 BIGINT AUTO_INCREMENT PRIMARY KEY
                     COMMENT 'Identificador único del registro de metadatos',
  NEGOCIO_ID         BIGINT NULL
                     COMMENT 'ID del negocio propietario (negocios.ID) para aislamiento directo multi-tenant',
  COTIZACION_ID      BIGINT NULL
                     COMMENT 'ID de la cotización asociada (`cotizaciones.ID`, relación 1 a 1)',
  PLANTILLA_CODIGO   VARCHAR(40) NULL
                     COMMENT 'Snapshot del código técnico de plantilla al emitir',
  CLIENTE_CODIGO     VARCHAR(50) NULL
                     COMMENT 'Snapshot del Id. de cliente o cédula del cliente al momento de emitir',
  CLIENTE_COMPANIA   VARCHAR(150) NULL
                     COMMENT 'Snapshot de la compañía u organización del cliente al momento de emitir',
  CLIENTE_DIRECCION  VARCHAR(255) NULL
                     COMMENT 'Snapshot de la dirección física del cliente al momento de emitir',
  CLIENTE_CIUDAD     VARCHAR(100) NULL
                     COMMENT 'Snapshot de la ciudad o cantón del cliente al momento de emitir',
  CLIENTE_CORREO     VARCHAR(254) NULL
                     COMMENT 'Snapshot del correo electrónico del cliente al momento de emitir',
  VENDEDOR           VARCHAR(100) NULL
                     COMMENT 'Vendedor, responsable o "Preparado por" de esta cotización',
  ORDEN_COMPRA       VARCHAR(80) NULL
                     COMMENT 'Número de orden de compra o referencia interna del cliente',
  MEDIO_ENVIO        VARCHAR(100) NULL
                     COMMENT 'Medio de envío o modalidad de entrega acordada',
  TERMINOS           VARCHAR(150) NULL
                     COMMENT 'Términos o condiciones comerciales específicas',
  NOTA_LEGAL         TEXT NULL
                     COMMENT 'Snapshot de la nota legal destacada al pie del PDF',
  DATOS_EXTRA        TEXT NULL
                     COMMENT 'JSON extensible para campos de futuras plantillas o industrias específicas',
  CREATED_BY         BIGINT NULL
                     COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY        BIGINT NULL
                     COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED       DATETIME DEFAULT CURRENT_TIMESTAMP
                     COMMENT 'Fecha y hora de creación del registro',
  DATE_MODIFIED      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                     COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE          TINYINT(1) DEFAULT 1
                     COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo',
  KEY idx_cot_meta_cotizacion (COTIZACION_ID),
  KEY idx_cot_meta_negocio_cotizacion (NEGOCIO_ID, COTIZACION_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Metadatos comerciales, datos de plantilla y snapshot extendido del cliente por cotización';

-- -----------------------------------------------------------------------------
-- 8. cotizacion_items
--    Detalle de cada línea de producto, servicio o equipo QR en una cotización.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizacion_items (
  ID                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único de la línea de detalle',
  NEGOCIO_ID        BIGINT NULL
                    COMMENT 'ID del negocio propietario (negocios.ID) para aislamiento directo multi-tenant',
  COTIZACION_ID     BIGINT NULL
                    COMMENT 'ID de la cotización a la que pertenece (cotizaciones.ID)',
  CATALOGO_ITEM_ID  BIGINT NULL
                    COMMENT 'Referencia opcional al producto o servicio del catálogo (catalogo_items.ID)',
  EQUIPO_ID         BIGINT NULL
                    COMMENT 'Referencia opcional a la unidad QR (equipos.ID) vinculada a esta línea',
  ORDEN             INT NULL
                    COMMENT 'Posición de ordenamiento visual de la línea en el PDF (1, 2, 3...)',
  DESCRIPCION       VARCHAR(255) NULL
                    COMMENT 'Descripción clara del trabajo, mano de obra, producto o repuesto',
  UNIDAD            VARCHAR(30) NULL
                    COMMENT 'Unidad de medida opcional de la línea (ej. unidad, servicio, hora, m2, m3)',
  CANTIDAD          DECIMAL(12,3) NULL
                    COMMENT 'Cantidad de unidades, horas o servicios cotizados',
  PRECIO_UNITARIO   DECIMAL(14,2) NULL
                    COMMENT 'Precio unitario por cada unidad cotizada',
  MONTO             DECIMAL(14,2) NULL
                    COMMENT 'Importe total de esta línea (CANTIDAD * PRECIO_UNITARIO)',
  CREATED_BY        BIGINT NULL
                    COMMENT 'ID del usuario que creó la línea (auditoría)',
  MODIFIED_BY       BIGINT NULL
                    COMMENT 'ID del usuario que modificó la línea (auditoría)',
  DATE_CREATED      DATETIME DEFAULT CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de creación de la línea',
  DATE_MODIFIED     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de última actualización',
  IS_ACTIVE         TINYINT(1) DEFAULT 1
                    COMMENT 'Borrado lógico: 1=Activa, 0=Eliminada',
  KEY idx_items_cotizacion_orden (COTIZACION_ID, ORDEN),
  KEY idx_items_negocio_cotizacion (NEGOCIO_ID, COTIZACION_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Líneas o rubros individuales incluidos en cada cotización';

-- -----------------------------------------------------------------------------
-- 9. abonos
--    Pagos parciales o totales aplicados a una cotización ("tarjeta de saldos").
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS abonos (
  ID                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único del abono/pago registrado',
  NEGOCIO_ID        BIGINT NULL
                    COMMENT 'ID del negocio propietario del cobro/abono (negocios.ID)',
  COTIZACION_ID     BIGINT NULL
                    COMMENT 'ID de la cotización a la que abona este pago (cotizaciones.ID)',
  MONTO             DECIMAL(14,2) NULL
                    COMMENT 'Monto recibido; el backend valida que sea > 0 y <= SALDO_PENDIENTE',
  METODO_PAGO       VARCHAR(20) NULL
                    COMMENT 'Medio de pago: SINPE | EFECTIVO | TRANSFERENCIA | TARJETA | OTRO',
  FECHA_PAGO        DATE NULL
                    COMMENT 'Fecha real en que el cliente realizó el pago (YYYY-MM-DD)',
  REFERENCIA        VARCHAR(100) NULL
                    COMMENT 'Número de comprobante, recibo SINPE o referencia bancaria opcional',
  NOTA              VARCHAR(255) NULL
                    COMMENT 'Observación breve del pago',
  CREATED_BY        BIGINT NULL
                    COMMENT 'ID del usuario que registró el abono (auditoría)',
  MODIFIED_BY       BIGINT NULL
                    COMMENT 'ID del usuario que anuló o editó el abono (auditoría)',
  DATE_CREATED      DATETIME DEFAULT CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de registro del abono en el sistema',
  DATE_MODIFIED     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE         TINYINT(1) DEFAULT 1
                    COMMENT 'Borrado lógico: 1=Válido (suma al TOTAL_ABONADO), 0=Anulado',
  KEY idx_abonos_cotizacion_fecha (COTIZACION_ID, FECHA_PAGO),
  KEY idx_abonos_negocio_cotizacion (NEGOCIO_ID, COTIZACION_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Historial cronológico de abonos y adelantos por cotización';

-- -----------------------------------------------------------------------------
-- 10. suscripciones
--     Control del plan comercial de cada negocio (GRATIS vs PRO).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suscripciones (
  ID                     BIGINT AUTO_INCREMENT PRIMARY KEY
                         COMMENT 'Identificador único de la suscripción',
  NEGOCIO_ID             BIGINT NULL
                         COMMENT 'ID del negocio cubierto por esta suscripción (negocios.ID)',
  USUARIO_ID             BIGINT NULL
                         COMMENT 'ID del usuario titular de la suscripción (usuarios.ID)',
  PLAN                   VARCHAR(10) NULL
                         COMMENT 'Tipo de plan contratado: GRATIS | PRO',
  LIMITE_DOCUMENTOS_MES  INT NULL
                         COMMENT 'Máximo de cotizaciones activas por mes (ej. 5 en GRATIS; NULL = ilimitado en PRO)',
  LIMITE_MIEMBROS        INT NULL
                         COMMENT 'Máximo de miembros activos permitidos en el negocio (ej. 1 en GRATIS; configurable en PRO)',
  FECHA_INICIO           DATE NULL
                         COMMENT 'Fecha de inicio de vigencia del plan actual',
  FECHA_FIN              DATE NULL
                         COMMENT 'Fecha de vencimiento del periodo (NULL si no tiene vencimiento programado)',
  ESTADO                 VARCHAR(20) NULL
                         COMMENT 'Estado de la suscripción: ACTIVA | VENCIDA | CANCELADA | PRUEBA',
  REFERENCIA_PAGO        VARCHAR(100) NULL
                         COMMENT 'ID de transacción o referencia manual del cobro del plan Pro',
  CREATED_BY             BIGINT NULL
                         COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY            BIGINT NULL
                         COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED           DATETIME DEFAULT CURRENT_TIMESTAMP
                         COMMENT 'Fecha y hora de creación de la suscripción',
  DATE_MODIFIED          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                         COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE              TINYINT(1) DEFAULT 1
                         COMMENT 'Borrado lógico: 1=Activa, 0=Histórica/Inactiva',
  KEY idx_suscripciones_negocio_estado (NEGOCIO_ID, ESTADO),
  KEY idx_suscripciones_usuario_estado (USUARIO_ID, ESTADO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Planes de suscripción, límites de documentos y miembros por negocio';

-- -----------------------------------------------------------------------------
-- 11. negocio_miembros
--     Usuarios asociados a un negocio con su rol (DUENO, ADMIN, TECNICO, LECTURA).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS negocio_miembros (
  ID               BIGINT AUTO_INCREMENT PRIMARY KEY
                   COMMENT 'Identificador único de la membresía del usuario en el negocio',
  NEGOCIO_ID       BIGINT NULL
                   COMMENT 'ID del negocio al que pertenece el miembro (negocios.ID)',
  USUARIO_ID       BIGINT NULL
                   COMMENT 'ID del usuario miembro (usuarios.ID)',
  ROL              VARCHAR(20) NULL
                   COMMENT 'Rol dentro del negocio: DUENO | ADMIN | TECNICO | LECTURA',
  NOMBRE_MOSTRADO  VARCHAR(120) NULL
                   COMMENT 'Nombre visible del miembro en este negocio (para "Hecha por" y bitácoras QR)',
  ESTADO           VARCHAR(20) NULL
                   COMMENT 'Estado de acceso al negocio: ACTIVO | SUSPENDIDO',
  INVITADO_POR     BIGINT NULL
                   COMMENT 'ID del usuario (usuarios.ID) que envió la invitación; NULL si es el dueño fundador',
  FECHA_UNION      DATETIME DEFAULT CURRENT_TIMESTAMP
                   COMMENT 'Fecha y hora en que el miembro se unió al negocio',
  CREATED_BY       BIGINT NULL
                   COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY      BIGINT NULL
                   COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED     DATETIME DEFAULT CURRENT_TIMESTAMP
                   COMMENT 'Fecha y hora de creación del registro',
  DATE_MODIFIED    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                   COMMENT 'Fecha y hora de última modificación del registro',
  IS_ACTIVE        TINYINT(1) DEFAULT 1
                   COMMENT 'Borrado lógico: 1=Miembro activo en historial, 0=Removido del equipo',
  KEY idx_miembros_negocio_estado (NEGOCIO_ID, ESTADO),
  KEY idx_miembros_usuario_estado (USUARIO_ID, ESTADO),
  KEY idx_miembros_negocio_usuario (NEGOCIO_ID, USUARIO_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Miembros asociados a cada negocio y sus permisos por rol';

-- -----------------------------------------------------------------------------
-- 12. negocio_invitaciones
--     Invitaciones por código corto + enlace para incorporar personal al negocio.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS negocio_invitaciones (
  ID                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único de la invitación',
  NEGOCIO_ID        BIGINT NULL
                    COMMENT 'ID del negocio que invita (negocios.ID)',
  CORREO            VARCHAR(150) NULL
                    COMMENT 'Correo destinatario opcional (NULL permite compartir el código por WhatsApp)',
  ROL               VARCHAR(20) NULL
                    COMMENT 'Rol que se asignará al aceptar: ADMIN | TECNICO | LECTURA',
  CODIGO            VARCHAR(20) NULL
                    COMMENT 'Código corto legible para ingresar en la app móvil (ej. 84K-29P)',
  TOKEN_HASH        VARCHAR(255) NULL
                    COMMENT 'Hash seguro del token largo usado en el enlace web (/invitacion/:token)',
  FECHA_EXPIRA      DATETIME NULL
                    COMMENT 'Fecha y hora límite para aceptar la invitación (por defecto +7 días)',
  ESTADO            VARCHAR(20) NULL
                    COMMENT 'Estado de la invitación: PENDIENTE | ACEPTADA | REVOCADA | VENCIDA',
  INVITADO_POR      BIGINT NULL
                    COMMENT 'ID del usuario (usuarios.ID) que generó la invitación',
  ACEPTADO_POR      BIGINT NULL
                    COMMENT 'ID del usuario (usuarios.ID) que canjeó y aceptó la invitación',
  FECHA_ACEPTACION  DATETIME NULL
                    COMMENT 'Fecha y hora exacta en que fue aceptada la invitación',
  CREATED_BY        BIGINT NULL
                    COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY       BIGINT NULL
                    COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED      DATETIME DEFAULT CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de creación de la invitación',
  DATE_MODIFIED     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE         TINYINT(1) DEFAULT 1
                    COMMENT 'Borrado lógico: 1=Activa, 0=Anulada',
  KEY idx_invitaciones_negocio_estado (NEGOCIO_ID, ESTADO),
  KEY idx_invitaciones_codigo (CODIGO),
  KEY idx_invitaciones_correo (CORREO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Invitaciones pendientes e históricas para unir miembros a un negocio';

-- -----------------------------------------------------------------------------
-- 13. catalogo_items
--     Catálogo unificado de Productos (con stock) y Servicios (sin stock).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS catalogo_items (
  ID              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único del producto o servicio en el catálogo',
  NEGOCIO_ID      BIGINT NULL
                  COMMENT 'ID del negocio propietario de este ítem (negocios.ID)',
  TIPO            VARCHAR(20) NULL
                  COMMENT 'Naturaleza del ítem: PRODUCTO | SERVICIO',
  SKU             VARCHAR(50) NULL
                  COMMENT 'Código interno, SKU o referencia del ítem (ej. PRD-001, SERV-001)',
  CATEGORIA       VARCHAR(100) NULL
                  COMMENT 'Categoría comercial libre para agrupar y filtrar (ej. Extintores, Mantenimiento)',
  NOMBRE          VARCHAR(180) NULL
                  COMMENT 'Nombre comercial del producto o servicio (se copia a la línea al cotizar)',
  DESCRIPCION     TEXT NULL
                  COMMENT 'Descripción extendida o especificaciones opcionales del producto o servicio',
  UNIDAD          VARCHAR(30) NULL
                  COMMENT 'Unidad de medida: unidad | servicio | hora | visita | m2 | m3 | ml | kg | caja',
  PRECIO_VENTA    DECIMAL(14,2) NULL
                  COMMENT 'Precio unitario de venta o tarifa sugerida al cotizar',
  COSTO           DECIMAL(14,2) NULL
                  COMMENT 'Costo unitario de compra o ejecución (opcional, para calcular margen interno)',
  CONTROLA_STOCK  TINYINT(1) NULL
                  COMMENT 'Define si lleva control de existencias: 1=Sí (productos en bodega), 0=No (servicios)',
  STOCK_ACTUAL    DECIMAL(12,3) NULL
                  COMMENT 'Cantidad actual disponible en inventario (NULL cuando CONTROLA_STOCK = 0)',
  STOCK_MINIMO    DECIMAL(12,3) NULL
                  COMMENT 'Umbral mínimo para disparar alerta de Stock bajo (NULL cuando CONTROLA_STOCK = 0)',
  UBICACION       VARCHAR(150) NULL
                  COMMENT 'Ubicación física en bodega, estante o sucursal (opcional)',
  NOTAS           TEXT NULL
                  COMMENT 'Observaciones internas del ítem',
  CREATED_BY      BIGINT NULL
                  COMMENT 'ID del usuario que creó el ítem (auditoría)',
  MODIFIED_BY     BIGINT NULL
                  COMMENT 'ID del usuario que modificó el ítem por última vez (auditoría)',
  DATE_CREATED    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de creación del ítem',
  DATE_MODIFIED   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Activo en catálogo, 0=Archivado/Eliminado',
  KEY idx_catalogo_negocio_tipo (NEGOCIO_ID, TIPO),
  KEY idx_catalogo_negocio_sku (NEGOCIO_ID, SKU),
  KEY idx_catalogo_negocio_nombre (NEGOCIO_ID, NOMBRE)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Catálogo maestro unificado de productos con stock y servicios por negocio';

-- -----------------------------------------------------------------------------
-- 14. inventario_movimientos
--     Historial auditable (kardex) de entradas, salidas y ajustes de stock.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventario_movimientos (
  ID                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único del movimiento de inventario',
  NEGOCIO_ID        BIGINT NULL
                    COMMENT 'ID del negocio al que pertenece el movimiento (negocios.ID)',
  CATALOGO_ITEM_ID  BIGINT NULL
                    COMMENT 'ID del producto afectado (catalogo_items.ID)',
  COTIZACION_ID     BIGINT NULL
                    COMMENT 'ID de la cotización relacionada si la salida provino de una venta (cotizaciones.ID)',
  TIPO              VARCHAR(20) NULL
                    COMMENT 'Tipo de movimiento: ENTRADA | SALIDA | AJUSTE',
  CANTIDAD          DECIMAL(12,3) NULL
                    COMMENT 'Cantidad movida (siempre positiva; TIPO define si suma, resta o ajusta)',
  STOCK_ANTERIOR    DECIMAL(12,3) NULL
                    COMMENT 'Existencia registrada justo antes del movimiento',
  STOCK_RESULTANTE  DECIMAL(12,3) NULL
                    COMMENT 'Existencia final resultante después del movimiento',
  MOTIVO            VARCHAR(100) NULL
                    COMMENT 'Motivo comercial (ej. Compra a proveedor, Venta / entrega, Ajuste de conteo)',
  NOTA              VARCHAR(255) NULL
                    COMMENT 'Detalle u observación opcional del movimiento',
  FECHA_MOVIMIENTO  DATE NULL
                    COMMENT 'Fecha efectiva del movimiento (YYYY-MM-DD)',
  CREATED_BY        BIGINT NULL
                    COMMENT 'ID del usuario que registró el movimiento (auditoría)',
  MODIFIED_BY       BIGINT NULL
                    COMMENT 'ID del usuario que modificó el registro (auditoría)',
  DATE_CREATED      DATETIME DEFAULT CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora exacta del registro',
  DATE_MODIFIED     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE         TINYINT(1) DEFAULT 1
                    COMMENT 'Borrado lógico: 1=Válido, 0=Anulado',
  KEY idx_inv_mov_negocio_item (NEGOCIO_ID, CATALOGO_ITEM_ID),
  KEY idx_inv_mov_negocio_fecha (NEGOCIO_ID, FECHA_MOVIMIENTO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Historial auditable de entradas, salidas y ajustes de stock';

-- -----------------------------------------------------------------------------
-- 15. equipos
--     Unidades físicas individuales rastreadas 1 a 1 con etiqueta QR.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipos (
  ID                    BIGINT AUTO_INCREMENT PRIMARY KEY
                        COMMENT 'Identificador único del equipo o activo físico',
  NEGOCIO_ID            BIGINT NULL
                        COMMENT 'ID del negocio que administra este equipo (negocios.ID)',
  CLIENTE_ID            BIGINT NULL
                        COMMENT 'ID del cliente asociado en el directorio (clientes.ID)',
  CATALOGO_ITEM_ID      BIGINT NULL
                        COMMENT 'Referencia opcional al modelo/producto base en catalogo_items.ID',
  CODIGO_QR             VARCHAR(40) NULL
                        COMMENT 'Código visible impreso en el sticker QR por negocio (ej. EXT-001, AC-002)',
  PUBLIC_TOKEN          VARCHAR(40) NULL
                        COMMENT 'Token público único e impredecible para la ficha web escaneable (/q/:token)',
  CATEGORIA             VARCHAR(60) NULL
                        COMMENT 'Categoría operativa del activo (libre o común: Extintor, Aire, Cómputo, Maquinaria, etc.)',
  NOMBRE                VARCHAR(180) NULL
                        COMMENT 'Nombre descriptivo de la unidad (ej. Extintor PQS ABC 10 lb)',
  MARCA                 VARCHAR(100) NULL
                        COMMENT 'Marca o fabricante del equipo',
  SERIE                 VARCHAR(100) NULL
                        COMMENT 'Número de serie único de fábrica del equipo',
  NUMERO_PLACA          VARCHAR(60) NULL
                        COMMENT 'Número de placa o código de activo interno/cliente (opcional)',
  FECHA_FABRICACION     DATE NULL
                        COMMENT 'Fecha de fabricación del equipo o cilindro (opcional, YYYY-MM-DD)',
  CAPACIDAD             VARCHAR(100) NULL
                        COMMENT 'Capacidad o especificación clave (ej. 10 lb · PQS, 18000 BTU, 5000W)',
  PROPIEDAD             VARCHAR(30) NULL
                        COMMENT 'Titularidad de la unidad: CLIENTE | PROPIO',
  ESTADO_OPERATIVO      VARCHAR(30) NULL
                        COMMENT 'Ubicación/estado actual: EN_BODEGA | EN_CLIENTE | EN_PRESTAMO | EN_TALLER | BAJA',
  CLIENTE_NOMBRE        VARCHAR(150) NULL
                        COMMENT 'Nombre del cliente actual (snapshot rápido para etiquetas y vista pública)',
  CLIENTE_TELEFONO      VARCHAR(25) NULL
                        COMMENT 'WhatsApp/teléfono del cliente asociado a la unidad',
  UBICACION             VARCHAR(180) NULL
                        COMMENT 'Ubicación específica donde está colocado el equipo',
  CONTROLA_VENCIMIENTO  TINYINT(1) NULL
                        COMMENT 'Indica si maneja fechas de vencimiento/revisión periódica (1=Sí, 0=No)',
  ULTIMA_REVISION       DATE NULL
                        COMMENT 'Fecha del último mantenimiento, recarga o revisión realizada (YYYY-MM-DD)',
  PROXIMO_VENCIMIENTO   DATE NULL
                        COMMENT 'Fecha del próximo mantenimiento, vencimiento o devolución programada',
  PROXIMA_ACCION        VARCHAR(120) NULL
                        COMMENT 'Descripción de lo que corresponde hacer en la próxima fecha (ej. Recarga anual)',
  PRUEBA_HIDROSTATICA   DATE NULL
                        COMMENT 'Fecha de próxima prueba hidrostática o certificación mayor (opcional)',
  DATOS_EXTRA           TEXT NULL
                        COMMENT 'JSON extensible para atributos técnicos adicionales según el giro del negocio',
  NOTAS                 TEXT NULL
                        COMMENT 'Observaciones técnicas permanentes de la unidad',
  CREATED_BY            BIGINT NULL
                        COMMENT 'ID del usuario que dio de alta la unidad (auditoría)',
  MODIFIED_BY           BIGINT NULL
                        COMMENT 'ID del usuario que actualizó la unidad por última vez (auditoría)',
  DATE_CREATED          DATETIME DEFAULT CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de registro de la unidad',
  DATE_MODIFIED         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE             TINYINT(1) DEFAULT 1
                        COMMENT 'Borrado lógico: 1=Activo, 0=Eliminado',
  KEY idx_equipos_negocio_estado (NEGOCIO_ID, ESTADO_OPERATIVO),
  KEY idx_equipos_negocio_codigo (NEGOCIO_ID, CODIGO_QR),
  KEY idx_equipos_negocio_vencimiento (NEGOCIO_ID, PROXIMO_VENCIMIENTO),
  KEY idx_equipos_public_token (PUBLIC_TOKEN)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Unidades individuales rastreadas 1 a 1 mediante etiquetas QR';

-- -----------------------------------------------------------------------------
-- 16. equipo_historial
--     Bitácora cronológica de mantenimientos, recargas y movimientos por equipo QR.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipo_historial (
  ID                             BIGINT AUTO_INCREMENT PRIMARY KEY
                                 COMMENT 'Identificador único del evento en la bitácora del equipo',
  NEGOCIO_ID                     BIGINT NULL
                                 COMMENT 'ID del negocio propietario del registro (negocios.ID)',
  EQUIPO_ID                      BIGINT NULL
                                 COMMENT 'ID del equipo al que pertenece este evento (equipos.ID)',
  COTIZACION_ID                  BIGINT NULL
                                 COMMENT 'ID de la cotización vinculada si se cotizó el servicio (opcional)',
  TIPO_EVENTO                    VARCHAR(80) NULL
                                 COMMENT 'Tipo de intervención (ej. Recarga anual, Mantenimiento preventivo)',
  ESTADO_OPERATIVO_ANTERIOR      VARCHAR(30) NULL
                                 COMMENT 'Estado operativo que tenía la unidad antes del evento',
  ESTADO_OPERATIVO_RESULTANTE    VARCHAR(30) NULL
                                 COMMENT 'Nuevo estado operativo en que quedó la unidad tras el evento',
  CLIENTE_NOMBRE_RESULTANTE      VARCHAR(150) NULL
                                 COMMENT 'Cliente asociado al momento del evento',
  UBICACION_RESULTANTE           VARCHAR(180) NULL
                                 COMMENT 'Ubicación registrada tras el evento',
  FECHA_EVENTO                   DATE NULL
                                 COMMENT 'Fecha en que se efectuó la revisión o movimiento (YYYY-MM-DD)',
  PROXIMO_VENCIMIENTO_RESULTANTE DATE NULL
                                 COMMENT 'Nueva fecha de próximo vencimiento establecida en esta intervención',
  TECNICO_NOMBRE                 VARCHAR(120) NULL
                                 COMMENT 'Nombre del técnico que realizó el trabajo',
  NOTA                           TEXT NULL
                                 COMMENT 'Detalle técnico del trabajo realizado o repuestos cambiados',
  CREATED_BY                     BIGINT NULL
                                 COMMENT 'ID del usuario (usuarios.ID) que registró el evento en la app',
  MODIFIED_BY                    BIGINT NULL
                                 COMMENT 'ID del usuario que editó el evento (auditoría)',
  DATE_CREATED                   DATETIME DEFAULT CURRENT_TIMESTAMP
                                 COMMENT 'Fecha y hora exacta de creación del registro',
  DATE_MODIFIED                  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                                 COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE                      TINYINT(1) DEFAULT 1
                                 COMMENT 'Borrado lógico: 1=Visible en historial, 0=Anulado',
  KEY idx_eq_hist_equipo_fecha (EQUIPO_ID, FECHA_EVENTO),
  KEY idx_eq_hist_negocio_fecha (NEGOCIO_ID, FECHA_EVENTO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Bitácora auditable de recargas, mantenimientos y préstamos por equipo QR';

-- -----------------------------------------------------------------------------
-- 17. secuencias
--     Control persistente de IDs consecutivos 1..N sin saltos para TiDB Serverless.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS secuencias (
  TABLA         VARCHAR(64) NOT NULL PRIMARY KEY
                COMMENT 'Nombre físico de la tabla cuyo ID consecutivo se controla',
  ULTIMO_ID     BIGINT NOT NULL DEFAULT 0
                COMMENT 'Último ID asignado de forma persistente en disco',
  DATE_MODIFIED DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                COMMENT 'Fecha y hora de la última asignación de ID'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Control provisional de secuencias 1..N sin saltos para TiDB Serverless';
