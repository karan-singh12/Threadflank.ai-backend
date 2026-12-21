// Shared image generation contract for Drape and Twin. Both use ImageProviderService,
// which owns the engine fallback chain

export type AspectRatio = '3:4' | '1:1' | '4:3' | '9:16' | '16:9';

export interface ImageJob {
    // For multi-image models, refer to inputs as "image 1", "image 2" and so on
    prompt: string;

    // Data URIs or public https URLs, in the order the prompt names them
    images?: string[];

    aspectRatio?: AspectRatio;

    // Limits which engines may run the job. Multi-image jobs pass ['gemini'] so they never
    // fall back to a model that ignores the extra images
    engines?: ('replicate' | 'gemini')[];

    // Tried before the configured default model
    geminiModel?: string;

    // When set, Replicate calls run() directly. model is only used for logging
    replicate?: {
        model: string;
        run: () => Promise<string>;
    };
}

export interface ImageResult {
    // Public URL or data URI
    url: string;
    // "replicate" | "gemini"
    provider: string;
    // e.g. "cuuupid/idm-vton"
    model: string;
}

export interface ImageProvider {
    // Whether the credentials are set, decides the provider order at startup
    isConfigured(): boolean;

    // Throws on failure, the caller decides whether to fall back
    generate(job: ImageJob): Promise<ImageResult>;
}

// Inject ImageProviderService, not the providers directly
export const IMAGE_PROVIDER = Symbol('IMAGE_PROVIDER');
