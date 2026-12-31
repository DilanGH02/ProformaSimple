import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('plantillas')
export class PlantillaEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'CODIGO', type: 'varchar', length: 40, nullable: true })
  codigo: string | null;

  @Column({ name: 'NOMBRE', type: 'varchar', length: 100, nullable: true })
  nombre: string | null;

  @Column({ name: 'SUBTITULO', type: 'varchar', length: 150, nullable: true })
  subtitulo: string | null;

  @Column({ name: 'DESCRIPCION', type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ name: 'TIER', type: 'varchar', length: 10, nullable: true })
  tier: string | null;

  @Column({ name: 'COLOR_DEFECTO', type: 'varchar', length: 20, nullable: true })
  colorDefecto: string | null;

  @Column({ name: 'ETIQUETAS', type: 'text', nullable: true })
  etiquetas: string | null;

  @Column({ name: 'CONFIG_DEFECTO', type: 'text', nullable: true })
  configDefecto: string | null;

  @Column({ name: 'ORDEN', type: 'int', nullable: true })
  orden: number | null;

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
