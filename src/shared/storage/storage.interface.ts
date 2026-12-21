// Every storage backend implements this. Inject it with the STORAGE_PROVIDER token

export interface StorageUploadOptions {
    buffer: Buffer;
    // used for the extension
    filename: string;
    // A folder under public/ for local storage, the bucket name for Supabase
    folder: string;
    mimetype: string;
}

export interface StorageUploadResult {
    // Public URL, or a /public/... path for local storage
    url: string;
    // used by delete()
    path: string;
    size: number;
}

export interface IStorageProvider {
    save(options: StorageUploadOptions): Promise<StorageUploadResult>;
    delete(path: string): Promise<void>;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
