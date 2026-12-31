import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('clientes')
export class ClienteEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'NOMBRE', type: 'varchar', length: 150, nullable: true })
  nombre: string | null;

  @Column({ name: 'CODIGO_CLIENTE', type: 'varchar', length: 50, nullable: true })
  codigoCliente: string | null;

  @Column({ name: 'COMPANIA', type: 'varchar', length: 150, nullable: true })
  compania: string | null;

  @Column({ name: 'DIRECCION', type: 'varchar', length: 255, nullable: true })
  direccion: string | null;

  @Column({ name: 'CIUDAD', type: 'varchar', length: 100, nullable: true })
  ciudad: string | null;

  @Column({ name: 'CORREO', type: 'varchar', length: 254, nullable: true })
  correo: string | null;

  @Column({ name: 'TELEFONO_WHATSAPP', type: 'varchar', length: 25, nullable: true })
  telefonoWhatsapp: string | null;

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
