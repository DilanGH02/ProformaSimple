# Profab (ProformaSimple)

Aplicación web progresiva (PWA) **mobile-first** y completamente responsiva para desktop, pensada para que técnicos independientes y talleres pequeños puedan crear proformas en PDF en menos de 30 segundos, compartirlas por WhatsApp y llevar el control de abonos parciales ("tarjeta de saldos") hasta emitir el recibo cancelado.

## Arquitectura del proyecto

Sigue el estándar modular de **UpNes / Diex / KapiBook**:

- **`ProformaSimple-Backend`** (NestJS 11 + TypeORM + MySQL 8 + JWT + Helmet + ValidationPipe)
  - `database/01_SCHEMA.sql`: Esquema completo de 8 tablas con comentarios (`COMMENT`) en cada tabla y columna.
  - `database/02_SEED_PRUEBAS.sql`: Datos de prueba realistas (2 técnicos, 6 clientes, 7 cotizaciones en todos los estados, ítems, abonos y suscripciones).
  - `scripts/setup-db.cjs`: Inicializador de esquema + datos de prueba (`npm run db:setup`).
  - `src/modules/`: `auth`, `negocios`, `clientes`, `cotizaciones` (incluye abonos y totales transaccionales), `suscripciones` y `health`.
- **`ProformaSimple-Frontend`** (React 19 + Vite 7 + Tailwind CSS v4 + jsPDF + Lucide Icons + PWA Manifest)
  - Navegación dual: **barra inferior fija** en móvil + **sidebar lateral** en desktop.
  - Generación de PDF 100% en cliente con título dinámico (`PROFORMA`, `ESTADO DE CUENTA / COMPROBANTE DE ABONO`, `RECIBO DE DINERO / CANCELADO` + sello `PAGADO`), recibo individual por abono y envío directo con Web Share API / WhatsApp.

## Puesta en marcha

1. **Base de datos (MySQL 8+)**
   Asegúrate de tener MySQL encendido y revisa las credenciales en `ProformaSimple-Backend/.env` (copia de `.env.example`). Luego ejecuta:
   ```bash
   cd ProformaSimple-Backend
   npm run db:setup
   ```
   *(También puedes ejecutar manualmente `database/01_SCHEMA.sql` y `database/02_SEED_PRUEBAS.sql` en MySQL Workbench o DBeaver).*

2. **Backend (puerto 3010)**
   ```bash
   cd ProformaSimple-Backend
   npm run start:dev
   ```

3. **Frontend (puerto 5173)**
   ```bash
   cd ProformaSimple-Frontend
   npm run dev
   ```
   Abre [http://localhost:5173](http://localhost:5173).

## Usuarios de prueba incluidos

- **Plan Gratis (5 docs/mes, CRC `₡`)**: `demo@profab.app` / `Demo1234!` — *Taller Frío Express*
- **Plan Pro (ilimitado, USD `$`)**: `pro@profab.app` / `Demo1234!` — *Electricidad y Mantenimiento Solís*
