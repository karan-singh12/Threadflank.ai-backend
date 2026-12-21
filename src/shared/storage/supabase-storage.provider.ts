import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as path from 'path';
import { IStorageProvider, StorageUploadOptions, StorageUploadResult } from './storage.interface';

// Each folder maps to a Supabase bucket. drape-results, twin-images, model-images and
// garment-images can be renamed with SUPABASE_STORAGE_BUCKET_* env vars, other names are used as-is.
// Buckets must already exist as public-read, this provider never creates them
@Injectable()
export class SupabaseStorageProvider implements IStorageProvider, OnModuleInit {
    private readonly logger = new Logger(SupabaseStorageProvider.name);
    private client: SupabaseClient;

    private readonly bucketMap: Record<string, string> = {
        'drape-results': process.env.SUPABASE_STORAGE_BUCKET_DRAPE || 'drape-results',
        'twin-images': process.env.SUPABASE_STORAGE_BUCKET_TWINS || 'twin-images',
        'model-images': process.env.SUPABASE_STORAGE_BUCKET_MODELS || 'model-images',
        'garment-images': process.env.SUPABASE_STORAGE_BUCKET_GARMENTS || 'garment-images',
    };

    onModuleInit() {
        const url = process.env.SUPABASE_URL!;
        const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
        this.client = createClient(url, key, {
            auth: { persistSession: false },
        });
        this.logger.log('Supabase storage provider initialised');
    }

    private bucket(folder: string): string {
        return this.bucketMap[folder] ?? folder;
    }

    async save(options: StorageUploadOptions): Promise<StorageUploadResult> {
        const { buffer, filename, folder, mimetype } = options;
        const bucket = this.bucket(folder);
        const ext = path.extname(filename) || '.bin';
        const storagePath = `${Date.now()}-${path.basename(filename, ext)}${ext}`;

        const { error } = await this.client.storage
            .from(bucket)
            .upload(storagePath, buffer, {
                contentType: mimetype,
                upsert: false,
            });

        if (error) {
            this.logger.error(`Supabase upload failed [${bucket}/${storagePath}]: ${error.message}`);
            throw new Error(`Supabase storage error: ${error.message}`);
        }

        const { data: urlData } = this.client.storage
            .from(bucket)
            .getPublicUrl(storagePath);

        const publicUrl = urlData.publicUrl;

        this.logger.debug(`Uploaded to Supabase: ${bucket}/${storagePath}`);
        return {
            url: publicUrl,
            path: `${bucket}/${storagePath}`,
            size: buffer.length,
        };
    }

    async delete(storagePath: string): Promise<void> {
        // "<bucket>/<file>", as save() stores it
        const slashIndex = storagePath.indexOf('/');
        if (slashIndex === -1) {
            this.logger.warn(`Cannot delete — invalid path format: ${storagePath}`);
            return;
        }
        const bucket = storagePath.slice(0, slashIndex);
        const filePath = storagePath.slice(slashIndex + 1);

        const { error } = await this.client.storage.from(bucket).remove([filePath]);
        if (error) {
            this.logger.warn(`Supabase delete failed [${storagePath}]: ${error.message}`);
        }
    }
}
