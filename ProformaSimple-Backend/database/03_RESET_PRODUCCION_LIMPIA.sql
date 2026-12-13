-- =============================================================================
-- SALCOT - Limpieza total para Producción (Base de datos vacía + Plantillas)
-- =============================================================================
-- QUÉ HACE ESTE SCRIPT:
--   1. Vacía por completo todos los datos de pruebas (usuarios, negocios,
--      clientes, cotizaciones, líneas, metadatos, abonos, suscripciones y
--      tokens de recuperación) y reinicia los contadores.
--   2. Deja cargadas ÚNICAMENTE las 3 plantillas oficiales necesarias para que
--      la app funcione al 100%.
--
-- IMPORTANTE ANTES DE EJECUTAR EN PRODUCCIÓN (TiDB Cloud / MySQL Workbench):
--   * Asegúrate de tener seleccionada tu base de datos de producción (`salcot`
--     o el nombre que uses en TiDB Cloud) antes de correr este script.
--   * Si borraste toda la base de datos desde cero, corre primero `01_SCHEMA.sql`
--     y después este archivo (`03_RESET_PRODUCCION_LIMPIA.sql`).
--   * Recuerda que esto también borra la cuenta demo de pruebas: cuando vayas a
--     enviar a Google Play Console, crea una cuenta nueva de prueba (ej.
--     demo@salcot.app) y pon esas credenciales en "Acceso a la app".
-- =============================================================================

-- Descomenta la siguiente línea si tu esquema se llama exactamente `salcot`:
-- USE salcot;

TRUNCATE TABLE abonos;
TRUNCATE TABLE cotizacion_items;
TRUNCATE TABLE cotizacion_metadatos;
TRUNCATE TABLE cotizaciones;
TRUNCATE TABLE clientes;
TRUNCATE TABLE negocios;
TRUNCATE TABLE suscripciones;
TRUNCATE TABLE recuperaciones_contrasena;
TRUNCATE TABLE usuarios;
TRUNCATE TABLE plantillas;

-- -----------------------------------------------------------------------------
-- Catálogo maestro de plantillas oficiales (únicos registros requeridos)
-- -----------------------------------------------------------------------------
INSERT INTO plantillas (
  ID, USUARIO_ID, CODIGO, NOMBRE, SUBTITULO, DESCRIPCION, TIER, COLOR_DEFECTO,
  ETIQUETAS, CONFIG_DEFECTO, ORDEN, CREATED_BY, MODIFIED_BY, IS_ACTIVE
) VALUES
  (
    1,
    NULL,
    'moderna_profab',
    'Moderna Salcot',
    'Limpia y rápida para servicios técnicos',
    'Encabezado moderno con íconos de contacto, bloque de trabajo y formas de pago visuales (SINPE / IBAN / Cheque). Ideal para técnicos independientes.',
    'GRATIS',
    '#1f2937',
    '["Servicios","SINPE / IBAN","Minimalista"]',
    '{"mostrarPrecioUnitario":true}',
    1,
    NULL, NULL, 1
  ),
  (
    2,
    NULL,
    'clasica_corporativa',
    'Clásica Corporativa',
    'Formato empresarial completo tipo Excel',
    'Incluye razón social, cédula jurídica, bloque "Cotizar para", franja de Vendedor / Orden de compra / Medio de envío / Términos, cuadro de pago y nota legal en rojo.',
    'GRATIS',
    '#1f2937',
    '["Empresas","Licitaciones","Cédula jurídica"]',
    '{"mostrarPrecioUnitario":true,"ordenCompraDefecto":"No hay"}',
    2,
    NULL, NULL, 1
  ),
  (
    3,
    NULL,
    'proforma_comercial',
    'Proforma Comercial',
    'Tabla formal con entrega y responsable',
    'Diseño tipo factura proforma tradicional con cuadrícula de cliente, condiciones de pago, responsable, tiempo y lugar de entrega.',
    'GRATIS',
    '#4b5563',
    '["Comercial","Entregas","Proveedores"]',
    '{"mostrarPrecioUnitario":true,"terminosDefecto":"A convenir","lugarEntregaDefecto":"Donde indique el cliente"}',
    3,
    NULL, NULL, 1
  );

-- Verificación rápida (debe devolver 3 plantillas y 0 usuarios):
SELECT 'plantillas' AS tabla, COUNT(*) AS total FROM plantillas
UNION ALL
SELECT 'usuarios', COUNT(*) FROM usuarios
UNION ALL
SELECT 'cotizaciones', COUNT(*) FROM cotizaciones;
