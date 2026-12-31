import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_LOGO_DATA_URL_LENGTH =
  Math.ceil(MAX_LOGO_BYTES / 3) * 4 + 'data:image/webp;base64,'.length;

export class UpdateNegocioDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  razonSocial?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  cedulaJuridica?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  telefonoWhatsapp?: string;

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: 'Ingresa un correo del negocio válido.' })
  correo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  direccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2)
  pais?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  moneda?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  simboloMoneda?: string;

  @IsOptional()
  @IsIn(['PROFORMA', 'COTIZACION', 'PRESUPUESTO'], {
    message: 'El término debe ser PROFORMA, COTIZACION o PRESUPUESTO.',
  })
  terminoDocumento?: 'PROFORMA' | 'COTIZACION' | 'PRESUPUESTO';

  @IsOptional()
  @IsString()
  @MaxLength(30)
  impuestoNombre?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  impuestoPorcentaje?: number;

  @IsOptional()
  @IsBoolean()
  aplicaImpuestoDefecto?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  datosPago?: string;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_LOGO_DATA_URL_LENGTH)
  logoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  garantiaDefecto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vendedorDefecto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notaLegalDefecto?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  plantillaId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  plantillaPdf?: string;

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'El color primario debe tener formato hexadecimal (ej. #1f2937).',
  })
  colorPrimario?: string;

  @IsOptional()
  @IsObject()
  plantillaConfig?: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  validezDiasDefecto?: number;

  @IsOptional()
  @IsBoolean()
  moduloCatalogo?: boolean;

  @IsOptional()
  @IsBoolean()
  moduloEquiposQr?: boolean;
}

export class CambiarNegocioActivoDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  negocioId: number;
}

export class CrearNegocioPropioDto {
  @IsString()
  @IsNotEmpty({ message: 'Ingresa el nombre del nuevo negocio.' })
  @MaxLength(150)
  nombre: string;
}

export class CreateInvitacionDto {
  @IsIn(['ADMIN', 'TECNICO', 'LECTURA'], {
    message: 'El rol de invitación debe ser ADMIN, TECNICO o LECTURA.',
  })
  rol: 'ADMIN' | 'TECNICO' | 'LECTURA';

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsEmail({}, { message: 'Ingresa un correo destinatario válido o déjalo vacío.' })
  @MaxLength(150)
  correo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  diasValidez?: number;
}

export class UpdateMiembroDto {
  @IsOptional()
  @IsIn(['ADMIN', 'TECNICO', 'LECTURA'], {
    message: 'El rol debe ser ADMIN, TECNICO o LECTURA.',
  })
  rol?: 'ADMIN' | 'TECNICO' | 'LECTURA';

  @IsOptional()
  @IsIn(['ACTIVO', 'SUSPENDIDO'])
  estado?: 'ACTIVO' | 'SUSPENDIDO';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombreMostrado?: string;
}

export class AceptarInvitacionDto {
  @IsString()
  @IsNotEmpty({ message: 'Ingresa el código de invitación.' })
  @MaxLength(120)
  codigo: string;
}

export class EliminarNegocioDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contrasena?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  confirmacion?: string;
}
