import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../../database/decimal.transformer';

@Entity('catalogo_items')
export class CatalogoItemEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'TIPO', type: 'varchar', length: 20, nullable: true })
  tipo: string | null;

  @Column({ name: 'SKU', type: 'varchar', length: 50, nullable: true })
  sku: string | null;

  @Column({ name: 'CATEGORIA', type: 'varchar', length: 100, nullable: true })
  categoria: string | null;

  @Column({ name: 'NOMBRE', type: 'varchar', length: 180, nullable: true })
  nombre: string | null;

  @Column({ name: 'DESCRIPCION', type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ name: 'UNIDAD', type: 'varchar', length: 30, nullable: true })
  unidad: string | null;

  @Column({
    name: 'PRECIO_VENTA',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  precioVenta: number | null;

  @Column({
    name: 'COSTO',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  costo: number | null;

  @Column({ name: 'CONTROLA_STOCK', type: 'tinyint', nullable: true })
  controlaStock: number | null;

  @Column({
    name: 'STOCK_ACTUAL',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  stockActual: number | null;

  @Column({
    name: 'STOCK_MINIMO',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  stockMinimo: number | null;

  @Column({ name: 'UBICACION', type: 'varchar', length: 150, nullable: true })
  ubicacion: string | null;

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
