import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  async onApplicationShutdown() {
    if (this.db.isInitialized) {
      await this.db.destroy();
    }
  }
}
