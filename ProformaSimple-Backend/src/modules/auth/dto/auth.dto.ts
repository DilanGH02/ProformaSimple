import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  @MaxLength(150)
  correo: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @MaxLength(100)
  contrasena: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombreNegocio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  codigoInvitacion?: string;

  @IsOptional()
  @IsBoolean()
  aceptaTerminos?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  terminosVersion?: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  @MaxLength(150)
  correo: string;

  @IsString()
  @MinLength(1, { message: 'Ingresa tu contraseña.' })
  @MaxLength(100)
  contrasena: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  codigoInvitacion?: string;
}

export class GoogleLoginDto {
  @IsString()
  @MinLength(10, { message: 'Token de Google inválido.' })
  idToken: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  codigoInvitacion?: string;

  @IsOptional()
  @IsBoolean()
  aceptaTerminos?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  terminosVersion?: string;
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombre?: string;
}

export class ChangePasswordDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contrasenaActual?: string;

  @IsString()
  @MinLength(8, { message: 'La nueva contraseña debe tener al menos 8 caracteres.' })
  @MaxLength(100)
  nuevaContrasena: string;
}

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  @MaxLength(150)
  correo: string;
}

export class ResetPasswordDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  @MaxLength(150)
  correo: string;

  @IsString()
  @Length(6, 6, { message: 'El código de verificación debe tener 6 dígitos.' })
  codigo: string;

  @IsString()
  @MinLength(8, { message: 'La nueva contraseña debe tener al menos 8 caracteres.' })
  @MaxLength(100)
  nuevaContrasena: string;
}

export class DeleteAccountDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contrasena?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  confirmacion?: string;
}
