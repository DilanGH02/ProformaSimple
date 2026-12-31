import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('negocios')
export class NegocioEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'USUARIO_ID', type: 'bigint', nullable: true })
  usuarioId: number | null;

  @Column({ name: 'PLANTILLA_ID', type: 'bigint', nullable: true })
  plantillaId: number | null;

  @Column({ name: 'NOMBRE', type: 'varchar', length: 150, nullable: true })
  nombre: string | null;

  @Column({ name: 'RAZON_SOCIAL', type: 'varchar', length: 150, nullable: true })
  razonSocial: string | null;

  @Column({ name: 'CEDULA_JURIDICA', type: 'varchar', length: 40, nullable: true })
  cedulaJuridica: string | null;

  @Column({ name: 'TELEFONO_WHATSAPP', type: 'varchar', length: 25, nullable: true })
  telefonoWhatsapp: string | null;

  @Column({ name: 'CORREO', type: 'varchar', length: 254, nullable: true })
  correo: string | null;

  @Column({ name: 'DIRECCION', type: 'varchar', length: 255, nullable: true })
  direccion: string | null;

  @Column({ name: 'PAIS', type: 'varchar', length: 2, nullable: true })
  pais: string | null;

  @Column({ name: 'MONEDA', type: 'varchar', length: 3, nullable: true })
  moneda: string | null;

  @Column({ name: 'SIMBOLO_MONEDA', type: 'varchar', length: 5, nullable: true })
  simboloMoneda: string | null;

  @Column({ name: 'TERMINO_DOCUMENTO', type: 'varchar', length: 20, nullable: true })
  terminoDocumento: string | null;

  @Column({ name: 'IMPUESTO_NOMBRE', type: 'varchar', length: 30, nullable: true })
  impuestoNombre: string | null;

  @Column({
    name: 'IMPUESTO_PORCENTAJE',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  impuestoPorcentaje: number | null;

  @Column({ name: 'APLICA_IMPUESTO_DEFECTO', type: 'tinyint', nullable: true })
  aplicaImpuestoDefecto: number | null;

  @Column({ name: 'DATOS_PAGO', type: 'text', nullable: true })
  datosPago: string | null;

  @Column({ name: 'LOGO_URL', type: 'mediumtext', nullable: true })
  logoUrl: string | null;

  @Column({ name: 'GARANTIA_DEFECTO', type: 'text', nullable: true })
  garantiaDefecto: string | null;

  @Column({ name: 'VENDEDOR_DEFECTO', type: 'varchar', length: 100, nullable: true })
  vendedorDefecto: string | null;

  @Column({ name: 'NOTA_LEGAL_DEFECTO', type: 'text', nullable: true })
  notaLegalDefecto: string | null;

  @Column({ name: 'COLOR_PRIMARIO', type: 'varchar', length: 20, nullable: true })
  colorPrimario: string | null;

  @Column({ name: 'PLANTILLA_CONFIG', type: 'text', nullable: true })
  plantillaConfig: string | null;

  @Column({ name: 'VALIDEZ_DIAS_DEFECTO', type: 'int', nullable: true })
  validezDiasDefecto: number | null;

  @Column({ name: 'SIGUIENTE_CONSECUTIVO', type: 'int', nullable: true })
  siguienteConsecutivo: number | null;

  @Column({ name: 'MODULO_CATALOGO', type: 'tinyint', default: 1 })
  moduloCatalogo: number;

  @Column({ name: 'MODULO_EQUIPOS_QR', type: 'tinyint', default: 1 })
  moduloEquiposQr: number;

  @Column({ name: 'SIGUIENTE_EQUIPO_SEQ', type: 'int', default: 1 })
  siguienteEquipoSeq: number;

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
