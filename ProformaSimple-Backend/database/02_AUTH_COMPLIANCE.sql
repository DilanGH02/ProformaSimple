-- =============================================================================
-- SALCOT - Migración 02: Cumplimiento legal, términos y eliminación de cuenta
-- Compatible con MySQL 8+ y TiDB Cloud (3 ALTER separados para TiDB)
-- =============================================================================
-- Ejecutar sobre la base de datos `salcot` (local y TiDB Cloud).
-- Nota: la tabla `recuperaciones_contrasena` ya existe desde 01_SCHEMA.sql,
-- por lo que únicamente se agregan las columnas de auditoría legal en `usuarios`.
-- =============================================================================

USE salcot;

ALTER TABLE usuarios
  ADD COLUMN TERMINOS_ACEPTADOS_AT DATETIME NULL
    COMMENT 'Fecha y hora en que el usuario aceptó los Términos de uso y la Política de privacidad'
    AFTER ULTIMO_ACCESO;

ALTER TABLE usuarios
  ADD COLUMN TERMINOS_VERSION VARCHAR(20) NULL
    COMMENT 'Versión de los Términos de uso y Política de privacidad aceptados (ej. 2026-01)'
    AFTER TERMINOS_ACEPTADOS_AT;

ALTER TABLE usuarios
  ADD COLUMN FECHA_ELIMINACION DATETIME NULL
    COMMENT 'Fecha y hora en que el usuario solicitó la eliminación definitiva de su cuenta'
    AFTER TERMINOS_VERSION;
