import { BeforeApplicationShutdown, Injectable, Logger, Optional } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import { RedisService } from "./cache/redis.service";

type ConnectionStatus = "connected" | "disconnected";

interface DependencyCheck {
  status: ConnectionStatus;
  latencyMs: number;
  error?: string;
}

export interface SystemHealth {
  status: "ok" | "degraded" | "error";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  memory: {
    rss: string;
    heapTotal: string;
    heapUsed: string;
  };
  checks: {
    database: DependencyCheck;
    redis: DependencyCheck;
  };
}

const SERVICE_NAME = "Threadflank API";

@Injectable()
export class AppService implements BeforeApplicationShutdown {
  private readonly logger = new Logger(AppService.name);
  private shuttingDown = false;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly redisService?: RedisService,
  ) {}

  beforeApplicationShutdown(signal?: string) {
    if (this.shuttingDown) return;
    this.shuttingDown = true;
    this.logger.warn(`Shutdown initiated (${signal ?? "unknown"}), failing readiness probes`);

    // Hard exit if any connection or worker hangs past Docker's stop_grace_period
    const forceExitTimer = setTimeout(() => {
      this.logger.error("Graceful shutdown timed out after 25s, forcing exit");
      process.exit(1);
    }, 25_000);
    forceExitTimer.unref();
  }

  async getHealthStatus(): Promise<SystemHealth> {
    const mem = process.memoryUsage();
    const database = await this.checkDatabase();
    const redis = await this.checkRedis();

    // Without the database nothing works, without Redis we only lose caching and realtime fan-out
    let status: SystemHealth["status"] = "ok";
    if (database.status !== "connected") status = "error";
    else if (redis.status !== "connected") status = "degraded";

    return {
      status,
      service: SERVICE_NAME,
      version: process.env.API_VERSION || "1.0.0",
      environment: process.env.NODE_ENV || "development",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rss: this.formatBytes(mem.rss),
        heapTotal: this.formatBytes(mem.heapTotal),
        heapUsed: this.formatBytes(mem.heapUsed),
      },
      checks: { database, redis },
    };
  }

  getLivenessStatus() {
    return {
      status: "alive",
      service: SERVICE_NAME,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  async getReadinessStatus() {
    if (this.shuttingDown) {
      return {
        ready: false,
        service: SERVICE_NAME,
        database: "disconnected",
        redis: this.redisService ? "disconnected" : "not_configured",
        latencyMs: 0,
        error: "Server is shutting down",
        timestamp: new Date().toISOString(),
      };
    }

    // Redis gates readiness only when configured, so a local run without it stays ready
    const redisConfigured = !!this.redisService && !!(process.env.REDIS_HOST || process.env.REDIS_URL);
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      redisConfigured ? this.checkRedis() : Promise.resolve(null),
    ]);
    const dbUp = database.status === "connected";
    const redisUp = !redis || redis.status === "connected";
    const ready = dbUp && redisUp;

    let error: string | undefined;
    if (!dbUp) error = database.error || "Database unreachable";
    else if (!redisUp) error = redis?.error || "Redis unreachable";

    return {
      ready,
      service: SERVICE_NAME,
      database: database.status,
      redis: redis ? redis.status : "not_configured",
      latencyMs: database.latencyMs,
      ...(error ? { error } : {}),
      timestamp: new Date().toISOString(),
    };
  }

  private async checkDatabase(): Promise<DependencyCheck> {
    const start = Date.now();

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: "connected", latencyMs: Date.now() - start };
    } catch (err: any) {
      return {
        status: "disconnected",
        latencyMs: Date.now() - start,
        error: err?.message || "Database ping failed",
      };
    }
  }

  private async checkRedis(): Promise<DependencyCheck> {
    if (!this.redisService) {
      return { status: "disconnected", latencyMs: 0, error: "RedisService not initialized" };
    }

    const start = Date.now();

    try {
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Redis ping timeout (1s)")), 1000),
      );
      await Promise.race([this.redisService.getClient().ping(), timeout]);

      return { status: "connected", latencyMs: Date.now() - start };
    } catch (err: any) {
      return {
        status: "disconnected",
        latencyMs: Date.now() - start,
        error: err?.message || "Redis ping failed",
      };
    }
  }

  private formatBytes(bytes: number): string {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}
