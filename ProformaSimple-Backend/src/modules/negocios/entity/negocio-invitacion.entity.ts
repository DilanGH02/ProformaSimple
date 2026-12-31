import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('negocio_invitaciones')
export class NegocioInvitacionEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'CORREO', type: 'varchar', length: 150, nullable: true })
  correo: string | null;

  @Column({ name: 'ROL', type: 'varchar', length: 20, nullable: true })
  rol: string | null;

  @Column({ name: 'CODIGO', type: 'varchar', length: 20, nullable: true })
  codigo: string | null;

  @Column({ name: 'TOKEN_HASH', type: 'varchar', length: 255, nullable: true })
  tokenHash: string | null;

  @Column({ name: 'FECHA_EXPIRA', type: 'datetime', nullable: true })
  fechaExpira: Date | null;

  @Column({ name: 'ESTADO', type: 'varchar', length: 20, nullable: true })
  estado: string | null;

  @Column({ name: 'INVITADO_POR', type: 'bigint', nullable: true })
  invitadoPor: number | null;

  @Column({ name: 'ACEPTADO_POR', type: 'bigint', nullable: true })
  aceptadoPor: number | null;

  @Column({ name: 'FECHA_ACEPTACION', type: 'datetime', nullable: true })
  fechaAceptacion: Date | null;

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
