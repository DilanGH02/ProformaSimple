import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  @MaxLength(150)
  correo: string;

  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres.' })
  @MaxLength(100)
  contrasena: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombreNegocio?: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  @MaxLength(150)
  correo: string;

  @IsString()
  @MinLength(1, { message: 'Ingresa tu contraseña.' })
  @MaxLength(100)
  contrasena: string;
}
