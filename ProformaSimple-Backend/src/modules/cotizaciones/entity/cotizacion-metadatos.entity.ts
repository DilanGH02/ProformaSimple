import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('cotizacion_metadatos')
export class CotizacionMetadatosEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'cotizacion_id', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({ name: 'plantilla_codigo', type: 'varchar', length: 40, nullable: true })
  plantillaCodigo: string | null;

  @Column({ name: 'cliente_codigo', type: 'varchar', length: 50, nullable: true })
  clienteCodigo: string | null;

  @Column({ name: 'cliente_compania', type: 'varchar', length: 150, nullable: true })
  clienteCompania: string | null;

  @Column({ name: 'cliente_direccion', type: 'varchar', length: 255, nullable: true })
  clienteDireccion: string | null;

  @Column({ name: 'cliente_ciudad', type: 'varchar', length: 100, nullable: true })
  clienteCiudad: string | null;

  @Column({ name: 'cliente_correo', type: 'varchar', length: 254, nullable: true })
  clienteCorreo: string | null;

  @Column({ name: 'vendedor', type: 'varchar', length: 100, nullable: true })
  vendedor: string | null;

  @Column({ name: 'orden_compra', type: 'varchar', length: 80, nullable: true })
  ordenCompra: string | null;

  @Column({ name: 'medio_envio', type: 'varchar', length: 100, nullable: true })
  medioEnvio: string | null;

  @Column({ name: 'terminos', type: 'varchar', length: 150, nullable: true })
  terminos: string | null;

  @Column({ name: 'nota_legal', type: 'text', nullable: true })
  notaLegal: string | null;

  @Column({ name: 'datos_extra', type: 'text', nullable: true })
  datosExtra: string | null;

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
