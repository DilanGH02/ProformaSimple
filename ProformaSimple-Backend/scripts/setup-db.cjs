const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

const BASE_TEMPLATES = [
  {
    codigo: 'moderna_profab',
    nombre: 'Moderna Salcot',
    subtitulo: 'Limpia y rápida para servicios técnicos',
    descripcion:
      'Encabezado moderno con íconos de contacto, bloque de trabajo y formas de pago visuales (SINPE / IBAN). Ideal para técnicos independientes.',
    tier: 'GRATIS',
    color_defecto: '#1f2937',
    etiquetas: JSON.stringify(['Servicios', 'SINPE / IBAN', 'Minimalista']),
    config_defecto: JSON.stringify({ mostrarPrecioUnitario: true }),
    orden: 1,
  },
  {
    codigo: 'clasica_corporativa',
    nombre: 'Clásica Corporativa',
    subtitulo: 'Formato empresarial completo tipo Excel',
    descripcion:
      'Incluye razón social, cédula jurídica, bloque "Cotizar para", franja de Vendedor / Orden de compra / Medio de envío / Términos, cuadro de pago y nota legal en rojo.',
    tier: 'GRATIS',
    color_defecto: '#1f2937',
    etiquetas: JSON.stringify(['Empresas', 'Licitaciones', 'Cédula jurídica']),
    config_defecto: JSON.stringify({ mostrarPrecioUnitario: true, ordenCompraDefecto: 'No hay' }),
    orden: 2,
  },
  {
    codigo: 'proforma_comercial',
    nombre: 'Proforma Comercial',
    subtitulo: 'Tabla formal con entrega y responsable',
    descripcion:
      'Diseño tipo factura proforma tradicional con cuadrícula de cliente, condiciones de pago, responsable, tiempo y lugar de entrega.',
    tier: 'GRATIS',
    color_defecto: '#4b5563',
    etiquetas: JSON.stringify(['Comercial', 'Entregas', 'Proveedores']),
    config_defecto: JSON.stringify({
      mostrarPrecioUnitario: true,
      terminosDefecto: 'A convenir',
      lugarEntregaDefecto: 'Donde indique el cliente',
    }),
    orden: 3,
  },
];

