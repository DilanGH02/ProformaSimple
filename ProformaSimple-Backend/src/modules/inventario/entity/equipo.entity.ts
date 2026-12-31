import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('equipos')
export class EquipoEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'CLIENTE_ID', type: 'bigint', nullable: true })
  clienteId: number | null;

  @Column({ name: 'CATALOGO_ITEM_ID', type: 'bigint', nullable: true })
  catalogoItemId: number | null;

  @Column({ name: 'CODIGO_QR', type: 'varchar', length: 40, nullable: true })
  codigoQr: string | null;

  @Column({ name: 'PUBLIC_TOKEN', type: 'varchar', length: 40, nullable: true })
  publicToken: string | null;

  @Column({ name: 'CATEGORIA', type: 'varchar', length: 60, nullable: true })
  categoria: string | null;

  @Column({ name: 'NOMBRE', type: 'varchar', length: 180, nullable: true })
  nombre: string | null;

  @Column({ name: 'MARCA', type: 'varchar', length: 100, nullable: true })
  marca: string | null;

  @Column({ name: 'SERIE', type: 'varchar', length: 100, nullable: true })
  serie: string | null;

  @Column({ name: 'NUMERO_PLACA', type: 'varchar', length: 60, nullable: true })
  numeroPlaca: string | null;

  @Column({ name: 'FECHA_FABRICACION', type: 'date', nullable: true })
  fechaFabricacion: string | null;

  @Column({ name: 'CAPACIDAD', type: 'varchar', length: 100, nullable: true })
  capacidad: string | null;

  @Column({ name: 'PROPIEDAD', type: 'varchar', length: 30, nullable: true })
  propiedad: string | null;

  @Column({ name: 'ESTADO_OPERATIVO', type: 'varchar', length: 30, nullable: true })
  estadoOperativo: string | null;

  @Column({ name: 'CLIENTE_NOMBRE', type: 'varchar', length: 150, nullable: true })
  clienteNombre: string | null;

  @Column({ name: 'CLIENTE_TELEFONO', type: 'varchar', length: 25, nullable: true })
  clienteTelefono: string | null;

  @Column({ name: 'UBICACION', type: 'varchar', length: 180, nullable: true })
  ubicacion: string | null;

  @Column({ name: 'CONTROLA_VENCIMIENTO', type: 'tinyint', nullable: true })
  controlaVencimiento: number | null;

  @Column({ name: 'ULTIMA_REVISION', type: 'date', nullable: true })
  ultimaRevision: string | null;

  @Column({ name: 'PROXIMO_VENCIMIENTO', type: 'date', nullable: true })
  proximoVencimiento: string | null;

  @Column({ name: 'PROXIMA_ACCION', type: 'varchar', length: 120, nullable: true })
  proximaAccion: string | null;

  @Column({ name: 'PRUEBA_HIDROSTATICA', type: 'date', nullable: true })
  pruebaHidrostatica: string | null;

  @Column({ name: 'DATOS_EXTRA', type: 'text', nullable: true })
  datosExtra: string | null;

  @Column({ name: 'NOTAS', type: 'text', nullable: true })
  notas: string | null;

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
