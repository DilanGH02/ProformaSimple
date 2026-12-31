import { Module } from '@nestjs/common';
import { PlantillasModule } from '../plantillas/plantillas.module';
import { InvitacionesController } from './invitaciones.controller';
import { NegociosController } from './negocios.controller';
import { NegociosService } from './negocios.service';

@Module({
  imports: [PlantillasModule],
  controllers: [NegociosController, InvitacionesController],
  providers: [NegociosService],
  exports: [NegociosService],
})
export class NegociosModule {}
