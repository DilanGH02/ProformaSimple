import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthRequest } from '../../common/auth-request';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlantillasService } from './plantillas.service';

@Controller('plantillas')
@UseGuards(JwtAuthGuard)
export class PlantillasController {
  constructor(private readonly plantillas: PlantillasService) {}

  @Get()
  listar(@Req() req: AuthRequest) {
    return this.plantillas.listarDisponibles(req.user.id);
  }
}
