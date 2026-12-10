import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('abonos')
export class AbonoEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'cotizacion_id', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({
    name: 'monto',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  monto: number | null;

  @Column({ name: 'metodo_pago', type: 'varchar', length: 20, nullable: true })
  metodoPago: string | null;

  @Column({ name: 'fecha_pago', type: 'date', nullable: true })
  fechaPago: string | null;

  @Column({ name: 'referencia', type: 'varchar', length: 100, nullable: true })
  referencia: string | null;

  @Column({ name: 'nota', type: 'varchar', length: 255, nullable: true })
  nota: string | null;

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
