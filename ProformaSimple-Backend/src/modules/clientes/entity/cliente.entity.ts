import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('clientes')
export class ClienteEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'nombre', type: 'varchar', length: 150, nullable: true })
  nombre: string | null;

  @Column({ name: 'codigo_cliente', type: 'varchar', length: 50, nullable: true })
  codigoCliente: string | null;

  @Column({ name: 'compania', type: 'varchar', length: 150, nullable: true })
  compania: string | null;

  @Column({ name: 'direccion', type: 'varchar', length: 255, nullable: true })
  direccion: string | null;

  @Column({ name: 'ciudad', type: 'varchar', length: 100, nullable: true })
  ciudad: string | null;

  @Column({ name: 'correo', type: 'varchar', length: 254, nullable: true })
  correo: string | null;

  @Column({ name: 'telefono_whatsapp', type: 'varchar', length: 25, nullable: true })
  telefonoWhatsapp: string | null;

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
