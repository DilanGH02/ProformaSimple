import {
  DataSource,
  EntityManager,
  EntitySubscriberInterface,
  InsertEvent,
} from 'typeorm';

/**
 * Parche provisional limpio para TiDB Cloud Serverless:
 *
 * En TiDB Serverless, cuando el contenedor entra en reposo tras ~15 min sin tráfico,
 * descarta el lote interno de 4,000 IDs de `AUTO_INCREMENT`.
 *
 * Este subscriber intercepta automáticamente cualquier `INSERT` de TypeORM cuando
 * `DB_USE_SEQUENCE_TABLE` está activo (automático en `*.tidbcloud.com`) y asigna el
 * siguiente `ID` correlativo real (`MAX + 1`) desde la tabla persistente `secuencias`.
 *
 * Cuando en el futuro se migre a un MySQL dedicado, basta con definir
 * `DB_USE_SEQUENCE_TABLE=false` (o eliminar este subscriber) sin tocar ninguna entidad ni servicio.
 */
export class SequentialIdSubscriber implements EntitySubscriberInterface {
  private schemaReadyPromise: Promise<void> | null = null;

  constructor(private readonly enabled: boolean) {}

  async ensureSequenceTable(dataSource: DataSource): Promise<void> {
    if (!this.enabled) return;
    if (!this.schemaReadyPromise) {
      this.schemaReadyPromise = this.initTableAndSync(dataSource).catch((err) => {
        this.schemaReadyPromise = null;
        throw err;
      });
    }
    return this.schemaReadyPromise;
  }

  private async initTableAndSync(dataSource: DataSource): Promise<void> {
    await dataSource.query(`
      CREATE TABLE IF NOT EXISTS secuencias (
        TABLA         VARCHAR(64) NOT NULL PRIMARY KEY
                      COMMENT 'Nombre físico de la tabla cuyo ID consecutivo se controla',
        ULTIMO_ID     BIGINT NOT NULL DEFAULT 0
                      COMMENT 'Último ID asignado de forma persistente en disco',
        DATE_MODIFIED DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                      COMMENT 'Fecha y hora de la última asignación de ID'
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        COMMENT='Control provisional de secuencias 1..N sin saltos para TiDB Serverless'
    `);

    for (const meta of dataSource.entityMetadatas) {
      const table = meta.tableName;
      if (!table || table === 'secuencias') continue;
      const hasNumericId = meta.primaryColumns.some(
        (col) => col.databaseName.toUpperCase() === 'ID',
      );
      if (!hasNumericId) continue;

      await dataSource.query(
        `INSERT INTO secuencias (TABLA, ULTIMO_ID)
         SELECT ?, COALESCE(MAX(ID), 0) FROM \`${table}\`
         ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID))`,
        [table],
      );
    }
  }

  async nextId(
    manager: EntityManager,
    dataSource: DataSource,
    tableName: string,
  ): Promise<number> {
    await this.ensureSequenceTable(dataSource);

    // Incremento atómico usando LAST_INSERT_ID(expr), soportado nativamente por MySQL 8 y TiDB:
    // bloquea únicamente la fila de `tableName` y devuelve el valor exacto asignado a esta conexión
    // mediante `affectedRows / insertId` sin requerir un segundo round-trip SELECT.
    const updateRes = await manager.query<{
      affectedRows?: number;
      insertId?: number | string;
    }>(
      `UPDATE secuencias
       SET ULTIMO_ID = LAST_INSERT_ID(ULTIMO_ID + 1)
       WHERE TABLA = ?`,
      [tableName],
    );

    if (updateRes && Number(updateRes.affectedRows) > 0 && Number(updateRes.insertId) > 0) {
      return Number(updateRes.insertId);
    }

    // Si la tabla es nueva y aún no tenía fila en `secuencias`, la inicializamos con MAX(ID) + 1
    await manager.query(
      `INSERT INTO secuencias (TABLA, ULTIMO_ID)
       SELECT ?, COALESCE(MAX(ID), 0) FROM \`${tableName}\`
       ON DUPLICATE KEY UPDATE ULTIMO_ID = GREATEST(ULTIMO_ID, VALUES(ULTIMO_ID))`,
      [tableName],
    );

    const retryRes = await manager.query<{ insertId?: number | string }>(
      `UPDATE secuencias
       SET ULTIMO_ID = LAST_INSERT_ID(ULTIMO_ID + 1)
       WHERE TABLA = ?`,
      [tableName],
    );
    return Number(retryRes.insertId);
  }

  async beforeInsert(event: InsertEvent<Record<string, unknown>>): Promise<void> {
    if (!this.enabled || !event.entity) return;

    const tableName = event.metadata.tableName;
    if (!tableName || tableName === 'secuencias') return;

    const idCol = event.metadata.primaryColumns.find(
      (col) => col.databaseName.toUpperCase() === 'ID' && col.isGenerated,
    );
    if (!idCol) return;

    const propName = idCol.propertyName;
    const currentVal = event.entity[propName];
    if (currentVal !== undefined && currentVal !== null && Number(currentVal) > 0) {
      return;
    }

    const assignedId = await this.nextId(
      event.manager,
      event.connection,
      tableName,
    );
    event.entity[propName] = assignedId;
  }
}
