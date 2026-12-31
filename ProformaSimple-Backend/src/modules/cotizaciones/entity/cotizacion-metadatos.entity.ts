import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('cotizacion_metadatos')
export class CotizacionMetadatosEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'COTIZACION_ID', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({ name: 'PLANTILLA_CODIGO', type: 'varchar', length: 40, nullable: true })
  plantillaCodigo: string | null;

  @Column({ name: 'CLIENTE_CODIGO', type: 'varchar', length: 50, nullable: true })
  clienteCodigo: string | null;

  @Column({ name: 'CLIENTE_COMPANIA', type: 'varchar', length: 150, nullable: true })
  clienteCompania: string | null;

  @Column({ name: 'CLIENTE_DIRECCION', type: 'varchar', length: 255, nullable: true })
  clienteDireccion: string | null;

  @Column({ name: 'CLIENTE_CIUDAD', type: 'varchar', length: 100, nullable: true })
  clienteCiudad: string | null;

  @Column({ name: 'CLIENTE_CORREO', type: 'varchar', length: 254, nullable: true })
  clienteCorreo: string | null;

  @Column({ name: 'VENDEDOR', type: 'varchar', length: 100, nullable: true })
  vendedor: string | null;

  @Column({ name: 'ORDEN_COMPRA', type: 'varchar', length: 80, nullable: true })
  ordenCompra: string | null;

  @Column({ name: 'MEDIO_ENVIO', type: 'varchar', length: 100, nullable: true })
  medioEnvio: string | null;

  @Column({ name: 'TERMINOS', type: 'varchar', length: 150, nullable: true })
  terminos: string | null;

  @Column({ name: 'NOTA_LEGAL', type: 'text', nullable: true })
  notaLegal: string | null;

  @Column({ name: 'DATOS_EXTRA', type: 'text', nullable: true })
  datosExtra: string | null;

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
