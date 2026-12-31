import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('cotizacion_items')
export class CotizacionItemEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'COTIZACION_ID', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({ name: 'CATALOGO_ITEM_ID', type: 'bigint', nullable: true })
  catalogoItemId: number | null;

  @Column({ name: 'EQUIPO_ID', type: 'bigint', nullable: true })
  equipoId: number | null;

  @Column({ name: 'ORDEN', type: 'int', nullable: true })
  orden: number | null;

  @Column({ name: 'DESCRIPCION', type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ name: 'UNIDAD', type: 'varchar', length: 30, nullable: true })
  unidad: string | null;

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
    name: 'PRECIO_UNITARIO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  precioUnitario: number | null;

  @Column({
    name: 'MONTO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  monto: number | null;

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
