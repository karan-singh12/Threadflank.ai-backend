import { SkipThrottle as SkipThrottler } from "@nestjs/throttler";

// Skips the global rate limit, for health checks and webhooks.
// @nestjs/throttler only reads its own metadata, so this delegates to it
export const SkipThrottle = () => SkipThrottler({ default: true });
