-- =============================================================================
-- PROFAB (ProformaSimple) - Datos de prueba (SEED)
-- =============================================================================
-- Usuarios de prueba (contraseña para todos: Demo1234!)
--   1) demo@profab.app        -> Taller Frío Express (Plan GRATIS, CRC ₡, Moderna Profab)
--   2) pro@profab.app         -> Electricidad y Mantenimiento Solís (Plan PRO, USD $, Proforma Comercial)
--   3) extintores@profab.app  -> Extintores Siquirres / DIPAU E.I.R.L (Plan PRO, CRC ₡, Clásica Corporativa)
-- =============================================================================

USE proformasimple;

TRUNCATE TABLE abonos;
TRUNCATE TABLE cotizacion_items;
TRUNCATE TABLE cotizacion_metadatos;
TRUNCATE TABLE cotizaciones;
TRUNCATE TABLE clientes;
TRUNCATE TABLE negocios;
TRUNCATE TABLE plantillas;
TRUNCATE TABLE suscripciones;
TRUNCATE TABLE recuperaciones_contrasena;
TRUNCATE TABLE usuarios;

-- -----------------------------------------------------------------------------
-- 1. USUARIOS
--    Hash bcrypt generado para la contraseña de prueba: Demo1234!
-- -----------------------------------------------------------------------------
INSERT INTO usuarios (
  id, correo, contrasena_hash, google_id, onboarding_completo, ultimo_acceso,
  created_by, modified_by, is_active
) VALUES
  (
    1,
    'demo@profab.app',
    '$2b$10$9miLR6IRMyPni5aktQPFG.XmnZpjtXRygrJoqBjp25jTuHrx7n7pW',
    NULL,
    1,
    NOW(),
    1, 1, 1
  ),
  (
    2,
    'pro@profab.app',
    '$2b$10$9miLR6IRMyPni5aktQPFG.XmnZpjtXRygrJoqBjp25jTuHrx7n7pW',
    NULL,
    1,
    NOW(),
    2, 2, 1
  ),
  (
    3,
    'extintores@profab.app',
    '$2b$10$9miLR6IRMyPni5aktQPFG.XmnZpjtXRygrJoqBjp25jTuHrx7n7pW',
    NULL,
    1,
    NOW(),
    3, 3, 1
  );

