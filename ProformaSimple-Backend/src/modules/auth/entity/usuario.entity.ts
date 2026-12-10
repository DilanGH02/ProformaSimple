import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('usuarios')
export class UsuarioEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'correo', type: 'varchar', length: 150, nullable: true })
  correo: string | null;

  @Column({ name: 'contrasena_hash', type: 'varchar', length: 255, nullable: true })
  contrasenaHash: string | null;

  @Column({ name: 'google_id', type: 'varchar', length: 100, nullable: true })
  googleId: string | null;

  @Column({ name: 'onboarding_completo', type: 'tinyint', nullable: true })
  onboardingCompleto: number | null;

  @Column({ name: 'ultimo_acceso', type: 'datetime', nullable: true })
  ultimoAcceso: Date | null;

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
