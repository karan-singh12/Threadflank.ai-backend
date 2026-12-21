import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { AdminJwtStrategy } from './strategies/admin-jwt.strategy';
import { AdminAuthGuard } from './guards/admin-auth.guard';
import { AdminRolesGuard } from './guards/admin-roles.guard';
import { PrismaModule } from '../../../prisma/prisma.module';
import { MailerModule } from '../../../shared/mailer/mailer.module';
import { AuditLogModule } from '../../../shared/audit/audit-log.module';
import { AppLogger } from '../../../shared/logger/logger.service';

// No default secret on purpose: AdminJwtStrategy passes its own secret on every call,
// so admin tokens can never fall back to the user JWT_SECRET
@Module({
  imports: [PrismaModule, MailerModule, AuditLogModule, JwtModule.register({})],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminJwtStrategy, AdminAuthGuard, AdminRolesGuard, AppLogger],
  exports: [AdminJwtStrategy, AdminAuthGuard, AdminRolesGuard],
})
export class AdminAuthModule {}
