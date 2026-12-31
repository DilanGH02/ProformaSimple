import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthRequest } from '../../common/auth-request';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { CambiarPlanDto } from './dto/suscripcion.dto';
import { SuscripcionesService } from './suscripciones.service';

@Controller('suscripcion')
@UseGuards(JwtAuthGuard, TenantGuard)
export class SuscripcionesController {
  constructor(private readonly suscripciones: SuscripcionesService) {}

  @Get()
  obtener(@Req() req: AuthRequest) {
    return this.suscripciones.obtenerEstado(req.tenant.negocioId, req.user.id);
  }

  @Post('cambiar-plan')
  @Roles('DUENO', 'ADMIN')
  cambiarPlan(@Req() req: AuthRequest, @Body() dto: CambiarPlanDto) {
    return this.suscripciones.cambiarPlan(
      req.tenant.negocioId,
      req.user.id,
      dto,
    );
  }
}
