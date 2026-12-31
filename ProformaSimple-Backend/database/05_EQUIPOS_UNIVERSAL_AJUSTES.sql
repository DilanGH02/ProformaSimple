-- =============================================================================
-- SALCOT - Migración 05: Ajustes universales para Equipos QR
-- =============================================================================
-- Usar SOLO si ya habías ejecutado 04_MULTITENANT_INVENTARIO.sql anteriormente.
-- Si aún no ejecutas el 04, estas columnas ya vienen incluidas en el 04.
-- Cada ALTER TABLE lleva 1 sola operación para compatibilidad con TiDB Cloud.
-- =============================================================================

USE salcot;

ALTER TABLE equipos MODIFY COLUMN CATEGORIA VARCHAR(60) NULL
  COMMENT 'Categoría operativa del activo (libre o común)';

ALTER TABLE equipos ADD COLUMN NUMERO_PLACA VARCHAR(60) NULL
  COMMENT 'Número de placa o código de activo interno/cliente (opcional)' AFTER SERIE;

ALTER TABLE equipos ADD COLUMN FECHA_FABRICACION DATE NULL
  COMMENT 'Fecha de fabricación del equipo o cilindro (opcional, YYYY-MM-DD)' AFTER NUMERO_PLACA;

ALTER TABLE equipos ADD COLUMN PROXIMA_ACCION VARCHAR(120) NULL
  COMMENT 'Qué corresponde hacer en el próximo mantenimiento/vencimiento' AFTER PROXIMO_VENCIMIENTO;
