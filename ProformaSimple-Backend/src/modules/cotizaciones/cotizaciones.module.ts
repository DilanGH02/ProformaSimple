import { Module } from '@nestjs/common';
import { PlantillasModule } from '../plantillas/plantillas.module';
import { SuscripcionesModule } from '../suscripciones/suscripciones.module';
import { CotizacionesController } from './cotizaciones.controller';
import { CotizacionesService } from './cotizaciones.service';

@Module({
  imports: [SuscripcionesModule, PlantillasModule],
  controllers: [CotizacionesController],
  providers: [CotizacionesService],
  exports: [CotizacionesService],
})
export class CotizacionesModule {}
