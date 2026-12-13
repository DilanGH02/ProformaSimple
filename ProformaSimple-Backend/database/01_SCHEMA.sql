-- =============================================================================
-- SALCOT - Script de estructura de base de datos (MySQL 8+ / TiDB Cloud)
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
--   * Multi-tenant lógico: cada tabla de negocio se aísla por USUARIO_ID.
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
--    Cuentas de técnicos independientes o talleres que usan Salcot.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  ID                   BIGINT AUTO_INCREMENT PRIMARY KEY
                       COMMENT 'Identificador único autoincremental del usuario',
  CORREO               VARCHAR(150) NULL
                       COMMENT 'Correo electrónico de acceso del técnico (único a nivel de backend)',
  CONTRASENA_HASH      VARCHAR(255) NULL
                       COMMENT 'Hash bcrypt de la contraseña; NULL si se registró únicamente con Google OAuth',
  GOOGLE_ID            VARCHAR(100) NULL
                       COMMENT 'Identificador único retornado por Google OAuth (preparado para fase 2)',
  ONBOARDING_COMPLETO  TINYINT(1) NULL
                       COMMENT 'Indica si el técnico ya completó la configuración inicial del negocio (0=No, 1=Sí)',
  ULTIMO_ACCESO        DATETIME NULL
                       COMMENT 'Fecha y hora del último inicio de sesión exitoso',
  TERMINOS_ACEPTADOS_AT DATETIME NULL
                       COMMENT 'Fecha y hora en que el usuario aceptó los Términos de uso y la Política de privacidad',
  TERMINOS_VERSION     VARCHAR(20) NULL
                       COMMENT 'Versión de los Términos de uso y Política de privacidad aceptados (ej. 2026-01)',
  FECHA_ELIMINACION    DATETIME NULL
                       COMMENT 'Fecha y hora en que el usuario solicitó la eliminación definitiva de su cuenta',
  CREATED_BY           BIGINT NULL
                       COMMENT 'ID del usuario que creó el registro (auditoría)',
  MODIFIED_BY          BIGINT NULL
                       COMMENT 'ID del usuario que realizó la última modificación (auditoría)',
  DATE_CREATED         DATETIME DEFAULT CURRENT_TIMESTAMP
                       COMMENT 'Fecha y hora de creación del registro',
  DATE_MODIFIED        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                       COMMENT 'Fecha y hora de la última actualización del registro',
  IS_ACTIVE            TINYINT(1) DEFAULT 1
                       COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo/Eliminado',
  KEY idx_usuarios_correo (CORREO),
  KEY idx_usuarios_google (GOOGLE_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Cuentas de acceso de los técnicos y talleres independientes';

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
                  COMMENT 'Hash seguro del token enviado al correo (nunca se guarda en texto plano)',
  FECHA_EXPIRA    DATETIME NULL
                  COMMENT 'Fecha y hora límite en que vence el token de recuperación',
  USADO           TINYINT(1) NULL
                  COMMENT 'Indica si el token ya fue utilizado para cambiar la contraseña (0=No, 1=Sí)',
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
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Solicitudes y tokens temporales de recuperación de contraseña';

-- -----------------------------------------------------------------------------
-- 3. plantillas
--    Catálogo maestro de plantillas PDF (globales o privadas a medida por usuario).
--    Permite escalar a decenas de plantillas, controlar acceso GRATIS vs PRO
--    desde BD y ofrecer plantillas exclusivas para un negocio específico.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plantillas (
  ID              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la plantilla PDF',
  USUARIO_ID      BIGINT NULL
                  COMMENT 'NULL = plantilla global disponible para todos; con usuarios.ID = plantilla privada hecha a medida solo para ese negocio',
  CODIGO          VARCHAR(40) NULL
                  COMMENT 'Clave técnica del renderizador en el frontend (ej. moderna_profab, clasica_corporativa, proforma_comercial)',
  NOMBRE          VARCHAR(100) NULL
                  COMMENT 'Nombre comercial mostrado en el carrusel de selección (ej. Clásica Corporativa)',
  SUBTITULO       VARCHAR(150) NULL
                  COMMENT 'Descripción breve de una línea debajo del nombre en la tarjeta del carrusel',
  DESCRIPCION     TEXT NULL
                  COMMENT 'Explicación detallada de los bloques que incluye esta plantilla y para qué tipo de negocio es ideal',
  TIER            VARCHAR(10) NULL
                  COMMENT 'Nivel de plan requerido para usarla: GRATIS | PRO (permite activar plantillas Pro sin cambiar código)',
  COLOR_DEFECTO   VARCHAR(20) NULL
                  COMMENT 'Color hexadecimal nativo de la plantilla (ej. #1f2937)',
  ETIQUETAS       TEXT NULL
                  COMMENT 'Arreglo JSON con etiquetas visuales para el carrusel (ej. ["Empresas","Licitaciones","Cédula jurídica"])',
  CONFIG_DEFECTO  TEXT NULL
                  COMMENT 'Objeto JSON con preferencias por defecto de la plantilla (ej. {"mostrarPrecioUnitario":true,"ordenCompraDefecto":"No hay"})',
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
  KEY idx_plantillas_usuario_orden (USUARIO_ID, ORDEN)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Catálogo escalable de plantillas PDF globales y personalizadas';

-- -----------------------------------------------------------------------------
-- 4. negocios
--    Perfil comercial del técnico o taller (relación 1 a 1 con usuarios en MVP).
--    Almacena datos del encabezado, moneda, impuestos, consecutivo y plantilla fija.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS negocios (
  ID                       BIGINT AUTO_INCREMENT PRIMARY KEY
                           COMMENT 'Identificador único del perfil de negocio',
  USUARIO_ID               BIGINT NULL
                           COMMENT 'ID del técnico propietario (usuarios.ID); relación 1 a 1 en MVP',
  PLANTILLA_ID             BIGINT NULL
                           COMMENT 'ID de la plantilla PDF fija elegida por el negocio (plantillas.ID). Las nuevas cotizaciones heredan esta plantilla',
  NOMBRE                   VARCHAR(150) NULL
                           COMMENT 'Nombre comercial del taller o del técnico (aparece en el encabezado del PDF)',
  RAZON_SOCIAL             VARCHAR(150) NULL
                           COMMENT 'Razón social o nombre legal de la empresa o persona física (ej. Mi Empresa S.R.L.). Aparece en encabezados formales y bloque de pago',
  CEDULA_JURIDICA          VARCHAR(40) NULL
                           COMMENT 'Identificación fiscal del emisor: cédula jurídica, cédula física, DIMEX, RFC, NIT o RUC (ej. 3-101-000000)',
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
                           COMMENT 'Instrucciones de pago mostradas en el PDF (SINPE Móvil, IBAN, cheque a nombre de..., Nequi, CLABE, etc.)',
  LOGO_URL                 MEDIUMTEXT NULL
                           COMMENT 'URL pública en Cloudflare R2 o imagen optimizada del logo del negocio; NULL usa encabezado tipográfico',
  GARANTIA_DEFECTO         TEXT NULL
                           COMMENT 'Texto prellenado de observaciones, condiciones o garantía para nuevas cotizaciones',
  VENDEDOR_DEFECTO         VARCHAR(100) NULL
                           COMMENT 'Nombre, iniciales o código del vendedor / "Preparado por" por defecto. Se prellena solo en nuevas cotizaciones',
  NOTA_LEGAL_DEFECTO       TEXT NULL
                           COMMENT 'Cláusula o nota legal destacada al pie del PDF (ej. disponibilidad en bodega, condiciones de crédito)',
  COLOR_PRIMARIO           VARCHAR(20) NULL
                           COMMENT 'Color hexadecimal de acento opcional elegido por el negocio (ej. #1f2937, #1e3a8a). NULL usa plantillas.COLOR_DEFECTO',
  PLANTILLA_CONFIG         TEXT NULL
                           COMMENT 'JSON extensible con preferencias y defaults propios del negocio sobre su plantilla (ej. ordenCompraDefecto, medioEnvioDefecto, terminosDefecto, tiempoEntregaDefecto, lugarEntregaDefecto, mostrarPrecioUnitario)',
  VALIDEZ_DIAS_DEFECTO     INT NULL
                           COMMENT 'Cantidad de días de vigencia por defecto de una cotización (ej. 15)',
  SIGUIENTE_CONSECUTIVO    INT NULL
                           COMMENT 'Próximo número consecutivo a asignar; se bloquea con SELECT ... FOR UPDATE al crear',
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
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Perfil comercial y configuración por defecto de cada técnico o empresa';

-- -----------------------------------------------------------------------------
-- 5. clientes
--    Directorio maestro de clientes reutilizables por cada negocio (multi-tenant).
--    Al seleccionar un cliente al cotizar, todos estos campos se autocompletan.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
  ID                  BIGINT AUTO_INCREMENT PRIMARY KEY
                      COMMENT 'Identificador único del cliente',
  USUARIO_ID          BIGINT NULL
                      COMMENT 'ID del técnico dueño de este cliente (usuarios.ID)',
  NOMBRE              VARCHAR(150) NULL
                      COMMENT 'Nombre completo, contacto o razón social principal del cliente',
  CODIGO_CLIENTE      VARCHAR(50) NULL
                      COMMENT 'Código interno, Id. de cliente o número de cédula del cliente (ej. CLI-042 o 3-002-123456)',
  COMPANIA            VARCHAR(150) NULL
                      COMMENT 'Empresa, institución o asociación a la que pertenece el cliente',
  DIRECCION           VARCHAR(255) NULL
                      COMMENT 'Dirección física del cliente para mostrar en "Cotizar para" o como lugar de entrega',
  CIUDAD              VARCHAR(100) NULL
                      COMMENT 'Ciudad, cantón o provincia del cliente (ej. San José, Costa Rica)',
  CORREO              VARCHAR(254) NULL
                      COMMENT 'Correo electrónico del cliente para mostrar en proformas formales o facilitar envíos',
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
  KEY idx_clientes_usuario_nombre (USUARIO_ID, NOMBRE)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Directorio maestro de clientes frecuentes reutilizables al cotizar';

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
  ID                    BIGINT AUTO_INCREMENT PRIMARY KEY
                        COMMENT 'Identificador único de la cotización',
  USUARIO_ID            BIGINT NULL
                        COMMENT 'ID del técnico emisor (usuarios.ID); aísla los datos por cuenta',
  CLIENTE_ID            BIGINT NULL
                        COMMENT 'Referencia al cliente maestro guardado en `clientes.ID`',
  PLANTILLA_ID          BIGINT NULL
                        COMMENT 'Snapshot histórico de la plantilla (`plantillas.ID`) con la que se emitió esta cotización',
  CONSECUTIVO           INT NULL
                        COMMENT 'Número correlativo por usuario (1 se muestra como #0001)',
  CLIENTE_NOMBRE        VARCHAR(150) NULL
                        COMMENT 'Copia histórica rápida del nombre del cliente (usada para listado, búsqueda y PDF sin JOIN)',
  CLIENTE_TELEFONO      VARCHAR(25) NULL
                        COMMENT 'Copia histórica rápida del WhatsApp del cliente (usada para envío directo)',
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
                        COMMENT 'Cargos adicionales opcionales fuera de las líneas (ej. flete, envío o recargos); suma al total',
  TOTAL                 DECIMAL(14,2) NULL
                        COMMENT 'Monto total final de la cotización (SUBTOTAL + MONTO_IMPUESTO + OTROS_MONTO)',
  TOTAL_ABONADO         DECIMAL(14,2) NULL
                        COMMENT 'Suma recalculada de los abonos activos (IS_ACTIVE = 1) asociados',
  SALDO_PENDIENTE       DECIMAL(14,2) NULL
                        COMMENT 'Monto restante por cobrar (TOTAL - TOTAL_ABONADO)',
  ESTADO                VARCHAR(20) NULL
                        COMMENT 'Estado comercial: PENDIENTE | APROBADA | RECHAZADA | PAGADA',
  CREATED_BY            BIGINT NULL
                        COMMENT 'ID del usuario que creó la cotización (auditoría)',
  MODIFIED_BY           BIGINT NULL
                        COMMENT 'ID del usuario que realizó el último cambio (auditoría)',
  DATE_CREATED          DATETIME DEFAULT CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora exacta de creación (usada para el conteo mensual del plan)',
  DATE_MODIFIED         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                        COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE             TINYINT(1) DEFAULT 1
                        COMMENT 'Borrado lógico: 1=Activa, 0=Anulada/Eliminada',
  KEY idx_cotizaciones_usuario_estado (USUARIO_ID, ESTADO),
  KEY idx_cotizaciones_usuario_fecha (USUARIO_ID, FECHA_EMISION),
  KEY idx_cotizaciones_usuario_consecutivo (USUARIO_ID, CONSECUTIVO),
  KEY idx_cotizaciones_plantilla (PLANTILLA_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Registro central de proformas, estados de cuenta y recibos';

-- -----------------------------------------------------------------------------
-- 7. cotizacion_metadatos
--    Tabla satélite 1 a 1 con `cotizaciones`.
--    Aísla el snapshot extendido del cliente, los campos comerciales propios de
--    plantillas formales y el JSON extensible (`DATOS_EXTRA`) para que
--    `cotizaciones` se mantenga ligera y ordenada.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizacion_metadatos (
  ID                 BIGINT AUTO_INCREMENT PRIMARY KEY
                     COMMENT 'Identificador único del registro de metadatos',
  COTIZACION_ID      BIGINT NULL
                     COMMENT 'ID de la cotización asociada (`cotizaciones.ID`, relación 1 a 1)',
  PLANTILLA_CODIGO   VARCHAR(40) NULL
                     COMMENT 'Snapshot del código técnico de plantilla al emitir (ej. clasica_corporativa), respaldo inmutable del renderizador',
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
                     COMMENT 'Número de orden de compra o referencia interna del cliente (ej. OC-2026-014 o "No hay")',
  MEDIO_ENVIO        VARCHAR(100) NULL
                     COMMENT 'Medio de envío o modalidad de entrega acordada (ej. Entrega directa, Encomienda)',
  TERMINOS           VARCHAR(150) NULL
                     COMMENT 'Términos o condiciones comerciales específicas (ej. Contado, A convenir, Crédito 30 días)',
  NOTA_LEGAL         TEXT NULL
                     COMMENT 'Snapshot de la nota legal destacada al pie del PDF (ej. disponibilidad en bodega)',
  DATOS_EXTRA        TEXT NULL
                     COMMENT 'JSON extensible para campos de futuras plantillas o industrias específicas (ej. {"tiempoEntrega":"15 días","lugarEntrega":"Donde indique el cliente","placa":"ABC-123"})',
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
  KEY idx_cot_meta_cotizacion (COTIZACION_ID)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Metadatos comerciales, datos de plantilla y snapshot extendido del cliente por cotización';

-- -----------------------------------------------------------------------------
-- 8. cotizacion_items
--    Detalle de cada línea de trabajo, repuesto o servicio de una cotización.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cotizacion_items (
  ID              BIGINT AUTO_INCREMENT PRIMARY KEY
                  COMMENT 'Identificador único de la línea de detalle',
  COTIZACION_ID   BIGINT NULL
                  COMMENT 'ID de la cotización a la que pertenece (cotizaciones.ID)',
  ORDEN           INT NULL
                  COMMENT 'Posición de ordenamiento visual de la línea en el PDF (1, 2, 3...)',
  DESCRIPCION     VARCHAR(255) NULL
                  COMMENT 'Descripción clara del trabajo, mano de obra o repuesto',
  CANTIDAD        DECIMAL(12,3) NULL
                  COMMENT 'Cantidad de unidades, horas o servicios cotizados',
  PRECIO_UNITARIO DECIMAL(14,2) NULL
                  COMMENT 'Precio unitario por cada unidad cotizada',
  MONTO           DECIMAL(14,2) NULL
                  COMMENT 'Importe total de esta línea (CANTIDAD * PRECIO_UNITARIO)',
  CREATED_BY      BIGINT NULL
                  COMMENT 'ID del usuario que creó la línea (auditoría)',
  MODIFIED_BY     BIGINT NULL
                  COMMENT 'ID del usuario que modificó la línea (auditoría)',
  DATE_CREATED    DATETIME DEFAULT CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de creación de la línea',
  DATE_MODIFIED   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  COMMENT 'Fecha y hora de última actualización',
  IS_ACTIVE       TINYINT(1) DEFAULT 1
                  COMMENT 'Borrado lógico: 1=Activa, 0=Eliminada',
  KEY idx_items_cotizacion_orden (COTIZACION_ID, ORDEN)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Líneas o rubros individuales incluidos en cada cotización';

-- -----------------------------------------------------------------------------
-- 9. abonos
--    Pagos parciales o totales aplicados a una cotización ("tarjeta de saldos").
--    Regla clave: el adelanto inicial también se registra aquí como primer abono.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS abonos (
  ID                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único del abono/pago registrado',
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
                    COMMENT 'Observación breve del pago (ej. Adelanto inicial para compra de repuestos)',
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
  KEY idx_abonos_cotizacion_fecha (COTIZACION_ID, FECHA_PAGO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Historial cronológico de abonos y adelantos por cotización';

-- -----------------------------------------------------------------------------
-- 10. suscripciones
--     Control del plan comercial de cada técnico (GRATIS con tope mensual vs PRO).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suscripciones (
  ID                     BIGINT AUTO_INCREMENT PRIMARY KEY
                         COMMENT 'Identificador único de la suscripción',
  USUARIO_ID             BIGINT NULL
                         COMMENT 'ID del usuario titular de la suscripción (usuarios.ID)',
  PLAN                   VARCHAR(10) NULL
                         COMMENT 'Tipo de plan contratado: GRATIS | PRO',
  LIMITE_DOCUMENTOS_MES  INT NULL
                         COMMENT 'Máximo de cotizaciones activas por mes (ej. 5 en GRATIS; NULL = ilimitado en PRO)',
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
  KEY idx_suscripciones_usuario_estado (USUARIO_ID, ESTADO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Planes de suscripción y límites mensuales de generación de documentos';
