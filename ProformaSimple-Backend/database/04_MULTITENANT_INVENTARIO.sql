-- =============================================================================
-- SALCOT - Migración 04: Multi-Tenant por Negocio + Catálogo (Productos y
-- Servicios) + Control de Equipos QR
-- =============================================================================
-- Compatible 100% con TiDB Cloud Serverless y MySQL 8+:
--   * En TiDB cada ALTER TABLE lleva 1 sola operación (TiDB no permite combinar
--     varios ADD COLUMN / ADD INDEX en un mismo ALTER).
--   * No elimina ni renombra columnas existentes, manteniendo compatibilidad
--     total con la versión Android v1.0.2 instalada por los testers.
--   * Ejecuta backfill automático: registra a cada dueño actual en
--     `negocio_miembros` con rol `DUENO`, rellena `NEGOCIO_ID` en todas las
--     tablas históricas y sincroniza la tabla `secuencias`.
-- =============================================================================

USE salcot;

SET SQL_SAFE_UPDATES = 0;

-- =============================================================================
-- BLOQUE 1: NUEVAS TABLAS MULTI-TENANT (EQUIPO, ROLES E INVITACIONES)
-- =============================================================================

-- 11. negocio_miembros: relación N a N entre usuarios y negocios con su rol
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

-- 12. negocio_invitaciones: invitaciones por código corto + enlace para WhatsApp/correo
CREATE TABLE IF NOT EXISTS negocio_invitaciones (
  ID                BIGINT AUTO_INCREMENT PRIMARY KEY
                    COMMENT 'Identificador único de la invitación',
  NEGOCIO_ID        BIGINT NULL
                    COMMENT 'ID del negocio que invita (negocios.ID)',
  CORREO            VARCHAR(150) NULL
                    COMMENT 'Correo destinatario opcional (NULL permite usar el código/enlace por WhatsApp con cualquier correo)',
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


-- =============================================================================
-- BLOQUE 2: NUEVAS TABLAS DE CATÁLOGO UNIFICADO (PRODUCTOS Y SERVICIOS) Y STOCK
-- =============================================================================

-- 13. catalogo_items: catálogo único de Productos (con stock) y Servicios (sin stock)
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
                  COMMENT 'Categoría comercial libre para agrupar y filtrar (ej. Extintores, Mantenimiento, Audio)',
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
                  COMMENT 'Define si lleva control de existencias: 1=Sí (productos en bodega), 0=No (servicios o bajo pedido)',
  STOCK_ACTUAL    DECIMAL(12,3) NULL
                  COMMENT 'Cantidad actual disponible en inventario (NULL cuando CONTROLA_STOCK = 0)',
  STOCK_MINIMO    DECIMAL(12,3) NULL
                  COMMENT 'Umbral mínimo para disparar alerta de Stock bajo (NULL cuando CONTROLA_STOCK = 0)',
  UBICACION       VARCHAR(150) NULL
                  COMMENT 'Ubicación física en bodega, estante o sucursal (opcional)',
  NOTAS           TEXT NULL
                  COMMENT 'Observaciones internas del ítem (no visibles en el PDF del cliente)',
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

-- 14. inventario_movimientos: kardex de entradas, salidas y ajustes de stock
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
                    COMMENT 'Motivo comercial (ej. Compra a proveedor, Venta / entrega, Ajuste de conteo, Merma)',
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


-- =============================================================================
-- BLOQUE 3: NUEVAS TABLAS DE CONTROL DE EQUIPOS CON QR (1 A 1)
-- =============================================================================

-- 15. equipos: unidades físicas individuales rastreadas 1 a 1 con etiqueta QR
CREATE TABLE IF NOT EXISTS equipos (
  ID                    BIGINT AUTO_INCREMENT PRIMARY KEY
                        COMMENT 'Identificador único del equipo o activo físico',
  NEGOCIO_ID            BIGINT NULL
                        COMMENT 'ID del negocio que administra este equipo (negocios.ID)',
  CLIENTE_ID            BIGINT NULL
                        COMMENT 'ID del cliente asociado en el directorio (clientes.ID) cuando está instalado o prestado',
  CATALOGO_ITEM_ID      BIGINT NULL
                        COMMENT 'Referencia opcional al modelo/producto base en catalogo_items.ID',
  CODIGO_QR             VARCHAR(40) NULL
                        COMMENT 'Código visible impreso en el sticker QR por negocio (ej. EXT-001, AC-002, AUD-005)',
  PUBLIC_TOKEN          VARCHAR(40) NULL
                        COMMENT 'Token público único e impredecible para la ficha web escaneable (/q/:token)',
  CATEGORIA             VARCHAR(60) NULL
                        COMMENT 'Categoría operativa del activo (libre o común: Extintor, Aire, Cómputo, Herramienta, Maquinaria, etc.)',
  NOMBRE                VARCHAR(180) NULL
                        COMMENT 'Nombre descriptivo de la unidad (ej. Extintor PQS ABC 10 lb, Parlante JBL EON715)',
  MARCA                 VARCHAR(100) NULL
                        COMMENT 'Marca o fabricante del equipo (ej. Amerex, Carrier, JBL)',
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
                        COMMENT 'Nombre del cliente actual (snapshot rápido para etiquetas, filtros y vista pública)',
  CLIENTE_TELEFONO      VARCHAR(25) NULL
                        COMMENT 'WhatsApp/teléfono del cliente asociado a la unidad',
  UBICACION             VARCHAR(180) NULL
                        COMMENT 'Ubicación específica donde está colocado el equipo (ej. Piso 1 · Pasillo recepción)',
  CONTROLA_VENCIMIENTO  TINYINT(1) NULL
                        COMMENT 'Indica si maneja fechas de vencimiento/revisión periódica (1=Sí, 0=No)',
  ULTIMA_REVISION       DATE NULL
                        COMMENT 'Fecha del último mantenimiento, recarga o revisión realizada (YYYY-MM-DD)',
  PROXIMO_VENCIMIENTO   DATE NULL
                        COMMENT 'Fecha del próximo mantenimiento, vencimiento o devolución programada (YYYY-MM-DD)',
  PROXIMA_ACCION        VARCHAR(120) NULL
                        COMMENT 'Descripción de lo que corresponde hacer en la próxima fecha (ej. Recarga anual, Prueba hidrostática, Cambio de aceite)',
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

-- 16. equipo_historial: bitácora cronológica de mantenimientos, recargas y movimientos QR
CREATE TABLE IF NOT EXISTS equipo_historial (
  ID                           BIGINT AUTO_INCREMENT PRIMARY KEY
                               COMMENT 'Identificador único del evento en la bitácora del equipo',
  NEGOCIO_ID                   BIGINT NULL
                               COMMENT 'ID del negocio propietario del registro (negocios.ID)',
  EQUIPO_ID                    BIGINT NULL
                               COMMENT 'ID del equipo al que pertenece este evento (equipos.ID)',
  COTIZACION_ID                BIGINT NULL
                               COMMENT 'ID de la cotización vinculada si se facturó/cotizó el servicio (opcional)',
  TIPO_EVENTO                  VARCHAR(80) NULL
                               COMMENT 'Tipo de intervención (ej. Recarga anual, Mantenimiento preventivo, Entrega en préstamo)',
  ESTADO_OPERATIVO_ANTERIOR    VARCHAR(30) NULL
                               COMMENT 'Estado operativo que tenía la unidad antes del evento',
  ESTADO_OPERATIVO_RESULTANTE  VARCHAR(30) NULL
                               COMMENT 'Nuevo estado operativo en que quedó la unidad tras el evento',
  CLIENTE_NOMBRE_RESULTANTE    VARCHAR(150) NULL
                               COMMENT 'Cliente asociado al momento del evento (útil para trazabilidad de préstamos/alquileres)',
  UBICACION_RESULTANTE         VARCHAR(180) NULL
                               COMMENT 'Ubicación registrada tras el evento',
  FECHA_EVENTO                 DATE NULL
                               COMMENT 'Fecha en que se efectuó la revisión o movimiento (YYYY-MM-DD)',
  PROXIMO_VENCIMIENTO_RESULTANTE DATE NULL
                               COMMENT 'Nueva fecha de próximo vencimiento establecida en esta intervención',
  TECNICO_NOMBRE               VARCHAR(120) NULL
                               COMMENT 'Nombre del técnico que realizó el trabajo (visible en la ficha QR)',
  NOTA                         TEXT NULL
                               COMMENT 'Detalle técnico del trabajo realizado, repuestos cambiados o lecturas',
  CREATED_BY                   BIGINT NULL
                               COMMENT 'ID del usuario (usuarios.ID) que registró el evento en la app',
  MODIFIED_BY                  BIGINT NULL
                               COMMENT 'ID del usuario que editó el evento (auditoría)',
  DATE_CREATED                 DATETIME DEFAULT CURRENT_TIMESTAMP
                               COMMENT 'Fecha y hora exacta de creación del registro',
  DATE_MODIFIED                DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                               COMMENT 'Fecha y hora de última modificación',
  IS_ACTIVE                    TINYINT(1) DEFAULT 1
                               COMMENT 'Borrado lógico: 1=Visible en historial, 0=Anulado',
  KEY idx_eq_hist_equipo_fecha (EQUIPO_ID, FECHA_EVENTO),
  KEY idx_eq_hist_negocio_fecha (NEGOCIO_ID, FECHA_EVENTO)
) ENGINE=InnoDB AUTO_INCREMENT=1 /*T![auto_id_cache] AUTO_ID_CACHE=1 */ COMMENT='Bitácora auditable de recargas, mantenimientos y préstamos por equipo QR';

-- 17. secuencias: control persistente 1..N sin saltos para TiDB Cloud Serverless
CREATE TABLE IF NOT EXISTS secuencias (
  TABLA         VARCHAR(64) NOT NULL PRIMARY KEY
                COMMENT 'Nombre físico de la tabla cuyo ID consecutivo se controla',
  ULTIMO_ID     BIGINT NOT NULL DEFAULT 0
                COMMENT 'Último ID asignado de forma persistente en disco',
  DATE_MODIFIED DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                COMMENT 'Fecha y hora de la última asignación de ID'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Control provisional de secuencias 1..N sin saltos para TiDB Serverless';


-- =============================================================================
-- BLOQUE 4: COLUMNAS ADITIVAS EN LAS TABLAS EXISTENTES (1 ALTER POR SENTENCIA)
-- =============================================================================

-- 1. usuarios: nombre para identificar quién cotizó/revisó y último negocio activo
ALTER TABLE usuarios
  ADD COLUMN NOMBRE VARCHAR(120) NULL
    COMMENT 'Nombre completo o alias del usuario para mostrar en el equipo de trabajo'
    AFTER CORREO;

ALTER TABLE usuarios
  ADD COLUMN ULTIMO_NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del último negocio seleccionado por el usuario (negocios.ID) para abrirlo directo al iniciar sesión'
    AFTER ONBOARDING_COMPLETO;

-- 3. plantillas: soporte de plantillas privadas a nivel de negocio completo
ALTER TABLE plantillas
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'NULL = plantilla global; con negocios.ID = plantilla privada disponible para todo el equipo de ese negocio'
    AFTER USUARIO_ID;

ALTER TABLE plantillas
  ADD INDEX idx_plantillas_negocio_orden (NEGOCIO_ID, ORDEN);

-- 4. negocios: interruptores de módulos de inventario y correlativo de stickers QR
ALTER TABLE negocios
  ADD COLUMN MODULO_CATALOGO TINYINT(1) DEFAULT 1
    COMMENT 'Interruptor visual: 1=Muestra Catálogo y Stock + botón Elegir del catálogo, 0=Oculto para no hacer ruido'
    AFTER SIGUIENTE_CONSECUTIVO;

ALTER TABLE negocios
  ADD COLUMN MODULO_EQUIPOS_QR TINYINT(1) DEFAULT 1
    COMMENT 'Interruptor visual: 1=Muestra pestaña de Control de Equipos QR, 0=Oculto si el negocio no maneja activos QR'
    AFTER MODULO_CATALOGO;

ALTER TABLE negocios
  ADD COLUMN SIGUIENTE_EQUIPO_SEQ INT DEFAULT 1
    COMMENT 'Próximo número correlativo por negocio para generar códigos QR limpios (ej. EXT-001, EXT-002)'
    AFTER MODULO_EQUIPOS_QR;

-- 5. clientes: aislamiento multi-tenant por NEGOCIO_ID
ALTER TABLE clientes
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del negocio propietario de este cliente (negocios.ID); compartido por el equipo del negocio'
    AFTER ID;

ALTER TABLE clientes
  ADD INDEX idx_clientes_negocio_nombre (NEGOCIO_ID, NOMBRE);

-- 6. cotizaciones: aislamiento multi-tenant por NEGOCIO_ID + filtro por creador (CREATED_BY)
ALTER TABLE cotizaciones
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del negocio emisor de la cotización (negocios.ID); llave principal de aislamiento multi-tenant'
    AFTER ID;

ALTER TABLE cotizaciones
  ADD INDEX idx_cotizaciones_negocio_estado (NEGOCIO_ID, ESTADO);

ALTER TABLE cotizaciones
  ADD INDEX idx_cotizaciones_negocio_fecha (NEGOCIO_ID, FECHA_EMISION);

ALTER TABLE cotizaciones
  ADD INDEX idx_cotizaciones_negocio_consecutivo (NEGOCIO_ID, CONSECUTIVO);

ALTER TABLE cotizaciones
  ADD INDEX idx_cotizaciones_negocio_creador (NEGOCIO_ID, CREATED_BY);

-- 7. cotizacion_metadatos: NEGOCIO_ID denormalizado para consultas seguras sin JOIN
ALTER TABLE cotizacion_metadatos
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del negocio propietario (negocios.ID) para aislamiento directo multi-tenant'
    AFTER ID;

ALTER TABLE cotizacion_metadatos
  ADD INDEX idx_cot_meta_negocio_cotizacion (NEGOCIO_ID, COTIZACION_ID);

-- 8. cotizacion_items: NEGOCIO_ID + vínculo opcional con Catálogo (Producto/Servicio) o Equipo QR
ALTER TABLE cotizacion_items
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del negocio propietario (negocios.ID) para aislamiento directo multi-tenant'
    AFTER ID;

ALTER TABLE cotizacion_items
  ADD COLUMN CATALOGO_ITEM_ID BIGINT NULL
    COMMENT 'Referencia opcional al producto o servicio elegido del catálogo (catalogo_items.ID); NULL si fue línea manual'
    AFTER COTIZACION_ID;

ALTER TABLE cotizacion_items
  ADD COLUMN EQUIPO_ID BIGINT NULL
    COMMENT 'Referencia opcional a la unidad QR (equipos.ID) cuando la cotización se originó desde un equipo'
    AFTER CATALOGO_ITEM_ID;

ALTER TABLE cotizacion_items
  ADD COLUMN UNIDAD VARCHAR(30) NULL
    COMMENT 'Unidad de medida opcional de la línea (ej. unidad, servicio, hora, m2, m3)'
    AFTER DESCRIPCION;

ALTER TABLE cotizacion_items
  ADD INDEX idx_items_negocio_cotizacion (NEGOCIO_ID, COTIZACION_ID);

-- 9. abonos: NEGOCIO_ID denormalizado para aislamiento directo
ALTER TABLE abonos
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del negocio propietario del cobro/abono (negocios.ID)'
    AFTER ID;

ALTER TABLE abonos
  ADD INDEX idx_abonos_negocio_cotizacion (NEGOCIO_ID, COTIZACION_ID);

-- 10. suscripciones: plan asociado al NEGOCIO_ID + límite futuro de miembros del equipo
ALTER TABLE suscripciones
  ADD COLUMN NEGOCIO_ID BIGINT NULL
    COMMENT 'ID del negocio cubierto por esta suscripción (negocios.ID)'
    AFTER ID;

ALTER TABLE suscripciones
  ADD COLUMN LIMITE_MIEMBROS INT NULL
    COMMENT 'Cantidad máxima de miembros activos permitidos en el negocio (ej. 1 en GRATIS; NULL o N configurable en PRO)'
    AFTER LIMITE_DOCUMENTOS_MES;

ALTER TABLE suscripciones
  ADD INDEX idx_suscripciones_negocio_estado (NEGOCIO_ID, ESTADO);


-- =============================================================================
-- BLOQUE 5: BACKFILL AUTOMÁTICO DE DATOS EXISTENTES (0 PÉRDIDA DE DATOS)
-- =============================================================================

-- 5.1 Registrar a cada dueño actual como miembro `DUENO` activo de su negocio (idempotente)
INSERT INTO negocio_miembros (
  NEGOCIO_ID,
  USUARIO_ID,
  ROL,
  NOMBRE_MOSTRADO,
  ESTADO,
  INVITADO_POR,
  FECHA_UNION,
  CREATED_BY,
  MODIFIED_BY,
  DATE_CREATED,
  IS_ACTIVE
)
SELECT
  n.ID,
  n.USUARIO_ID,
  'DUENO',
  COALESCE(NULLIF(TRIM(u.NOMBRE), ''), SUBSTRING_INDEX(u.CORREO, '@', 1)),
  'ACTIVO',
  NULL,
  n.DATE_CREATED,
  n.USUARIO_ID,
  n.USUARIO_ID,
  n.DATE_CREATED,
  1
FROM negocios n
INNER JOIN usuarios u ON u.ID = n.USUARIO_ID
LEFT JOIN negocio_miembros nm
  ON nm.NEGOCIO_ID = n.ID AND nm.USUARIO_ID = n.USUARIO_ID
WHERE n.USUARIO_ID IS NOT NULL
  AND nm.ID IS NULL;

-- 5.2 Guardar ULTIMO_NEGOCIO_ID y un NOMBRE inicial legible en usuarios existentes
UPDATE usuarios u
INNER JOIN negocios n ON n.USUARIO_ID = u.ID AND n.IS_ACTIVE = 1
SET u.ULTIMO_NEGOCIO_ID = n.ID
WHERE u.ULTIMO_NEGOCIO_ID IS NULL;

UPDATE usuarios
SET NOMBRE = SUBSTRING_INDEX(CORREO, '@', 1)
WHERE NOMBRE IS NULL AND CORREO IS NOT NULL;

-- 5.3 Activar valores por defecto de módulos en negocios actuales
UPDATE negocios
SET
  MODULO_CATALOGO = COALESCE(MODULO_CATALOGO, 1),
  MODULO_EQUIPOS_QR = COALESCE(MODULO_EQUIPOS_QR, 1),
  SIGUIENTE_EQUIPO_SEQ = COALESCE(SIGUIENTE_EQUIPO_SEQ, 1)
WHERE MODULO_CATALOGO IS NULL
   OR MODULO_EQUIPOS_QR IS NULL
   OR SIGUIENTE_EQUIPO_SEQ IS NULL;

-- 5.4 Rellenar NEGOCIO_ID en clientes, cotizaciones, suscripciones y plantillas privadas
UPDATE clientes c
INNER JOIN negocios n ON n.USUARIO_ID = c.USUARIO_ID
SET c.NEGOCIO_ID = n.ID
WHERE c.NEGOCIO_ID IS NULL;

UPDATE cotizaciones cot
INNER JOIN negocios n ON n.USUARIO_ID = cot.USUARIO_ID
SET cot.NEGOCIO_ID = n.ID
WHERE cot.NEGOCIO_ID IS NULL;

UPDATE suscripciones s
INNER JOIN negocios n ON n.USUARIO_ID = s.USUARIO_ID
SET s.NEGOCIO_ID = n.ID
WHERE s.NEGOCIO_ID IS NULL;

UPDATE plantillas p
INNER JOIN negocios n ON n.USUARIO_ID = p.USUARIO_ID
SET p.NEGOCIO_ID = n.ID
WHERE p.USUARIO_ID IS NOT NULL AND p.NEGOCIO_ID IS NULL;

-- 5.5 Rellenar NEGOCIO_ID en tablas hijas de cotizaciones
UPDATE cotizacion_metadatos cm
INNER JOIN cotizaciones cot ON cot.ID = cm.COTIZACION_ID
SET cm.NEGOCIO_ID = cot.NEGOCIO_ID
WHERE cm.NEGOCIO_ID IS NULL AND cot.NEGOCIO_ID IS NOT NULL;

UPDATE cotizacion_items ci
INNER JOIN cotizaciones cot ON cot.ID = ci.COTIZACION_ID
SET ci.NEGOCIO_ID = cot.NEGOCIO_ID
WHERE ci.NEGOCIO_ID IS NULL AND cot.NEGOCIO_ID IS NOT NULL;

UPDATE abonos a
INNER JOIN cotizaciones cot ON cot.ID = a.COTIZACION_ID
SET a.NEGOCIO_ID = cot.NEGOCIO_ID
WHERE a.NEGOCIO_ID IS NULL AND cot.NEGOCIO_ID IS NOT NULL;

-- 5.6 Sincronizar la tabla `secuencias` incluyendo las 6 tablas nuevas
INSERT INTO secuencias (TABLA, ULTIMO_ID)
SELECT 'negocio_miembros', COALESCE(MAX(ID), 0) FROM negocio_miembros
ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID));

INSERT INTO secuencias (TABLA, ULTIMO_ID)
SELECT 'negocio_invitaciones', COALESCE(MAX(ID), 0) FROM negocio_invitaciones
ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID));

