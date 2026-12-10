import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthRequest } from '../../common/auth-request';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  MAX_LOGO_UPLOAD_BYTES,
  UploadedImageFile,
} from '../storage/storage.service';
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

  @Post('logo')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_LOGO_UPLOAD_BYTES },
    }),
  )
  subirLogo(
    @Req() req: AuthRequest,
    @UploadedFile() file: UploadedImageFile,
  ) {
    return this.negocios.subirLogo(req.user.id, file);
  }

  @Delete('logo')
  eliminarLogo(@Req() req: AuthRequest) {
    return this.negocios.eliminarLogo(req.user.id);
  }

  @Get('logo-inline')
  obtenerLogoInline(@Req() req: AuthRequest) {
    return this.negocios.obtenerLogoInline(req.user.id);
  }
}
