import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('recuperaciones_contrasena')
export class RecuperacionContrasenaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'token_hash', type: 'varchar', length: 255, nullable: true })
  tokenHash: string | null;

  @Column({ name: 'fecha_expira', type: 'datetime', nullable: true })
  fechaExpira: Date | null;

  @Column({ name: 'usado', type: 'tinyint', nullable: true })
  usado: number | null;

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
