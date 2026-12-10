import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthRequest } from '../../common/auth-request';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateNegocioDto } from './dto/negocio.dto';
import { NegociosService } from './negocios.service';

@Controller('negocio')
@UseGuards(JwtAuthGuard)
export class NegociosController {
  constructor(private readonly negocios: NegociosService) {}

  @Get()
  obtener(@Req() req: AuthRequest) {
    return this.negocios.obtenerPorUsuario(req.user.id);
  }

  @Patch()
  actualizar(@Req() req: AuthRequest, @Body() dto: UpdateNegocioDto) {
    return this.negocios.actualizar(req.user.id, dto, false);
  }

  @Post('onboarding')
  completarOnboarding(@Req() req: AuthRequest, @Body() dto: UpdateNegocioDto) {
    return this.negocios.actualizar(req.user.id, dto, true);
  }
}
