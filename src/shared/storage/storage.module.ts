import { DynamicModule, Module } from '@nestjs/common';
import { STORAGE_PROVIDER } from './storage.interface';
import { LocalStorageProvider } from './local-storage.provider';
import { R2StorageProvider } from './r2-storage.provider';
import { SupabaseStorageProvider } from './supabase-storage.provider';

// Picks the storage backend at startup: R2 when R2_ACCOUNT_ID and R2_ACCESS_KEY_ID are set,
// else Supabase when SUPABASE_URL is set, else local disk under public/
@Module({})
export class StorageModule {
    static register(): DynamicModule {
        const useR2 = Boolean(process.env.R2_ACCOUNT_ID?.trim() && process.env.R2_ACCESS_KEY_ID?.trim());
        const useSupabase = !useR2 && Boolean(process.env.SUPABASE_URL?.trim());

        let providerClass: any = LocalStorageProvider;
        if (useR2) {
            providerClass = R2StorageProvider;
        } else if (useSupabase) {
            providerClass = SupabaseStorageProvider;
        }

        const storageProvider = {
            provide: STORAGE_PROVIDER,
            useClass: providerClass,
        };

        return {
            module: StorageModule,
            providers: [providerClass, storageProvider],
            exports: [STORAGE_PROVIDER],
        };
    }
}
