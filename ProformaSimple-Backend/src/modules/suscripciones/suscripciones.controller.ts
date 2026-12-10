import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthRequest } from '../../common/auth-request';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CambiarPlanDto } from './dto/suscripcion.dto';
import { SuscripcionesService } from './suscripciones.service';

@Controller('suscripcion')
@UseGuards(JwtAuthGuard)
export class SuscripcionesController {
  constructor(private readonly suscripciones: SuscripcionesService) {}

  @Get()
  obtener(@Req() req: AuthRequest) {
    return this.suscripciones.obtenerEstado(req.user.id);
  }

  @Post('cambiar-plan')
  cambiarPlan(@Req() req: AuthRequest, @Body() dto: CambiarPlanDto) {
    return this.suscripciones.cambiarPlan(req.user.id, dto);
  }
}
