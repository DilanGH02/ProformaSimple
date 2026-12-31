import { Type } from 'class-transformer';
import {
  IsBoolean,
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

// =============================================================================
// CATÁLOGO UNIFICADO (PRODUCTOS Y SERVICIOS) Y KARDEX DE STOCK
// =============================================================================

export class CreateCatalogoItemDto {
  @IsIn(['PRODUCTO', 'SERVICIO'], {
    message: 'El tipo de ítem debe ser PRODUCTO o SERVICIO.',
  })
  tipo: 'PRODUCTO' | 'SERVICIO';

  @IsOptional()
  @IsString()
  @MaxLength(50)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoria?: string;

  @IsString()
  @IsNotEmpty({ message: 'El nombre del producto o servicio es obligatorio.' })
  @MaxLength(180)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descripcion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  precioVenta: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  costo?: number;

  @IsOptional()
  @IsBoolean()
  controlaStock?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999)
  stockActual?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999)
  stockMinimo?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  ubicacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;
}

export class UpdateCatalogoItemDto {
  @IsOptional()
  @IsIn(['PRODUCTO', 'SERVICIO'])
  tipo?: 'PRODUCTO' | 'SERVICIO';

  @IsOptional()
  @IsString()
  @MaxLength(50)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descripcion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  precioVenta?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  costo?: number;

  @IsOptional()
  @IsBoolean()
  controlaStock?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999)
  stockMinimo?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  ubicacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;
}

export class CreateMovimientoStockDto {
  @IsIn(['ENTRADA', 'SALIDA', 'AJUSTE'], {
    message: 'El tipo de movimiento debe ser ENTRADA, SALIDA o AJUSTE.',
  })
  tipo: 'ENTRADA' | 'SALIDA' | 'AJUSTE';

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999)
  cantidad: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  motivo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  nota?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha del movimiento debe tener formato YYYY-MM-DD.',
  })
  fecha?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cotizacionId?: number;
}

// =============================================================================
// CONTROL DE EQUIPOS QR (1 A 1) Y BITÁCORA DE MANTENIMIENTO
// =============================================================================

export class CreateEquipoDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigoQr?: string;

  @IsString()
  @IsNotEmpty({ message: 'El nombre o modelo de la unidad es obligatorio.' })
  @MaxLength(180)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  marca?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  serie?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  numeroPlaca?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fechaFabricacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  capacidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  propiedad?: string;

  @IsOptional()
  @IsIn(['EN_BODEGA', 'EN_CLIENTE', 'EN_PRESTAMO', 'EN_TALLER', 'BAJA'])
  estadoOperativo?: 'EN_BODEGA' | 'EN_CLIENTE' | 'EN_PRESTAMO' | 'EN_TALLER' | 'BAJA';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  clienteId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  catalogoItemId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  clienteNombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  clienteTelefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  ubicacion?: string;

  @IsOptional()
  @IsBoolean()
  controlaVencimiento?: boolean;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  ultimaRevision?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  proximoVencimiento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  proximaAccion?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  pruebaHidrostatica?: string;

  @IsOptional()
  @IsObject()
  datosExtra?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;
}

export class UpdateEquipoDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigoQr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  marca?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  serie?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  numeroPlaca?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fechaFabricacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  capacidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  propiedad?: string;

  @IsOptional()
  @IsIn(['EN_BODEGA', 'EN_CLIENTE', 'EN_PRESTAMO', 'EN_TALLER', 'BAJA'])
  estadoOperativo?: 'EN_BODEGA' | 'EN_CLIENTE' | 'EN_PRESTAMO' | 'EN_TALLER' | 'BAJA';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  clienteId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  clienteNombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  clienteTelefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  ubicacion?: string;

  @IsOptional()
  @IsBoolean()
  controlaVencimiento?: boolean;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  ultimaRevision?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  proximoVencimiento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  proximaAccion?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  pruebaHidrostatica?: string;

  @IsOptional()
  @IsObject()
  datosExtra?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;
}

export class CreateEquipoEventoDto {
  @IsString()
  @IsNotEmpty({ message: 'Indica el tipo de evento o servicio realizado.' })
  @MaxLength(80)
  tipo: string;

  @IsOptional()
  @IsIn(['EN_BODEGA', 'EN_CLIENTE', 'EN_PRESTAMO', 'EN_TALLER', 'BAJA'])
  estadoOperativo?: 'EN_BODEGA' | 'EN_CLIENTE' | 'EN_PRESTAMO' | 'EN_TALLER' | 'BAJA';

  @IsOptional()
  @IsString()
  @MaxLength(150)
  clienteNombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  clienteTelefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  ubicacion?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  proximoVencimiento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tecnico?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  nota?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cotizacionId?: number;
}

export class UpdateEquipoEventoDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  tipo?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha?: string;

  @ValidateIf((_dto, v) => v != null && v !== '')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  proximoVencimiento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tecnico?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  nota?: string;
}
