import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('inventario_movimientos')
export class InventarioMovimientoEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'CATALOGO_ITEM_ID', type: 'bigint', nullable: true })
  catalogoItemId: number | null;

  @Column({ name: 'COTIZACION_ID', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({ name: 'TIPO', type: 'varchar', length: 20, nullable: true })
  tipo: string | null;

  @Column({
    name: 'CANTIDAD',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  cantidad: number | null;

  @Column({
    name: 'STOCK_ANTERIOR',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  stockAnterior: number | null;

  @Column({
    name: 'STOCK_RESULTANTE',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  stockResultante: number | null;

  @Column({ name: 'MOTIVO', type: 'varchar', length: 100, nullable: true })
  motivo: string | null;

  @Column({ name: 'NOTA', type: 'varchar', length: 255, nullable: true })
  nota: string | null;

  @Column({ name: 'FECHA_MOVIMIENTO', type: 'date', nullable: true })
  fechaMovimiento: string | null;

  @Column({ name: 'CREATED_BY', type: 'bigint', nullable: true })
  createdBy: number | null;

  @Column({ name: 'MODIFIED_BY', type: 'bigint', nullable: true })
  modifiedBy: number | null;

  @Column({ name: 'DATE_CREATED', type: 'datetime', nullable: true })
  dateCreated: Date | null;

  @Column({ name: 'DATE_MODIFIED', type: 'datetime', nullable: true })
  dateModified: Date | null;

  @Column({ name: 'IS_ACTIVE', type: 'tinyint', default: 1 })
  isActive: number;
}