INSERT INTO secuencias (TABLA, ULTIMO_ID)
SELECT 'catalogo_items', COALESCE(MAX(ID), 0) FROM catalogo_items
ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID));

INSERT INTO secuencias (TABLA, ULTIMO_ID)
SELECT 'inventario_movimientos', COALESCE(MAX(ID), 0) FROM inventario_movimientos
ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID));

INSERT INTO secuencias (TABLA, ULTIMO_ID)
SELECT 'equipos', COALESCE(MAX(ID), 0) FROM equipos
ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID));

INSERT INTO secuencias (TABLA, ULTIMO_ID)
SELECT 'equipo_historial', COALESCE(MAX(ID), 0) FROM equipo_historial
ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID));


-- =============================================================================
-- BLOQUE 6: CONSULTA DE VERIFICACIÓN FINAL (TODOS LOS FALTANTES DEBEN DAR 0)
-- =============================================================================
SELECT 'negocio_miembros_creados' AS verificacion, COUNT(*) AS total FROM negocio_miembros
UNION ALL
SELECT 'clientes_sin_negocio_id', COUNT(*) FROM clientes WHERE NEGOCIO_ID IS NULL
UNION ALL
SELECT 'cotizaciones_sin_negocio_id', COUNT(*) FROM cotizaciones WHERE NEGOCIO_ID IS NULL
UNION ALL
SELECT 'items_sin_negocio_id', COUNT(*) FROM cotizacion_items WHERE NEGOCIO_ID IS NULL
UNION ALL
SELECT 'metadatos_sin_negocio_id', COUNT(*) FROM cotizacion_metadatos WHERE NEGOCIO_ID IS NULL
UNION ALL
SELECT 'abonos_sin_negocio_id', COUNT(*) FROM abonos WHERE NEGOCIO_ID IS NULL
UNION ALL
SELECT 'suscripciones_sin_negocio_id', COUNT(*) FROM suscripciones WHERE NEGOCIO_ID IS NULL;

SET SQL_SAFE_UPDATES = 1;
