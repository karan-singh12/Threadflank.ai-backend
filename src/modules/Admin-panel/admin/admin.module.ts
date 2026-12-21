import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard/dashboard.controller';
import { AdminUsersController } from './users/admin-users.controller';
import { ReportsController } from './reports/reports.controller';
import { AdminService } from './admin.service';
import { ReportsService } from './reports/reports.service';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AuthModule } from '../../User-panel/auth/auth.module';
import { AppLogger } from '../../../shared/logger/logger.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [DashboardController, AdminUsersController, ReportsController],
  providers: [AdminService, ReportsService, AppLogger],
  exports: [AdminService, ReportsService],
})
export class AdminModule {}