async function ensureNewTables(connection) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS plantillas (
      id              BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador único de la plantilla PDF',
      usuario_id      BIGINT NULL COMMENT 'NULL = plantilla global; con usuarios.id = plantilla privada a medida',
      codigo          VARCHAR(40) NULL COMMENT 'Clave técnica del renderizador en el frontend',
      nombre          VARCHAR(100) NULL COMMENT 'Nombre comercial mostrado en el carrusel',
      subtitulo       VARCHAR(150) NULL COMMENT 'Subtítulo breve mostrado en la tarjeta del carrusel',
      descripcion     TEXT NULL COMMENT 'Explicación de los bloques incluidos en la plantilla',
      tier            VARCHAR(10) NULL COMMENT 'Nivel de plan requerido: GRATIS | PRO',
      color_defecto   VARCHAR(20) NULL COMMENT 'Color hexadecimal nativo de la plantilla',
      etiquetas       TEXT NULL COMMENT 'Arreglo JSON de etiquetas visuales para el carrusel',
      config_defecto  TEXT NULL COMMENT 'JSON con preferencias por defecto de la plantilla',
      orden           INT NULL COMMENT 'Posición de ordenamiento visual en el carrusel',
      created_by      BIGINT NULL COMMENT 'ID del usuario que creó la plantilla',
      modified_by     BIGINT NULL COMMENT 'ID del usuario que modificó la plantilla',
      date_created    DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha y hora de creación',
      date_modified   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Fecha y hora de última modificación',
      is_active       TINYINT(1) DEFAULT 1 COMMENT 'Borrado lógico: 1=Disponible, 0=Desactivada',
      KEY idx_plantillas_codigo (codigo),
      KEY idx_plantillas_usuario_orden (usuario_id, orden)
    ) ENGINE=InnoDB COMMENT='Catálogo escalable de plantillas PDF globales y personalizadas'
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS cotizacion_metadatos (
      id                 BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT 'Identificador único del registro de metadatos',
      cotizacion_id      BIGINT NULL COMMENT 'ID de la cotización asociada (cotizaciones.id, relación 1 a 1)',
      plantilla_codigo   VARCHAR(40) NULL COMMENT 'Snapshot del código técnico de plantilla al emitir',
      cliente_codigo     VARCHAR(50) NULL COMMENT 'Snapshot del Id. de cliente o cédula al emitir',
      cliente_compania   VARCHAR(150) NULL COMMENT 'Snapshot de la compañía del cliente al emitir',
      cliente_direccion  VARCHAR(255) NULL COMMENT 'Snapshot de la dirección del cliente al emitir',
      cliente_ciudad     VARCHAR(100) NULL COMMENT 'Snapshot de la ciudad del cliente al emitir',
      cliente_correo     VARCHAR(254) NULL COMMENT 'Snapshot del correo del cliente al emitir',
      vendedor           VARCHAR(100) NULL COMMENT 'Vendedor o Preparado por de esta cotización',
      orden_compra       VARCHAR(80) NULL COMMENT 'Número de orden de compra o referencia del cliente',
      medio_envio        VARCHAR(100) NULL COMMENT 'Medio de envío o modalidad de entrega',
      terminos           VARCHAR(150) NULL COMMENT 'Términos o condiciones comerciales',
      nota_legal         TEXT NULL COMMENT 'Snapshot de la nota legal destacada al pie del PDF',
      datos_extra        TEXT NULL COMMENT 'JSON extensible para campos de futuras plantillas/industrias',
      created_by         BIGINT NULL COMMENT 'ID del usuario que creó el registro',
      modified_by        BIGINT NULL COMMENT 'ID del usuario que modificó el registro',
      date_created       DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha y hora de creación',
      date_modified      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Fecha y hora de última modificación',
      is_active          TINYINT(1) DEFAULT 1 COMMENT 'Borrado lógico: 1=Activo, 0=Inactivo',
      KEY idx_cot_meta_cotizacion (cotizacion_id)
    ) ENGINE=InnoDB COMMENT='Metadatos comerciales, datos de plantilla y snapshot extendido del cliente por cotización'
  `);

  for (const tpl of BASE_TEMPLATES) {
    const [exists] = await connection.query(
      'SELECT id FROM plantillas WHERE codigo = ? AND usuario_id IS NULL AND is_active = 1 LIMIT 1',
      [tpl.codigo],
    );
    if (exists.length === 0) {
      await connection.query(
        `INSERT INTO plantillas (usuario_id, codigo, nombre, subtitulo, descripcion, tier, color_defecto, etiquetas, config_defecto, orden, is_active)
         VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          tpl.codigo,
          tpl.nombre,
          tpl.subtitulo,
          tpl.descripcion,
          tpl.tier,
          tpl.color_defecto,
          tpl.etiquetas,
          tpl.config_defecto,
          tpl.orden,
        ],
      );
    }
  }
}

