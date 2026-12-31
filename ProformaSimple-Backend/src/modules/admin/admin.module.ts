import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminMasterKeyGuard } from './admin-master-key.guard';
import { AdminController } from './admin.controller';

@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [AdminMasterKeyGuard],
})
export class AdminModule {}
