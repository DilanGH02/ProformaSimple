import { Module } from '@nestjs/common';
import { InventarioController } from './inventario.controller';
import { InventarioService } from './inventario.service';
import { PublicEquiposController } from './public-equipos.controller';

@Module({
  controllers: [InventarioController, PublicEquiposController],
  providers: [InventarioService],
  exports: [InventarioService],
})
export class InventarioModule {}