async function migrateSchemaColumns(connection) {
  await ensureNewTables(connection);

  const columns = [
    ['negocios', 'plantilla_id', "BIGINT NULL COMMENT 'ID de la plantilla PDF fija del negocio (plantillas.id)'"],
    ['negocios', 'razon_social', "VARCHAR(150) NULL COMMENT 'Razón social o nombre legal de la empresa o persona física'"],
    ['negocios', 'cedula_juridica', "VARCHAR(40) NULL COMMENT 'Identificación fiscal del emisor (cédula jurídica, física, RFC, NIT, RUC)'"],
    ['negocios', 'correo', "VARCHAR(254) NULL COMMENT 'Correo electrónico comercial mostrado en los documentos'"],
    ['negocios', 'direccion', "VARCHAR(255) NULL COMMENT 'Dirección física o comercial mostrada en los documentos'"],
    ['negocios', 'vendedor_defecto', "VARCHAR(100) NULL COMMENT 'Vendedor o responsable por defecto que prepara las cotizaciones'"],
    ['negocios', 'nota_legal_defecto', "TEXT NULL COMMENT 'Nota legal destacada al pie del PDF por defecto'"],
    ['negocios', 'color_primario', "VARCHAR(20) NULL COMMENT 'Color hexadecimal de acento opcional para la plantilla'"],
    ['negocios', 'plantilla_config', "TEXT NULL COMMENT 'JSON extensible con preferencias y defaults específicos de plantilla'"],
    ['clientes', 'codigo_cliente', "VARCHAR(50) NULL COMMENT 'Código interno, Id. de cliente o cédula del cliente'"],
    ['clientes', 'compania', "VARCHAR(150) NULL COMMENT 'Empresa, institución o asociación del cliente'"],
    ['clientes', 'direccion', "VARCHAR(255) NULL COMMENT 'Dirección física del cliente'"],
    ['clientes', 'ciudad', "VARCHAR(100) NULL COMMENT 'Ciudad, cantón o provincia del cliente'"],
    ['clientes', 'correo', "VARCHAR(254) NULL COMMENT 'Correo electrónico del cliente'"],
    ['cotizaciones', 'plantilla_id', "BIGINT NULL COMMENT 'Snapshot histórico de la plantilla (plantillas.id) usada al emitir'"],
    ['cotizaciones', 'descripcion_general', "TEXT NULL COMMENT 'Descripción general, comentarios o instrucciones especiales'"],
    ['cotizaciones', 'otros_monto', "DECIMAL(14,2) NULL COMMENT 'Cargos adicionales opcionales (flete, envío, recargos)'"],
    ['cotizacion_items', 'cantidad', 'DECIMAL(12,3) NULL'],
    ['cotizacion_items', 'precio_unitario', 'DECIMAL(14,2) NULL'],
  ];

  for (const [table, column, definition] of columns) {
    const [existing] = await connection.query(
      'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
      [table, column],
    );
    if (existing.length === 0) {
      await connection.query('ALTER TABLE ?? ADD COLUMN ?? ' + definition, [table, column]);
    }
  }

  // Backfill plantilla_id en negocios existentes si aún está NULL
  await connection.query(`
    UPDATE negocios n
    LEFT JOIN plantillas p ON p.codigo = 'moderna_profab' AND p.usuario_id IS NULL AND p.is_active = 1
    SET n.plantilla_id = p.id
    WHERE n.plantilla_id IS NULL
  `);

  // Backfill plantilla_id en cotizaciones existentes si aún está NULL
  await connection.query(`
    UPDATE cotizaciones c
    LEFT JOIN plantillas p ON p.codigo = 'moderna_profab' AND p.usuario_id IS NULL AND p.is_active = 1
    SET c.plantilla_id = p.id
    WHERE c.plantilla_id IS NULL
  `);
}

async function run() {
  const rootDir = path.resolve(__dirname, '..');
  loadEnvFile(path.join(rootDir, '.env'));

  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USERNAME || 'root';
  const password = process.env.DB_PASSWORD ?? '';
  const useSsl = String(process.env.DB_SSL || 'false').toLowerCase() === 'true';

  const schemaSql = fs.readFileSync(
    path.join(rootDir, 'database', '01_SCHEMA.sql'),
    'utf8',
  );
  const seedSql = fs.readFileSync(
    path.join(rootDir, 'database', '02_SEED_PRUEBAS.sql'),
    'utf8',
  );

  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
    charset: 'utf8mb4',
    ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  });

  try {
    console.log(`Conectado a MySQL en ${host}:${port} como ${user}...`);
    if (process.argv.includes('--migrate-only')) {
      await connection.query('USE ??', [process.env.DB_DATABASE || 'proformasimple']);
      await migrateSchemaColumns(connection);
      console.log('Esquema de Salcot actualizado (incluye plantillas y cotizacion_metadatos).');
      return;
    }
    await connection.query(schemaSql);
    await migrateSchemaColumns(connection);
    console.log('✓ 01_SCHEMA.sql ejecutado correctamente.');

    if (!process.argv.includes('--schema-only')) {
      await connection.query(seedSql);
      console.log('✓ 02_SEED_PRUEBAS.sql ejecutado correctamente.');
    }

    console.log('\nBase de datos proformasimple lista (10 tablas modulares).');
    console.log('Usuarios de prueba (contraseña: Demo1234!):');
    console.log('  - demo@profab.app        (Plan GRATIS - Taller Frío Express - Moderna Profab)');
    console.log('  - pro@profab.app         (Plan PRO    - Electricidad y Mantenimiento Solís)');
    console.log('  - extintores@profab.app  (Plan PRO    - Extintores Siquirres / DIPAU E.I.R.L - Clásica Corporativa)');
  } finally {
    await connection.end();
  }
}

run().catch((err) => {
  console.error('Error al inicializar la base de datos:', err.message);
  process.exitCode = 1;
});
