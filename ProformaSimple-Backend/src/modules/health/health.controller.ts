import { Controller, Get, Inject } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  @Get()
  async getHealth() {
    let database = 'down';
    try {
      await this.db.query('SELECT 1');
      database = 'ok';
    } catch {
      database = 'error';
    }
    return {
      status: 'ok',
      service: 'profab-backend',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