-- -----------------------------------------------------------------------------
-- 2. PLANTILLAS (catálogo maestro inicial)
-- -----------------------------------------------------------------------------
INSERT INTO plantillas (
  id, usuario_id, codigo, nombre, subtitulo, descripcion, tier, color_defecto,
  etiquetas, config_defecto, orden, created_by, modified_by, is_active
) VALUES
  (
    1,
    NULL,
    'moderna_profab',
    'Moderna Profab',
    'Limpia y rápida para servicios técnicos',
    'Encabezado moderno con íconos de contacto, bloque de trabajo y formas de pago visuales (SINPE / IBAN). Ideal para técnicos independientes.',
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

-- -----------------------------------------------------------------------------
-- 3. NEGOCIOS (perfil comercial 1 a 1 con cada técnico o empresa)
-- -----------------------------------------------------------------------------
INSERT INTO negocios (
  id, usuario_id, plantilla_id, nombre, razon_social, cedula_juridica,
  telefono_whatsapp, correo, direccion, pais, moneda, simbolo_moneda,
  termino_documento, impuesto_nombre, impuesto_porcentaje, aplica_impuesto_defecto,
  datos_pago, logo_url, garantia_defecto, vendedor_defecto, nota_legal_defecto,
  color_primario, plantilla_config, validez_dias_defecto, siguiente_consecutivo,
  created_by, modified_by, is_active
) VALUES
  (
    1,
    1,
    1,
    'Taller Frío Express',
    NULL,
    NULL,
    '+50688451290',
    'contacto@frioexpress.cr',
    'San José, Costa Rica',
    'CR',
    'CRC',
    '₡',
    'PROFORMA',
    'IVA',
    13.00,
    1,
    'SINPE Móvil: 8845-1290 (Carlos Méndez)\nBAC Credomatic IBAN: CR45010200009481234567',
    NULL,
    'Garantía de 90 días en mano de obra y 6 meses en repuestos originales. Se requiere un 40% de adelanto para agendar e iniciar el trabajo.',
    'Carlos Méndez',
    NULL,
    NULL,
    NULL,
    15,
    6,
    1, 1, 1
  ),
  (
    2,
    2,
    3,
    'Electricidad y Mantenimiento Solís',
    'Solís Ingeniería Eléctrica S.R.L.',
    '3-102-884512',
    '+50670123456',
    'ventas@soliselectrico.cr',
    'Heredia Centro, Costa Rica',
    'CR',
    'USD',
    '$',
    'COTIZACION',
    'IVA',
    13.00,
    0,
    'SINPE Móvil: 7012-3456 (Andrés Solís)\nBCR USD IBAN: CR88015201001029384756',
    NULL,
    'Garantía de 6 meses sobre instalaciones eléctricas certificadas. Precios válidos por 15 días calendario.',
    'Andrés Solís',
    NULL,
    '#1f2937',
    '{"tiempoEntregaDefecto":"Quince días luego de efectuado el pedido, con previo pago del adelanto","lugarEntregaDefecto":"Donde indique el cliente","terminosDefecto":"A convenir","mostrarPrecioUnitario":true}',
    15,
    3,
    2, 2, 1
  ),
  (
    3,
    3,
    2,
    'Extintores Siquirres',
    'DIPAU E.I.R.L',
    '3-105-919399',
    '8792-8195',
    'extintoressiquirres@gmail.com',
    'Siquirres, Limón, Costa Rica',
    'CR',
    'CRC',
    '₡',
    'COTIZACION',
    'IVA',
    13.00,
    0,
    'Favor elaborar cheque a nombre de: DIPAU E.I.R.L\nCédula 3-105-919399',
    NULL,
    NULL,
    'MALFARO',
    'Esta cotización está sujeta a disponibilidad de materiales y equipos en nuestras bodegas. Sujeta a cambios sin previo aviso.\nCondiciones de crédito rigen a partir de la entrega de los equipos en bodegas del cliente.',
    '#1f2937',
    '{"ordenCompraDefecto":"No hay","medioEnvioDefecto":"","terminosDefecto":"","mostrarPrecioUnitario":true}',
    15,
    2,
    3, 3, 1
  );

-- -----------------------------------------------------------------------------
-- 4. SUSCRIPCIONES (Plan GRATIS vs Plan PRO)
-- -----------------------------------------------------------------------------
INSERT INTO suscripciones (
  id, usuario_id, plan, limite_documentos_mes, fecha_inicio, fecha_fin,
  estado, referencia_pago, created_by, modified_by, is_active
) VALUES
  (
    1,
    1,
    'GRATIS',
    5,
    DATE_FORMAT(CURDATE(), '%Y-%m-01'),
    NULL,
    'ACTIVA',
    NULL,
    1, 1, 1
  ),
  (
    2,
    2,
    'PRO',
    NULL,
    DATE_FORMAT(CURDATE(), '%Y-%m-01'),
    DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 YEAR),
    'ACTIVA',
    'SINPE-PRO-2026-001',
    2, 2, 1
  ),
  (
    3,
    3,
    'PRO',
    NULL,
    DATE_FORMAT(CURDATE(), '%Y-%m-01'),
    DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 YEAR),
    'ACTIVA',
    'SINPE-PRO-2026-002',
    3, 3, 1
  );

-- -----------------------------------------------------------------------------
-- 5. CLIENTES REUTILIZABLES
-- -----------------------------------------------------------------------------
INSERT INTO clientes (
  id, usuario_id, nombre, codigo_cliente, compania, direccion, ciudad, correo,
  telefono_whatsapp, created_by, modified_by, is_active
) VALUES
  (1, 1, 'Soda La Esquina (Doña Marta)', NULL, 'Soda La Esquina', NULL, 'San José', NULL, '+50687112233', 1, 1, 1),
  (2, 1, 'Restaurante El Mirador', NULL, 'Restaurante El Mirador', NULL, 'Alajuela', NULL, '+50688223344', 1, 1, 1),
  (3, 1, 'Clínica Dental Sonrisa', NULL, 'Clínica Dental Sonrisa', NULL, 'Cartago', NULL, '+50689334455', 1, 1, 1),
  (4, 1, 'Carlos Jiménez Rojas', NULL, NULL, NULL, 'San José', NULL, '+50686445566', 1, 1, 1),
  (5, 2, 'Condominio Los Robles', 'CLI-001', 'Condominio Los Robles', 'San Francisco', 'Heredia', NULL, '+50685556677', 2, 2, 1),
  (6, 2, 'Panadería Artesanal Trigo Dorado', 'CLI-002', 'Trigo Dorado S.A.', 'Barrio Fátima', 'Heredia', NULL, '+50684667788', 2, 2, 1),
  (7, 3, 'ASOCIACIÓN DE DESARROLLO DE POCORA', 'N/A', 'ASOCIACIÓN DE DESARROLLO DE POCORA', 'Pocorá Centro', 'Guácimo, Limón', NULL, NULL, 3, 3, 1);

