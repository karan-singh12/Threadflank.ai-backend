import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../../../prisma/prisma.module';
import { CutoutModule } from '../../../shared/cutout/cutout.module';
import { ImageProviderModule } from '../../../shared/image-provider/image-provider.module';
import { StorageModule } from '../../../shared/storage/storage.module';
import { PaymentsModule } from '../payments/payments.module';
import { DrapeController } from './drape.controller';
import { DrapeService } from './drape.service';
import { RenderSlotsService } from './render-slots.service';
import { CacheModule } from '../../../cache/cache.module';

@Module({
    imports: [
        PrismaModule,
        AuthModule,
        ImageProviderModule,
        StorageModule.register(),
        CutoutModule,
        PaymentsModule,
        CacheModule,
    ],
    controllers: [DrapeController],
    providers: [DrapeService, RenderSlotsService],
    exports: [DrapeService],
})
export class DrapeModule {}
