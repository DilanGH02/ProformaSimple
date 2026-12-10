import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('usuarios')
export class UsuarioEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'CORREO', type: 'varchar', length: 150, nullable: true })
  correo: string | null;

  @Column({ name: 'CONTRASENA_HASH', type: 'varchar', length: 255, nullable: true })
  contrasenaHash: string | null;

  @Column({ name: 'GOOGLE_ID', type: 'varchar', length: 100, nullable: true })
  googleId: string | null;

  @Column({ name: 'ONBOARDING_COMPLETO', type: 'tinyint', nullable: true })
  onboardingCompleto: number | null;

  @Column({ name: 'ULTIMO_ACCESO', type: 'datetime', nullable: true })
  ultimoAcceso: Date | null;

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
