import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('cotizaciones')
export class CotizacionEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'cliente_id', type: 'bigint', nullable: true })
  clienteId: number | null;

  @Column({ name: 'plantilla_id', type: 'bigint', nullable: true })
  plantillaId: number | null;

  @Column({ name: 'consecutivo', type: 'int', nullable: true })
  consecutivo: number | null;

  @Column({ name: 'cliente_nombre', type: 'varchar', length: 150, nullable: true })
  clienteNombre: string | null;

  @Column({ name: 'cliente_telefono', type: 'varchar', length: 25, nullable: true })
  clienteTelefono: string | null;

  @Column({ name: 'fecha_emision', type: 'date', nullable: true })
  fechaEmision: string | null;

  @Column({ name: 'validez_dias', type: 'int', nullable: true })
  validezDias: number | null;

  @Column({ name: 'descripcion_general', type: 'text', nullable: true })
  descripcionGeneral: string | null;

  @Column({ name: 'notas_garantia', type: 'text', nullable: true })
  notasGarantia: string | null;

  @Column({
    name: 'subtotal',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  subtotal: number | null;

  @Column({ name: 'aplica_impuesto', type: 'tinyint', nullable: true })
  aplicaImpuesto: number | null;

  @Column({ name: 'impuesto_nombre', type: 'varchar', length: 30, nullable: true })
  impuestoNombre: string | null;

  @Column({
    name: 'impuesto_porcentaje',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  impuestoPorcentaje: number | null;

  @Column({
    name: 'monto_impuesto',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  montoImpuesto: number | null;

  @Column({
    name: 'otros_monto',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  otrosMonto: number | null;

  @Column({
    name: 'total',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  total: number | null;

  @Column({
    name: 'total_abonado',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  totalAbonado: number | null;

  @Column({
    name: 'saldo_pendiente',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  saldoPendiente: number | null;

  @Column({ name: 'estado', type: 'varchar', length: 20, nullable: true })
  estado: string | null;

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
