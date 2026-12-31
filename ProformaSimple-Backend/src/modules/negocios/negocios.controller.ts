import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthRequest } from '../../common/auth-request';
import { Roles } from '../../common/decorators/roles.decorator';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import {
  MAX_LOGO_UPLOAD_BYTES,
  UploadedImageFile,
} from '../storage/storage.service';
import {
  CambiarNegocioActivoDto,
  CrearNegocioPropioDto,
  CreateInvitacionDto,
  EliminarNegocioDto,
  UpdateMiembroDto,
  UpdateNegocioDto,
} from './dto/negocio.dto';
import { NegociosService } from './negocios.service';

@Controller('negocio')
@UseGuards(JwtAuthGuard, TenantGuard)
export class NegociosController {
  constructor(private readonly negocios: NegociosService) {}

  @Get()
  obtener(@Req() req: AuthRequest) {
    return this.negocios.obtenerPorNegocio(
      req.tenant.negocioId,
      req.tenant.rol,
    );
  }

  @Patch()
  @Roles('DUENO', 'ADMIN')
  actualizar(@Req() req: AuthRequest, @Body() dto: UpdateNegocioDto) {
    return this.negocios.actualizar(
      req.tenant.negocioId,
      req.user.id,
      req.tenant.rol,
      dto,
      false,
    );
  }

  @Post('onboarding')
  @Roles('DUENO', 'ADMIN')
  completarOnboarding(@Req() req: AuthRequest, @Body() dto: UpdateNegocioDto) {
    return this.negocios.actualizar(
      req.tenant.negocioId,
      req.user.id,
      req.tenant.rol,
      dto,
      true,
    );
  }

  @Post('cambiar-activo')
  @HttpCode(HttpStatus.OK)
  cambiarNegocioActivo(
    @Req() req: AuthRequest,
    @Body() dto: CambiarNegocioActivoDto,
  ) {
    return this.negocios.cambiarNegocioActivo(req.user.id, dto.negocioId);
  }

  @Post('nuevo')
  crearNegocioPropio(
    @Req() req: AuthRequest,
    @Body() dto: CrearNegocioPropioDto,
  ) {
    return this.negocios.crearNegocioPropio(req.user.id, dto);
  }

  @Delete()
  @Roles('DUENO')
  @HttpCode(HttpStatus.OK)
  eliminarNegocioActivo(
    @Req() req: AuthRequest,
    @Body() dto: EliminarNegocioDto,
  ) {
    return this.negocios.eliminarNegocioPropio(
      req.tenant.negocioId,
      req.user.id,
      dto,
    );
  }

  @Post('logo')
  @Roles('DUENO', 'ADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_LOGO_UPLOAD_BYTES },
    }),
  )
  subirLogo(
    @Req() req: AuthRequest,
    @UploadedFile() file: UploadedImageFile,
  ) {
    return this.negocios.subirLogo(
      req.tenant.negocioId,
      req.user.id,
      req.tenant.rol,
      file,
    );
  }

  @Delete('logo')
  @Roles('DUENO', 'ADMIN')
  eliminarLogo(@Req() req: AuthRequest) {
    return this.negocios.eliminarLogo(
      req.tenant.negocioId,
      req.user.id,
      req.tenant.rol,
    );
  }

  @Get('logo-inline')
  obtenerLogoInline(@Req() req: AuthRequest) {
    return this.negocios.obtenerLogoInline(req.tenant.negocioId);
  }

  // --- Equipo de trabajo (Miembros) ---
  @Get('miembros')
  listarMiembros(@Req() req: AuthRequest) {
    return this.negocios.listarMiembros(req.tenant.negocioId);
  }

  @Patch('miembros/:id')
  @Roles('DUENO', 'ADMIN')
  actualizarMiembro(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateMiembroDto,
  ) {
    return this.negocios.actualizarMiembro(
      req.tenant.negocioId,
      req.user.id,
      req.tenant.rol,
      id,
      dto,
    );
  }

  @Delete('miembros/:id')
  @Roles('DUENO', 'ADMIN')
  removerMiembro(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.negocios.removerMiembro(
      req.tenant.negocioId,
      req.user.id,
      req.tenant.rol,
      id,
    );
  }

  // --- Invitaciones del negocio ---
  @Get('invitaciones')
  @Roles('DUENO', 'ADMIN')
  listarInvitaciones(@Req() req: AuthRequest) {
    return this.negocios.listarInvitaciones(req.tenant.negocioId);
  }

  @Post('invitaciones')
  @Roles('DUENO', 'ADMIN')
  crearInvitacion(@Req() req: AuthRequest, @Body() dto: CreateInvitacionDto) {
    return this.negocios.crearInvitacion(
      req.tenant.negocioId,
      req.user.id,
      dto,
    );
  }

  @Delete('invitaciones/:id')
  @Roles('DUENO', 'ADMIN')
  revocarInvitacion(
    @Req() req: AuthRequest,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.negocios.revocarInvitacion(
      req.tenant.negocioId,
      req.user.id,
      id,
    );
  }
}
