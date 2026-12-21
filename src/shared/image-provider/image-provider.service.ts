import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { GeminiImageProvider } from './gemini.provider';
import { ImageJob, ImageProvider, ImageResult } from './image-provider.interface';
import { ReplicateImageProvider } from './replicate.provider';

export type EngineAttempt = {
    provider: string;
    model: string;
    latencyMs: number;
    error: string;
};

@Injectable()
export class ImageProviderService {
    private readonly logger = new Logger(ImageProviderService.name);

    constructor(
        private readonly replicateProvider: ReplicateImageProvider,
        private readonly geminiProvider: GeminiImageProvider,
    ) {}

    // Order comes from IMAGE_ENGINES, default replicate then gemini
    private getEngineOrder(): ('replicate' | 'gemini')[] {
        const envOrder = process.env.IMAGE_ENGINES?.split(',')
            .map((s) => s.trim().toLowerCase())
            .filter((s): s is 'replicate' | 'gemini' => s === 'replicate' || s === 'gemini');

        if (envOrder && envOrder.length > 0) {
            return Array.from(new Set(envOrder));
        }

        return ['replicate', 'gemini'];
    }

    private getProvider(engine: 'replicate' | 'gemini'): ImageProvider {
        return engine === 'gemini' ? this.geminiProvider : this.replicateProvider;
    }

    // Callers check this before charging for a render, so a brand sees "not connected"
    // instead of paying for a request that can't run
    hasEngine(engines?: ('replicate' | 'gemini')[]): boolean {
        return this.getEngineOrder().some(
            (engine) => this.getProvider(engine).isConfigured() && (!engines || engines.includes(engine)),
        );
    }

    // Tries each engine in order and falls back on quota, rate limit or failure
    async generate(job: ImageJob): Promise<ImageResult> {
        const order = this.getEngineOrder();
        const configuredEngines = order.filter(
            (engine) => this.getProvider(engine).isConfigured() && (!job.engines || job.engines.includes(engine)),
        );

        if (configuredEngines.length === 0 && job.engines) {
            throw new InternalServerErrorException(
                `This render needs one of these image engines: ${job.engines.join(', ')}. Configure its API key in the backend environment.`,
            );
        }
        if (configuredEngines.length === 0) {
            throw new InternalServerErrorException(
                'No image generation provider is configured. Please provide GEMINI_API_KEY or REPLICATE_API_TOKEN in backend environment variables.',
            );
        }

        const failedAttempts: EngineAttempt[] = [];

        for (const engine of configuredEngines) {
            const provider = this.getProvider(engine);
            const startTime = Date.now();

            this.logger.log(`Attempting image generation with provider: ${engine}`);

            try {
                const result = await provider.generate(job);
                const latencyMs = Date.now() - startTime;
                this.logger.log(`Image generation succeeded via ${engine} in ${latencyMs}ms (model: ${result.model})`);
                return result;
            } catch (err: any) {
                const latencyMs = Date.now() - startTime;
                const errorMessage = err?.message || String(err);
                this.logger.warn(`Provider ${engine} failed after ${latencyMs}ms: ${errorMessage}`);

                failedAttempts.push({
                    provider: engine,
                    model: (err as any)?.model || engine,
                    latencyMs,
                    error: errorMessage,
                });
            }
        }

        const summary = failedAttempts
            .map((a) => `[${a.provider}] (${a.latencyMs}ms): ${a.error}`)
            .join('; ');

        this.logger.error(`All configured image providers failed: ${summary}`);

        throw new InternalServerErrorException(
            `All configured image providers failed: ${summary}`,
        );
    }
}