-- -----------------------------------------------------------------------------
-- 6. COTIZACIONES (tabla principal limpia)
-- -----------------------------------------------------------------------------
INSERT INTO cotizaciones (
  id, usuario_id, cliente_id, plantilla_id, consecutivo, cliente_nombre, cliente_telefono,
  fecha_emision, validez_dias, descripcion_general, notas_garantia,
  subtotal, aplica_impuesto, impuesto_nombre, impuesto_porcentaje, monto_impuesto, otros_monto,
  total, total_abonado, saldo_pendiente, estado,
  created_by, modified_by, date_created, is_active
) VALUES
  (
    1, 1, 1, 1, 1, 'Soda La Esquina (Doña Marta)', '+50687112233',
    DATE_SUB(CURDATE(), INTERVAL 6 DAY), 15, NULL,
    'Garantía de 90 días en mano de obra y 6 meses en compresor nuevo.',
    120000.00, 1, 'IVA', 13.00, 15600.00, 0.00,
    135600.00, 135600.00, 0.00, 'PAGADA',
    1, 1, NOW(), 1
  ),
  (
    2, 1, 2, 1, 2, 'Restaurante El Mirador', '+50688223344',
    DATE_SUB(CURDATE(), INTERVAL 3 DAY), 15, NULL,
    'Incluye prueba de vacío y recarga de gas refrigerante R-410A. Garantía de 90 días.',
    210000.00, 1, 'IVA', 13.00, 27300.00, 0.00,
    237300.00, 100000.00, 137300.00, 'APROBADA',
    1, 1, NOW(), 1
  ),
  (
    3, 1, 3, 1, 3, 'Clínica Dental Sonrisa', '+50689334455',
    DATE_SUB(CURDATE(), INTERVAL 2 DAY), 15, NULL,
    'Mantenimiento preventivo de 3 aires acondicionados split inverter.',
    95000.00, 0, NULL, NULL, 0.00, 0.00,
    95000.00, 60000.00, 35000.00, 'APROBADA',
    1, 1, NOW(), 1
  ),
  (
    4, 1, 4, 1, 4, 'Carlos Jiménez Rojas', '+50686445566',
    CURDATE(), 15, NULL,
    'Garantía de 90 días en instalación. No incluye ruptura de concreto.',
    145000.00, 1, 'IVA', 13.00, 18850.00, 0.00,
    163850.00, 0.00, 163850.00, 'PENDIENTE',
    1, 1, NOW(), 1
  ),
  (
    5, 1, 2, 1, 5, 'Restaurante El Mirador', '+50688223344',
    DATE_SUB(CURDATE(), INTERVAL 35 DAY), 15, NULL,
    'Cambio completo de cámara fría. Válido por 15 días.',
    480000.00, 1, 'IVA', 13.00, 62400.00, 0.00,
    542400.00, 0.00, 542400.00, 'RECHAZADA',
    1, 1, DATE_SUB(NOW(), INTERVAL 35 DAY), 1
  ),
  (
    6, 2, 5, 3, 1, 'Condominio Los Robles', '+50685556677',
    DATE_SUB(CURDATE(), INTERVAL 4 DAY), 15, NULL,
    'Garantía de 6 meses sobre tablero principal y balanceo de cargas.',
    850.00, 0, NULL, NULL, 0.00, 0.00,
    850.00, 400.00, 450.00, 'APROBADA',
    2, 2, NOW(), 1
  ),
  (
    7, 2, 6, 3, 2, 'Panadería Artesanal Trigo Dorado', '+50684667788',
    CURDATE(), 15, NULL,
    'Instalación de línea dedicada 220V para horno industrial.',
    620.00, 1, 'IVA', 13.00, 80.60, 0.00,
    700.60, 0.00, 700.60, 'PENDIENTE',
    2, 2, NOW(), 1
  ),
  (
    8, 3, 7, 2, 1, 'ASOCIACIÓN DE DESARROLLO DE POCORA', NULL,
    CURDATE(), 15, NULL, NULL,
    120000.00, 0, NULL, NULL, 0.00, 0.00,
    120000.00, 0.00, 120000.00, 'PENDIENTE',
    3, 3, NOW(), 1
  );

