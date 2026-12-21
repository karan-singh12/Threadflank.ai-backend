import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { BrandEventsService } from './brand-events.service';

// Global so any service can record a shopper action without importing the module
@Global()
@Module({
  imports: [PrismaModule],
  providers: [BrandEventsService],
  exports: [BrandEventsService],
})
export class BrandEventsModule {}
