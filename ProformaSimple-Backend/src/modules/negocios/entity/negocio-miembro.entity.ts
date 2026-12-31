import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('negocio_miembros')
export class NegocioMiembroEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'ROL', type: 'varchar', length: 20, nullable: true })
  rol: string | null;

  @Column({ name: 'NOMBRE_MOSTRADO', type: 'varchar', length: 120, nullable: true })
  nombreMostrado: string | null;

  @Column({ name: 'ESTADO', type: 'varchar', length: 20, nullable: true })
  estado: string | null;

  @Column({ name: 'INVITADO_POR', type: 'bigint', nullable: true })
  invitadoPor: number | null;

  @Column({ name: 'FECHA_UNION', type: 'datetime', nullable: true })
  fechaUnion: Date | null;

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