-- -----------------------------------------------------------------------------
-- 7. COTIZACION_METADATOS (snapshot extendido de cliente y plantilla por cotización)
-- -----------------------------------------------------------------------------
INSERT INTO cotizacion_metadatos (
  id, cotizacion_id, plantilla_codigo, cliente_codigo, cliente_compania,
  cliente_direccion, cliente_ciudad, cliente_correo, vendedor, orden_compra,
  medio_envio, terminos, nota_legal, datos_extra, created_by, modified_by, is_active
) VALUES
  (1, 1, 'moderna_profab', NULL, 'Soda La Esquina', NULL, 'San José', NULL, 'Carlos Méndez', NULL, NULL, NULL, NULL, NULL, 1, 1, 1),
  (2, 2, 'moderna_profab', NULL, 'Restaurante El Mirador', NULL, 'Alajuela', NULL, 'Carlos Méndez', NULL, NULL, NULL, NULL, NULL, 1, 1, 1),
  (3, 3, 'moderna_profab', NULL, 'Clínica Dental Sonrisa', NULL, 'Cartago', NULL, 'Carlos Méndez', NULL, NULL, NULL, NULL, NULL, 1, 1, 1),
  (4, 4, 'moderna_profab', NULL, NULL, NULL, 'San José', NULL, 'Carlos Méndez', NULL, NULL, NULL, NULL, NULL, 1, 1, 1),
  (5, 5, 'moderna_profab', NULL, 'Restaurante El Mirador', NULL, 'Alajuela', NULL, 'Carlos Méndez', NULL, NULL, NULL, NULL, NULL, 1, 1, 1),
  (6, 6, 'proforma_comercial', 'CLI-001', 'Condominio Los Robles', 'San Francisco', 'Heredia', NULL, 'Andrés Solís', NULL, NULL, 'A convenir', NULL, '{"tiempoEntrega":"Quince días luego de efectuado el pedido","lugarEntrega":"Donde indique el cliente"}', 2, 2, 1),
  (7, 7, 'proforma_comercial', 'CLI-002', 'Trigo Dorado S.A.', 'Barrio Fátima', 'Heredia', NULL, 'Andrés Solís', NULL, NULL, 'A convenir', NULL, '{"tiempoEntrega":"Quince días luego de efectuado el pedido","lugarEntrega":"Donde indique el cliente"}', 2, 2, 1),
  (8, 8, 'clasica_corporativa', 'N/A', 'ASOCIACIÓN DE DESARROLLO DE POCORA', 'Pocorá Centro', 'Guácimo, Limón', NULL, 'MALFARO', 'No hay', NULL, NULL, 'Esta cotización está sujeta a disponibilidad de materiales y equipos en nuestras bodegas. Sujeta a cambios sin previo aviso.\nCondiciones de crédito rigen a partir de la entrega de los equipos en bodegas del cliente.', NULL, 3, 3, 1);

