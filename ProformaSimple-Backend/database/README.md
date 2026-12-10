# Base de datos Profab (ProformaSimple) — MySQL 8+

Esta carpeta contiene los scripts SQL listos para ejecutar en **MySQL 8+** (MySQL Workbench, DBeaver o CLI) o mediante el script de Node incluido en el backend.

## Archivos

1. [`01_SCHEMA.sql`](./01_SCHEMA.sql): Crea la base de datos `proformasimple` y las 8 tablas con comentarios (`COMMENT`) en cada tabla y columna.
   - Sigue el estándar de restricciones mínimas (clave primaria + auditoría `created_by`, `modified_by`, `date_created`, `date_modified`, `is_active`).
   - Las validaciones de unicidad, montos, estados y relaciones multi-tenant por `usuario_id` se aplican en el backend NestJS.
2. [`02_SEED_PRUEBAS.sql`](./02_SEED_PRUEBAS.sql): Inserta datos realistas de prueba (2 técnicos, 6 clientes, 7 cotizaciones en estados `PENDIENTE`, `APROBADA`, `PAGADA` y `RECHAZADA`, líneas de detalle, abonos y suscripciones `GRATIS` y `PRO`).

## Ejecución rápida desde el backend

Con MySQL encendido y las credenciales en `ProformaSimple-Backend/.env`:

```bash
npm run db:setup
```

Para actualizar una base existente sin cargar datos de prueba, ejecuta `npm run db:migrate` desde el backend.

## Credenciales de prueba incluidas en el Seed

| Cuenta | Correo | Contraseña | Plan | Moneda |
|---|---|---|---|---|
| Taller Frío Express | `demo@profab.app` | `Demo1234!` | GRATIS (5 docs/mes) | CRC (`₡`) |
| Electricidad y Mantenimiento Solís | `pro@profab.app` | `Demo1234!` | PRO (ilimitado) | USD (`$`) |
