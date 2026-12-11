import { Controller, Get, Inject } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  @Get('ping')
  ping() {
    return {
      ok: true,
      service: 'salcot-backend',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('version')
  getAppVersion() {
    return {
      latestVersion: (process.env.APP_LATEST_VERSION || '1.0.0').trim(),
      minSupportedVersion: (process.env.APP_MIN_VERSION || '1.0.0').trim(),
      playStoreUrl: (
        process.env.APP_PLAYSTORE_URL ||
        'https://play.google.com/store/apps/details?id=com.salcot.app'
      ).trim(),
      releaseNotes: (process.env.APP_UPDATE_NOTES || '').trim(),
    };
  }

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
      service: 'salcot-backend',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