-- -----------------------------------------------------------------------------
-- 8. COTIZACION_ITEMS (líneas de detalle de cada cotización)
-- -----------------------------------------------------------------------------
INSERT INTO cotizacion_items (
  id, cotizacion_id, orden, descripcion, cantidad, precio_unitario, monto, created_by, modified_by, is_active
) VALUES
  (1, 1, 1, 'Cambio de compresor 1/3 HP para cámara refrigerada', 1, 75000.00, 75000.00, 1, 1, 1),
  (2, 1, 2, 'Limpieza de condensador, filtro deshidratador y carga R-134a', 1, 25000.00, 25000.00, 1, 1, 1),
  (3, 1, 3, 'Mano de obra técnica y puesta en marcha', 1, 20000.00, 20000.00, 1, 1, 1),
  (4, 2, 1, 'Reparación de fuga en evaporador de cuarto frío', 1, 95000.00, 95000.00, 1, 1, 1),
  (5, 2, 2, 'Carga completa de gas refrigerante R-410A (3.5 kg)', 1, 70000.00, 70000.00, 1, 1, 1),
  (6, 2, 3, 'Cambio de termostato digital con sonda NTC', 1, 45000.00, 45000.00, 1, 1, 1),
  (7, 3, 1, 'Lavado profundo de 3 unidades split inverter 12,000 BTU', 1, 75000.00, 75000.00, 1, 1, 1),
  (8, 3, 2, 'Destape de drenajes y revisión de presiones', 1, 20000.00, 20000.00, 1, 1, 1),
  (9, 4, 1, 'Instalación de aire acondicionado 18,000 BTU (incluye tubería 3m)', 1, 110000.00, 110000.00, 1, 1, 1),
  (10, 4, 2, 'Base metálica reforzada y breaker térmico 20A', 1, 35000.00, 35000.00, 1, 1, 1),
  (11, 5, 1, 'Unidad condensadora completa 2 HP', 1, 360000.00, 360000.00, 1, 1, 1),
  (12, 5, 2, 'Desmontaje e instalación completa', 1, 120000.00, 120000.00, 1, 1, 1),
  (13, 6, 1, 'Cambio de tablero eléctrico principal 24 espacios Square D', 1, 520.00, 520.00, 2, 2, 1),
  (14, 6, 2, 'Balanceo de fases y reemplazo de 8 breakers', 1, 330.00, 330.00, 2, 2, 1),
  (15, 7, 1, 'Tendido de cable THHN #8 con tubería EMT (25 metros)', 1, 380.00, 380.00, 2, 2, 1),
  (16, 7, 2, 'Tomacorriente industrial 220V 50A y mano de obra', 1, 240.00, 240.00, 2, 2, 1),
  (17, 8, 1, 'EXTINTOR POLVO QUIMICO 10 LIBRAS', 1, 40000.00, 40000.00, 3, 3, 1),
  (18, 8, 2, 'EXTINTOR POLVO QUIMICO 20 LIBRAS', 1, 80000.00, 80000.00, 3, 3, 1);

-- -----------------------------------------------------------------------------
-- 9. ABONOS (adelantos iniciales y pagos parciales cronológicos)
-- -----------------------------------------------------------------------------
INSERT INTO abonos (
  id, cotizacion_id, monto, metodo_pago, fecha_pago, referencia, nota,
  created_by, modified_by, is_active
) VALUES
  (
    1, 1, 60000.00, 'SINPE', DATE_SUB(CURDATE(), INTERVAL 6 DAY),
    'SINPE-882910', 'Adelanto inicial para compra de compresor',
    1, 1, 1
  ),
  (
    2, 1, 75600.00, 'SINPE', DATE_SUB(CURDATE(), INTERVAL 4 DAY),
    'SINPE-894122', 'Cancelación final al entregar el equipo funcionando',
    1, 1, 1
  ),
  (
    3, 2, 100000.00, 'TRANSFERENCIA', DATE_SUB(CURDATE(), INTERVAL 3 DAY),
    'BAC-4401928', 'Adelanto inicial para materiales y gas refrigerante',
    1, 1, 1
  ),
  (
    4, 3, 35000.00, 'SINPE', DATE_SUB(CURDATE(), INTERVAL 2 DAY),
    'SINPE-901233', 'Primer abono al iniciar mantenimiento',
    1, 1, 1
  ),
  (
    5, 3, 25000.00, 'EFECTIVO', DATE_SUB(CURDATE(), INTERVAL 1 DAY),
    NULL, 'Segundo abono entregado en recepción',
    1, 1, 1
  ),
  (
    6, 6, 400.00, 'TRANSFERENCIA', DATE_SUB(CURDATE(), INTERVAL 4 DAY),
    'BCR-USD-7781', 'Adelanto 50% para compra de tablero y breakers',
    2, 2, 1
  );
