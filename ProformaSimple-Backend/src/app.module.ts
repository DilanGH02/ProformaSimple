import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnvironment } from './config/environment';
import { DatabaseModule } from './database/database.module';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClientesModule } from './modules/clientes/clientes.module';
import { CotizacionesModule } from './modules/cotizaciones/cotizaciones.module';
import { HealthModule } from './modules/health/health.module';
import { InventarioModule } from './modules/inventario/inventario.module';
import { NegociosModule } from './modules/negocios/negocios.module';
import { PlantillasModule } from './modules/plantillas/plantillas.module';
import { StorageModule } from './modules/storage/storage.module';
import { SuscripcionesModule } from './modules/suscripciones/suscripciones.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 240 }]),
    DatabaseModule,
    StorageModule,
    AuthModule,
    AdminModule,
    PlantillasModule,
    NegociosModule,
    ClientesModule,
    SuscripcionesModule,
    CotizacionesModule,
    InventarioModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
