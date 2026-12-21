import { Injectable, Optional } from "@nestjs/common";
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
export class AppService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly redisService?: RedisService,
  ) {}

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
    const database = await this.checkDatabase();
    const ready = database.status === "connected";

    return {
      ready,
      service: SERVICE_NAME,
      database: database.status,
      latencyMs: database.latencyMs,
      ...(ready ? {} : { error: database.error || "Database unreachable" }),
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
