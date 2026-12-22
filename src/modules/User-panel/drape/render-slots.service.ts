import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { RedisService } from '../../../cache/redis.service';

export class RendersBusyException extends HttpException {
    constructor(max: number) {
        super(
            {
                statusCode: HttpStatus.TOO_MANY_REQUESTS,
                code: 'RENDERS_BUSY',
                message: `You already have ${max} render${max === 1 ? '' : 's'} running. Wait for one to finish, then try again.`,
            },
            HttpStatus.TOO_MANY_REQUESTS,
        );
    }
}

// A slot held by a crashed process frees itself after this long
const SLOT_TTL_SECONDS = 600;

// Caps how many renders one user runs at once, so a single account can't drain the image
// engine's quota. Counts live in Redis so the cap holds across instances; in memory without it
@Injectable()
export class RenderSlotsService {
    private readonly local = new Map<string, number>();

    constructor(@Optional() private readonly redis?: RedisService) {}

    get max(): number {
        const n = parseInt(process.env.DRAPE_MAX_CONCURRENT ?? '', 10);
        return Number.isFinite(n) && n > 0 ? n : 2;
    }

    async run<T>(userId: string, work: () => Promise<T>): Promise<T> {
        const key = `render-slots:${userId}`;
        const store = await this.acquire(key);
        if (!store) throw new RendersBusyException(this.max);
        try {
            return await work();
        } finally {
            await this.release(key, store);
        }
    }

    private async acquire(key: string): Promise<'redis' | 'local' | null> {
        const client = this.redis?.getClient();
        if (client?.status === 'ready') {
            try {
                const n = await client.incr(key);
                await client.expire(key, SLOT_TTL_SECONDS);
                if (n > this.max) {
                    await client.decr(key);
                    return null;
                }
                return 'redis';
            } catch {
                // Redis dropped mid-call, fall through to the local count
            }
        }

        const n = (this.local.get(key) ?? 0) + 1;
        if (n > this.max) return null;
        this.local.set(key, n);
        return 'local';
    }

    private async release(key: string, store: 'redis' | 'local') {
        if (store === 'redis') {
            try {
                await this.redis?.getClient().decr(key);
            } catch {
                // The TTL frees the slot
            }
            return;
        }
        const n = (this.local.get(key) ?? 1) - 1;
        if (n > 0) this.local.set(key, n);
        else this.local.delete(key);
    }
}
