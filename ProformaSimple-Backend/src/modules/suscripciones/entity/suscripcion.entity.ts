import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('suscripciones')
export class SuscripcionEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'plan', type: 'varchar', length: 10, nullable: true })
  plan: string | null;

  @Column({ name: 'limite_documentos_mes', type: 'int', nullable: true })
  limiteDocumentosMes: number | null;

  @Column({ name: 'fecha_inicio', type: 'date', nullable: true })
  fechaInicio: string | null;

  @Column({ name: 'fecha_fin', type: 'date', nullable: true })
  fechaFin: string | null;

  @Column({ name: 'estado', type: 'varchar', length: 20, nullable: true })
  estado: string | null;

  @Column({ name: 'referencia_pago', type: 'varchar', length: 100, nullable: true })
  referenciaPago: string | null;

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
