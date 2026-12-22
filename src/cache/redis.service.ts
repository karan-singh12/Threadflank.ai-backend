import { Injectable, OnApplicationShutdown } from "@nestjs/common";
import Redis from "ioredis";

@Injectable()
export class RedisService implements OnApplicationShutdown {
  private readonly client: Redis;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || "127.0.0.1",
      port: parseInt(process.env.REDIS_PORT, 10) || 6379,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
      enableOfflineQueue: false,
      lazyConnect: true,
    });

    this.client.on("error", () => {
      // Without a listener an offline Redis would crash the process
    });

    this.client.connect().catch((err) => {
      console.warn("Redis connection warning: Redis server might be offline.", err.message);
    });
  }

  getClient(): Redis {
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, "EX", ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async onApplicationShutdown() {
    await this.client.quit();
    console.log("[redis] Redis connection closed");
  }
}
