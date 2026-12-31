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
import { ClientesService } from './clientes.service';
import { CreateClienteDto, UpdateClienteDto } from './dto/cliente.dto';

@Controller('clientes')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  @Get()
  listar(@Req() req: AuthRequest, @Query('q') q?: string) {
    return this.clientes.listar(req.tenant.negocioId, q);
  }

  @Post()
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  crear(@Req() req: AuthRequest, @Body() dto: CreateClienteDto) {
    return this.clientes.crear(req.tenant.negocioId, req.user.id, dto);
  }

  @Patch(':id')
  @Roles('DUENO', 'ADMIN', 'TECNICO')
  actualizar(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateClienteDto,
  ) {
    return this.clientes.actualizar(req.tenant.negocioId, req.user.id, id, dto);
  }

  @Delete(':id')
  @Roles('DUENO', 'ADMIN')
  eliminar(@Req() req: AuthRequest, @Param('id', ParseIdPipe) id: number) {
    return this.clientes.eliminar(req.tenant.negocioId, req.user.id, id);
  }
}
