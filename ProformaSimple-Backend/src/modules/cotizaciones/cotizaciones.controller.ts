import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthRequest } from '../../common/auth-request';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CotizacionesService } from './cotizaciones.service';
import {
  CreateAbonoDto,
  CreateCotizacionDto,
  UpdateCotizacionDto,
  UpdateEstadoCotizacionDto,
} from './dto/cotizacion.dto';

@Controller('cotizaciones')
@UseGuards(JwtAuthGuard)
export class CotizacionesController {
  constructor(private readonly cotizaciones: CotizacionesService) {}

  @Get('resumen')
  resumen(@Req() req: AuthRequest) {
    return this.cotizaciones.obtenerResumen(req.user.id);
  }

  @Get()
  listar(
    @Req() req: AuthRequest,
    @Query('filtro') filtro?: string,
    @Query('q') q?: string,
  ) {
    return this.cotizaciones.listar(req.user.id, filtro, q);
  }

  @Get(':id')
  detalle(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.cotizaciones.obtenerDetalle(req.user.id, id);
  }

  @Post()
  crear(@Req() req: AuthRequest, @Body() dto: CreateCotizacionDto) {
    return this.cotizaciones.crear(req.user.id, dto);
  }

  @Patch(':id')
  actualizar(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateCotizacionDto,
  ) {
    return this.cotizaciones.actualizar(req.user.id, id, dto);
  }

  @Patch(':id/estado')
  actualizarEstado(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateEstadoCotizacionDto,
  ) {
    return this.cotizaciones.actualizarEstado(req.user.id, id, dto);
  }

  @Delete(':id')
  eliminar(@Req() req: AuthRequest, @Param('id', ParseIdPipe) id: number) {
    return this.cotizaciones.eliminar(req.user.id, id);
  }

  @Post(':id/abonos')
  registrarAbono(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateAbonoDto,
  ) {
    return this.cotizaciones.registrarAbono(req.user.id, id, dto);
  }

  @Delete(':id/abonos/:abonoId')
  anularAbono(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Param('abonoId', ParseIdPipe) abonoId: number,
  ) {
    return this.cotizaciones.anularAbono(req.user.id, id, abonoId);
  }
}
