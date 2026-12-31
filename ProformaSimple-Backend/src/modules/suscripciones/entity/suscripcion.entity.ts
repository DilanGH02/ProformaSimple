import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('suscripciones')
export class SuscripcionEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'PLAN', type: 'varchar', length: 10, nullable: true })
  plan: string | null;

  @Column({ name: 'LIMITE_DOCUMENTOS_MES', type: 'int', nullable: true })
  limiteDocumentosMes: number | null;

  @Column({ name: 'LIMITE_MIEMBROS', type: 'int', nullable: true })
  limiteMiembros: number | null;

  @Column({ name: 'FECHA_INICIO', type: 'date', nullable: true })
  fechaInicio: string | null;

  @Column({ name: 'FECHA_FIN', type: 'date', nullable: true })
  fechaFin: string | null;

  @Column({ name: 'ESTADO', type: 'varchar', length: 20, nullable: true })
  estado: string | null;

  @Column({ name: 'REFERENCIA_PAGO', type: 'varchar', length: 100, nullable: true })
  referenciaPago: string | null;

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
