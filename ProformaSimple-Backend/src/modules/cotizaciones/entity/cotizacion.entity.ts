import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('cotizaciones')
export class CotizacionEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'CLIENTE_ID', type: 'bigint', nullable: true })
  clienteId: number | null;

  @Column({ name: 'PLANTILLA_ID', type: 'bigint', nullable: true })
  plantillaId: number | null;

  @Column({ name: 'CONSECUTIVO', type: 'int', nullable: true })
  consecutivo: number | null;

  @Column({ name: 'CLIENTE_NOMBRE', type: 'varchar', length: 150, nullable: true })
  clienteNombre: string | null;

  @Column({ name: 'CLIENTE_TELEFONO', type: 'varchar', length: 25, nullable: true })
  clienteTelefono: string | null;

  @Column({ name: 'FECHA_EMISION', type: 'date', nullable: true })
  fechaEmision: string | null;

  @Column({ name: 'VALIDEZ_DIAS', type: 'int', nullable: true })
  validezDias: number | null;

  @Column({ name: 'DESCRIPCION_GENERAL', type: 'text', nullable: true })
  descripcionGeneral: string | null;

  @Column({ name: 'NOTAS_GARANTIA', type: 'text', nullable: true })
  notasGarantia: string | null;

  @Column({
    name: 'SUBTOTAL',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  subtotal: number | null;

  @Column({ name: 'APLICA_IMPUESTO', type: 'tinyint', nullable: true })
  aplicaImpuesto: number | null;

  @Column({ name: 'IMPUESTO_NOMBRE', type: 'varchar', length: 30, nullable: true })
  impuestoNombre: string | null;

  @Column({
    name: 'IMPUESTO_PORCENTAJE',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  impuestoPorcentaje: number | null;

  @Column({
    name: 'MONTO_IMPUESTO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  montoImpuesto: number | null;

  @Column({
    name: 'OTROS_MONTO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  otrosMonto: number | null;

  @Column({
    name: 'TOTAL',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  total: number | null;

  @Column({
    name: 'TOTAL_ABONADO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  totalAbonado: number | null;

  @Column({
    name: 'SALDO_PENDIENTE',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  saldoPendiente: number | null;

  @Column({ name: 'ESTADO', type: 'varchar', length: 20, nullable: true })
  estado: string | null;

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
