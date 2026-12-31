import { Controller, Get, Param } from '@nestjs/common';
import { InventarioService } from './inventario.service';

@Controller('public/equipos')
export class PublicEquiposController {
  constructor(private readonly inventario: InventarioService) {}

  @Get(':token')
  obtenerFicha(@Param('token') token: string) {
    return this.inventario.obtenerFichaPublicaQr(token);
  }
}
