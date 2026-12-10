import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('plantillas')
export class PlantillaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'codigo', type: 'varchar', length: 40, nullable: true })
  codigo: string | null;

  @Column({ name: 'nombre', type: 'varchar', length: 100, nullable: true })
  nombre: string | null;

  @Column({ name: 'subtitulo', type: 'varchar', length: 150, nullable: true })
  subtitulo: string | null;

  @Column({ name: 'descripcion', type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ name: 'tier', type: 'varchar', length: 10, nullable: true })
  tier: string | null;

  @Column({ name: 'color_defecto', type: 'varchar', length: 20, nullable: true })
  colorDefecto: string | null;

  @Column({ name: 'etiquetas', type: 'text', nullable: true })
  etiquetas: string | null;

  @Column({ name: 'config_defecto', type: 'text', nullable: true })
  configDefecto: string | null;

  @Column({ name: 'orden', type: 'int', nullable: true })
  orden: number | null;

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
