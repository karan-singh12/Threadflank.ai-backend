import { Injectable } from "@nestjs/common";
import { ThrottlerException, ThrottlerGuard } from "@nestjs/throttler";
import { getClientIp } from "../utils/client-ip.util";

// Rate limits by the real client IP when running behind a proxy (see getClientIp)
@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return getClientIp(req);
  }

  // A real 429 that clients can back off from, instead of a generic 500
  protected async throwThrottlingException(): Promise<void> {
    throw new ThrottlerException("Too many requests. Please slow down and try again later.");
  }
}
