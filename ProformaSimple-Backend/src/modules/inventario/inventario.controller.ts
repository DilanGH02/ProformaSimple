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
import {
  CreateCatalogoItemDto,
  CreateEquipoDto,
  CreateEquipoEventoDto,
  CreateMovimientoStockDto,
  UpdateCatalogoItemDto,
  UpdateEquipoDto,
  UpdateEquipoEventoDto,
} from './dto/inventario.dto';
import { InventarioService } from './inventario.service';

@Controller('inventario')
@UseGuards(JwtAuthGuard, TenantGuard)
export class InventarioController {
  constructor(private readonly inventario: InventarioService) {}

  // --- Catálogo (Productos y Servicios) ---
  @Get('catalogo')
  listarCatalogo(
    @Req() req: AuthRequest,
    @Query('tipo') tipo?: string,
    @Query('q') q?: string,
  ) {
    return this.inventario.listarCatalogo(req.tenant.negocioId, tipo, q);
  }

  @Get('catalogo/:id')
  obtenerCatalogoItem(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.inventario.obtenerCatalogoItem(req.tenant.negocioId, id);
  }

  @Post('catalogo')
  @Roles('DUENO', 'ADMIN')
  crearCatalogoItem(
    @Req() req: AuthRequest,
    @Body() dto: CreateCatalogoItemDto,
  ) {
    return this.inventario.crearCatalogoItem(req.tenant, req.user.id, dto);
  }

  @Patch('catalogo/:id')
  @Roles('DUENO', 'ADMIN')
  actualizarCatalogoItem(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateCatalogoItemDto,
  ) {
    return this.inventario.actualizarCatalogoItem(
      req.tenant,
      req.user.id,
      id,
      dto,
    );
  }

  @Post('catalogo/:id/movimientos')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  registrarMovimiento(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateMovimientoStockDto,
  ) {
    return this.inventario.registrarMovimientoStock(
      req.tenant,
      req.user.id,
      id,
      dto,
    );
  }

  @Delete('catalogo/:id')
  @Roles('DUENO', 'ADMIN')
  eliminarCatalogoItem(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.inventario.eliminarCatalogoItem(
      req.tenant.negocioId,
      req.user.id,
      id,
    );
  }

  // --- Equipos QR (1 a 1) ---
  @Get('equipos')
  listarEquipos(
    @Req() req: AuthRequest,
    @Query('estado') estado?: string,
    @Query('q') q?: string,
  ) {
    return this.inventario.listarEquipos(req.tenant.negocioId, estado, q);
  }

  @Get('equipos/:id')
  obtenerEquipo(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.inventario.obtenerEquipo(req.tenant.negocioId, id);
  }

  @Post('equipos')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  crearEquipo(@Req() req: AuthRequest, @Body() dto: CreateEquipoDto) {
    return this.inventario.crearEquipo(req.tenant, req.user.id, dto);
  }

  @Patch('equipos/:id')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  actualizarEquipo(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateEquipoDto,
  ) {
    return this.inventario.actualizarEquipo(req.tenant, req.user.id, id, dto);
  }

  @Post('equipos/:id/historial')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  registrarEventoEquipo(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateEquipoEventoDto,
  ) {
    return this.inventario.registrarEventoEquipo(
      req.tenant,
      req.user.id,
      id,
      dto,
    );
  }

  @Patch('equipos/:id/historial/:eventoId')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  actualizarEventoEquipo(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Param('eventoId', ParseIdPipe) eventoId: number,
    @Body() dto: UpdateEquipoEventoDto,
  ) {
    return this.inventario.actualizarEventoEquipo(
      req.tenant,
      req.user.id,
      id,
      eventoId,
      dto,
    );
  }

  @Delete('equipos/:id/historial/:eventoId')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  eliminarEventoEquipo(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Param('eventoId', ParseIdPipe) eventoId: number,
  ) {
    return this.inventario.eliminarEventoEquipo(
      req.tenant,
      req.user.id,
      id,
      eventoId,
    );
  }

  @Delete('equipos/:id')
  @Roles('DUENO', 'ADMIN')
  eliminarEquipo(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.inventario.eliminarEquipo(
      req.tenant.negocioId,
      req.user.id,
      id,
    );
  }
}
