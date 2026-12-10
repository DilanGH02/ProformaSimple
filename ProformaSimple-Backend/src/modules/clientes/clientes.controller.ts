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
import { ClientesService } from './clientes.service';
import { CreateClienteDto, UpdateClienteDto } from './dto/cliente.dto';

@Controller('clientes')
@UseGuards(JwtAuthGuard)
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  @Get()
  listar(@Req() req: AuthRequest, @Query('q') q?: string) {
    return this.clientes.listar(req.user.id, q);
  }

  @Post()
  crear(@Req() req: AuthRequest, @Body() dto: CreateClienteDto) {
    return this.clientes.crear(req.user.id, dto);
  }

  @Patch(':id')
  actualizar(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateClienteDto,
  ) {
    return this.clientes.actualizar(req.user.id, id, dto);
  }

  @Delete(':id')
  eliminar(@Req() req: AuthRequest, @Param('id', ParseIdPipe) id: number) {
    return this.clientes.eliminar(req.user.id, id);
  }
}
