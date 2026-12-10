import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('recuperaciones_contrasena')
export class RecuperacionContrasenaEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'TOKEN_HASH', type: 'varchar', length: 255, nullable: true })
  tokenHash: string | null;

  @Column({ name: 'FECHA_EXPIRA', type: 'datetime', nullable: true })
  fechaExpira: Date | null;

  @Column({ name: 'USADO', type: 'tinyint', nullable: true })
  usado: number | null;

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
