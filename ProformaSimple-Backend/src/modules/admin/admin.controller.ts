import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { IsEmail, IsInt, IsOptional, Min } from 'class-validator';
import { DataSource } from 'typeorm';
import { AuthService } from '../auth/auth.service';
import { UsuarioEntity } from '../auth/entity/usuario.entity';
import { AdminMasterKeyGuard } from './admin-master-key.guard';

class ImpersonarUsuarioDto {
  @IsOptional()
  @IsEmail({}, { message: 'Correo inválido.' })
  correo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  usuarioId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  negocioId?: number;
}

@Controller('admin')
@UseGuards(AdminMasterKeyGuard)
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly auth: AuthService,
  ) {}

  @Post('impersonar')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async impersonar(@Body() dto: ImpersonarUsuarioDto) {
    if (!dto.usuarioId && !dto.correo?.trim()) {
      throw new BadRequestException(
        'Envía correo o usuarioId del usuario al que deseas entrar.',
      );
    }

    const repo = this.db.getRepository(UsuarioEntity);
    const usuario = dto.usuarioId
      ? await repo.findOne({ where: { id: dto.usuarioId, isActive: 1 } })
      : await repo.findOne({
          where: { correo: dto.correo!.trim().toLowerCase(), isActive: 1 },
        });

    if (!usuario) {
      throw new NotFoundException('Usuario activo no encontrado.');
    }

    this.logger.warn(
      `[ADMIN_IMPERSONATE] targetUserId=${usuario.id} correo=${usuario.correo}`,
    );

    return this.auth.buildSessionResponse(
      Number(usuario.id),
      true,
      dto.negocioId ?? null,
    );
  }
}
