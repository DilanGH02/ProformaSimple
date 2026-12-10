import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('cotizacion_items')
export class CotizacionItemEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'cotizacion_id', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({ name: 'orden', type: 'int', nullable: true })
  orden: number | null;

  @Column({ name: 'descripcion', type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true, transformer: decimalTransformer })
  cantidad: number | null;

  @Column({ name: 'precio_unitario', type: 'decimal', precision: 14, scale: 2, nullable: true, transformer: decimalTransformer })
  precioUnitario: number | null;

  @Column({
    name: 'monto',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  monto: number | null;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: number | null;

  @Column({ name: 'modified_by', type: 'bigint', nullable: true })
  modifiedBy: number | null;

  @Column({ name: 'date_created', type: 'datetime', nullable: true })
  dateCreated: Date | null;

  @Column({ name: 'date_modified', type: 'datetime', nullable: true })
  dateModified: Date | null;

  @Column({ name: 'is_active', type: 'tinyint', default: 1 })
  isActive: number;
}
