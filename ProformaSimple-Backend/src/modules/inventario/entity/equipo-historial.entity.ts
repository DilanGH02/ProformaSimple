import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('equipo_historial')
export class EquipoHistorialEntity {
  @PrimaryGeneratedColumn({ name: 'ID', type: 'bigint' })
  id: number;

  @Column({ name: 'NEGOCIO_ID', type: 'bigint', nullable: true })
  negocioId: number | null;

  @Column({ name: 'EQUIPO_ID', type: 'bigint', nullable: true })
  equipoId: number | null;

  @Column({ name: 'COTIZACION_ID', type: 'bigint', nullable: true })
  cotizacionId: number | null;

  @Column({ name: 'TIPO_EVENTO', type: 'varchar', length: 80, nullable: true })
  tipoEvento: string | null;

  @Column({ name: 'ESTADO_OPERATIVO_ANTERIOR', type: 'varchar', length: 30, nullable: true })
  estadoOperativoAnterior: string | null;

  @Column({ name: 'ESTADO_OPERATIVO_RESULTANTE', type: 'varchar', length: 30, nullable: true })
  estadoOperativoResultante: string | null;

  @Column({ name: 'CLIENTE_NOMBRE_RESULTANTE', type: 'varchar', length: 150, nullable: true })
  clienteNombreResultante: string | null;

  @Column({ name: 'UBICACION_RESULTANTE', type: 'varchar', length: 180, nullable: true })
  ubicacionResultante: string | null;

  @Column({ name: 'FECHA_EVENTO', type: 'date', nullable: true })
  fechaEvento: string | null;

  @Column({ name: 'PROXIMO_VENCIMIENTO_RESULTANTE', type: 'date', nullable: true })
  proximoVencimientoResultante: string | null;

  @Column({ name: 'TECNICO_NOMBRE', type: 'varchar', length: 120, nullable: true })
  tecnicoNombre: string | null;

  @Column({ name: 'NOTA', type: 'text', nullable: true })
  nota: string | null;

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
