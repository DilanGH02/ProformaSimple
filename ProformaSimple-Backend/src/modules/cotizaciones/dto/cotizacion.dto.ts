import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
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
  ValidateNested,
} from 'class-validator';

export class CotizacionItemInputDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  catalogoItemId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  equipoId?: number;

  @IsString()
  @IsNotEmpty({ message: 'La descripción de la línea es obligatoria.' })
  @MaxLength(255)
  descripcion: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad?: string;

  @ValidateIf(
    (item: CotizacionItemInputDto) =>
      item.cantidad == null && item.precioUnitario == null,
  )
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  monto?: number;

  @ValidateIf(
    (item: CotizacionItemInputDto) =>
      item.cantidad != null || item.precioUnitario != null,
  )
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 3 },
    { message: 'La cantidad debe ser un número válido.' },
  )
  @Min(0.001)
  @Max(999999999)
  cantidad?: number;

  @ValidateIf(
    (item: CotizacionItemInputDto) =>
      item.cantidad != null || item.precioUnitario != null,
  )
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999999999999.99)
  precioUnitario?: number;
}

export class CreateCotizacionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  clienteId?: number;

  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio.' })
  @MaxLength(150)
  clienteNombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  clienteCodigo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  clienteCompania?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  clienteDireccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  clienteCiudad?: string;

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: 'Ingresa un correo de cliente válido.' })
  clienteCorreo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  clienteTelefono?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  plantillaId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  plantillaPdf?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vendedor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ordenCompra?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  medioEnvio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  terminos?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notaLegal?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  otrosMonto?: number;

  @IsOptional()
  @IsObject()
  datosExtra?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de emisión debe tener formato YYYY-MM-DD.',
  })
  fechaEmision?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  validezDias?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descripcionGeneral?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notasGarantia?: string;

  @IsOptional()
  @IsBoolean()
  aplicaImpuesto?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  impuestoNombre?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  impuestoPorcentaje?: number;

  @IsArray()
  @ArrayMinSize(1, {
    message: 'Debes agregar al menos una línea de trabajo o repuesto.',
  })
  @ValidateNested({ each: true })
  @Type(() => CotizacionItemInputDto)
  items: CotizacionItemInputDto[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  adelantoMonto?: number;

  @IsOptional()
  @IsIn(['SINPE', 'EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO'])
  adelantoMetodoPago?: 'SINPE' | 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  adelantoReferencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  adelantoNota?: string;
}

export class UpdateCotizacionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  clienteId?: number;

  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio.' })
  @MaxLength(150)
  clienteNombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  clienteCodigo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  clienteCompania?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  clienteDireccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  clienteCiudad?: string;

  @ValidateIf((_dto, value) => value != null && value !== '')
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: 'Ingresa un correo de cliente válido.' })
  clienteCorreo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  clienteTelefono?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de emisión debe tener formato YYYY-MM-DD.',
  })
  fechaEmision?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  validezDias?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descripcionGeneral?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notasGarantia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vendedor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ordenCompra?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  medioEnvio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  terminos?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notaLegal?: string;

  @IsOptional()
  @IsBoolean()
  aplicaImpuesto?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  impuestoNombre?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  impuestoPorcentaje?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  otrosMonto?: number;

  @IsOptional()
  @IsObject()
  datosExtra?: Record<string, unknown>;

  @IsArray()
  @ArrayMinSize(1, {
    message: 'Debes mantener al menos una línea de trabajo o repuesto.',
  })
  @ValidateNested({ each: true })
  @Type(() => CotizacionItemInputDto)
  items: CotizacionItemInputDto[];
}

export class UpdateEstadoCotizacionDto {
  @IsIn(['PENDIENTE', 'APROBADA', 'RECHAZADA'], {
    message: 'El estado manual solo puede ser PENDIENTE, APROBADA o RECHAZADA.',
  })
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
}

export class CreateAbonoDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'El monto del abono debe ser numérico.' })
  @IsPositive({ message: 'El monto del abono debe ser mayor a 0.' })
  monto: number;

  @IsIn(['SINPE', 'EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO'], {
    message: 'Método de pago inválido.',
  })
  metodoPago: 'SINPE' | 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO';

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de pago debe tener formato YYYY-MM-DD.',
  })
  fechaPago?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  referencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  nota?: string;
}
