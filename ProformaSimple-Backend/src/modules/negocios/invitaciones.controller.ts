import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthRequest } from '../../common/auth-request';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AceptarInvitacionDto } from './dto/negocio.dto';
import { NegociosService } from './negocios.service';

@Controller('invitaciones')
export class InvitacionesController {
  constructor(private readonly negocios: NegociosService) {}

  @Get('info/:codigo')
  obtenerInfo(@Param('codigo') codigo: string) {
    return this.negocios.obtenerPreviewInvitacion(codigo);
  }

  @Post('aceptar')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  aceptar(@Req() req: AuthRequest, @Body() dto: AceptarInvitacionDto) {
    return this.negocios.aceptarInvitacionAutenticado(req.user.id, dto.codigo);
  }
}
