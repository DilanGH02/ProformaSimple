import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { Environment } from '../config/environment';
import { DatabaseLifecycle } from './database.lifecycle';
import { SequentialIdSubscriber } from './sequential-id.subscriber';

@Global()
@Module({
  providers: [
    {
      provide: 'DATABASE',
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Environment, true>) => {
        const useSeq = config.get('dbUseSequenceTable', { infer: true });
        const subscriber = new SequentialIdSubscriber(useSeq);

        const dataSource = new DataSource({
          type: 'mysql',
          host: config.get('dbHost', { infer: true }),
          port: config.get('dbPort', { infer: true }),
          username: config.get('dbUsername', { infer: true }),
          password: config.get('dbPassword', { infer: true }),
          database: config.get('dbDatabase', { infer: true }),
          entities: [
            join(__dirname, '..', 'modules', '**', 'entity', '*.entity.{js,ts}'),
          ],
          synchronize: false,
          charset: 'utf8mb4',
          dateStrings: ['DATE'],
          extra: {
            connectionLimit: config.get('dbPoolSize', { infer: true }),
          },
          ssl: config.get('dbSsl', { infer: true })
            ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
            : undefined,
        });

        await dataSource.initialize();
        if (useSeq) {
          dataSource.subscribers.push(subscriber);
          await subscriber.ensureSequenceTable(dataSource);
        }
        return dataSource;
      },
    },
    DatabaseLifecycle,
  ],
  exports: ['DATABASE'],
})
export class DatabaseModule {}
