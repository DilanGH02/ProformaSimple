import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('abonos')
export class AbonoEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'COTIZACION_ID', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({
    name: 'MONTO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  monto: number | null;

  @Column({ name: 'METODO_PAGO', type: 'varchar', length: 20, nullable: true })
  metodoPago: string | null;

  @Column({ name: 'FECHA_PAGO', type: 'date', nullable: true })
  fechaPago: string | null;

  @Column({ name: 'REFERENCIA', type: 'varchar', length: 100, nullable: true })
  referencia: string | null;

  @Column({ name: 'NOTA', type: 'varchar', length: 255, nullable: true })
  nota: string | null;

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
