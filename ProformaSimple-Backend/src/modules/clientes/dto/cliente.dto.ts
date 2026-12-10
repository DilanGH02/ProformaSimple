import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateClienteDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio.' })
  @MaxLength(150)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  codigoCliente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  compania?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  direccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  ciudad?: string;

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: 'Ingresa un correo de cliente válido.' })
  correo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  telefonoWhatsapp?: string;
}

export class UpdateClienteDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente no puede estar vacío.' })
  @MaxLength(150)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  codigoCliente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  compania?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  direccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  ciudad?: string;

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: 'Ingresa un correo de cliente válido.' })
  correo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  telefonoWhatsapp?: string;
}
