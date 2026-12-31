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
import { Roles } from '../../common/decorators/roles.decorator';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { CotizacionesService } from './cotizaciones.service';
import {
  CreateAbonoDto,
  CreateCotizacionDto,
  UpdateCotizacionDto,
  UpdateEstadoCotizacionDto,
} from './dto/cotizacion.dto';

@Controller('cotizaciones')
@UseGuards(JwtAuthGuard, TenantGuard)
export class CotizacionesController {
  constructor(private readonly cotizaciones: CotizacionesService) {}

  @Get('resumen')
  resumen(@Req() req: AuthRequest) {
    return this.cotizaciones.obtenerResumen(req.tenant, req.user.id);
  }

  @Get('items-frecuentes')
  itemsFrecuentes(@Req() req: AuthRequest) {
    return this.cotizaciones.obtenerItemsFrecuentes(req.tenant, req.user.id);
  }

  @Get()
  listar(
    @Req() req: AuthRequest,
    @Query('filtro') filtro?: string,
    @Query('q') q?: string,
    @Query('creadoPor') creadoPor?: string,
  ) {
    const creadorFilter =
      creadoPor && /^\d+$/.test(creadoPor.trim())
        ? Number(creadoPor.trim())
        : undefined;
    return this.cotizaciones.listar(
      req.tenant,
      req.user.id,
      filtro,
      q,
      creadorFilter,
    );
  }

  @Get(':id')
  detalle(@Req() req: AuthRequest, @Param('id', ParseIdPipe) id: number) {
    return this.cotizaciones.obtenerDetalle(req.tenant, req.user.id, id);
  }

  @Post()
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  crear(@Req() req: AuthRequest, @Body() dto: CreateCotizacionDto) {
    return this.cotizaciones.crear(req.tenant, req.user.id, dto);
  }

  @Patch(':id')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  actualizar(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateCotizacionDto,
  ) {
    return this.cotizaciones.actualizar(req.tenant, req.user.id, id, dto);
  }

  @Patch(':id/estado')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  actualizarEstado(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateEstadoCotizacionDto,
  ) {
    return this.cotizaciones.actualizarEstado(req.tenant, req.user.id, id, dto);
  }

  @Delete(':id')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  eliminar(@Req() req: AuthRequest, @Param('id', ParseIdPipe) id: number) {
    return this.cotizaciones.eliminar(req.tenant, req.user.id, id);
  }

  @Post(':id/abonos')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  registrarAbono(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateAbonoDto,
  ) {
    return this.cotizaciones.registrarAbono(req.tenant, req.user.id, id, dto);
  }

  @Delete(':id/abonos/:abonoId')
  @Roles('DUENO', 'ADMIN')
  anularAbono(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Param('abonoId', ParseIdPipe) abonoId: number,
  ) {
    return this.cotizaciones.anularAbono(
      req.tenant,
      req.user.id,
      id,
      abonoId,
    );
  }
}
