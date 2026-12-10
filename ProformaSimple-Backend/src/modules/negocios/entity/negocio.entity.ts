import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('negocios')
export class NegocioEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'plantilla_id', type: 'bigint', nullable: true })
  plantillaId: number | null;

  @Column({ name: 'nombre', type: 'varchar', length: 150, nullable: true })
  nombre: string | null;

  @Column({ name: 'razon_social', type: 'varchar', length: 150, nullable: true })
  razonSocial: string | null;

  @Column({ name: 'cedula_juridica', type: 'varchar', length: 40, nullable: true })
  cedulaJuridica: string | null;

  @Column({ name: 'telefono_whatsapp', type: 'varchar', length: 25, nullable: true })
  telefonoWhatsapp: string | null;

  @Column({ type: 'varchar', length: 254, nullable: true })
  correo: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  direccion: string | null;

  @Column({ name: 'pais', type: 'varchar', length: 2, nullable: true })
  pais: string | null;

  @Column({ name: 'moneda', type: 'varchar', length: 3, nullable: true })
  moneda: string | null;

  @Column({ name: 'simbolo_moneda', type: 'varchar', length: 5, nullable: true })
  simboloMoneda: string | null;

  @Column({ name: 'termino_documento', type: 'varchar', length: 20, nullable: true })
  terminoDocumento: string | null;

  @Column({ name: 'impuesto_nombre', type: 'varchar', length: 30, nullable: true })
  impuestoNombre: string | null;

  @Column({
    name: 'impuesto_porcentaje',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  impuestoPorcentaje: number | null;

  @Column({ name: 'aplica_impuesto_defecto', type: 'tinyint', nullable: true })
  aplicaImpuestoDefecto: number | null;

  @Column({ name: 'datos_pago', type: 'text', nullable: true })
  datosPago: string | null;

  @Column({ name: 'logo_url', type: 'mediumtext', nullable: true })
  logoUrl: string | null;

  @Column({ name: 'garantia_defecto', type: 'text', nullable: true })
  garantiaDefecto: string | null;

  @Column({ name: 'vendedor_defecto', type: 'varchar', length: 100, nullable: true })
  vendedorDefecto: string | null;

  @Column({ name: 'nota_legal_defecto', type: 'text', nullable: true })
  notaLegalDefecto: string | null;

  @Column({ name: 'color_primario', type: 'varchar', length: 20, nullable: true })
  colorPrimario: string | null;

  @Column({ name: 'plantilla_config', type: 'text', nullable: true })
  plantillaConfig: string | null;

  @Column({ name: 'validez_dias_defecto', type: 'int', nullable: true })
  validezDiasDefecto: number | null;

  @Column({ name: 'siguiente_consecutivo', type: 'int', nullable: true })
  siguienteConsecutivo: number | null;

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
