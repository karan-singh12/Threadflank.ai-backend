import { IoAdapter } from "@nestjs/platform-socket.io";
import { ServerOptions } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import { trackSocketServer } from "../../metrics/metrics";

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor: any;
  private pubClient?: Redis;
  private subClient?: Redis;

  async connectToRedis(): Promise<boolean> {
    const host = process.env.REDIS_HOST || "127.0.0.1";
    const port = parseInt(process.env.REDIS_PORT, 10) || 6379;

    // Fast-failing probe so startup never blocks on an offline Redis
    const checkClient = new Redis({
      host,
      port,
      connectTimeout: 1000,
      maxRetriesPerRequest: 0,
    });
    checkClient.on("error", () => {});

    try {
      await checkClient.ping();

      const pubClient = new Redis({
        host,
        port,
        maxRetriesPerRequest: null,
      });
      pubClient.on("error", () => {});

      const subClient = pubClient.duplicate();
      subClient.on("error", () => {});

      this.pubClient = pubClient;
      this.subClient = subClient;
      this.adapterConstructor = createAdapter(pubClient, subClient);
      console.log(`[ws] Socket.IO using Redis at ${host}:${port}`);
      return true;
    } catch (err) {
      console.warn(`[WS] Redis offline: falling back to single-instance in-memory adapter.`, err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      checkClient.disconnect();
    }
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const server = super.createIOServer(port, options);
    trackSocketServer(server);
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }

  async close(server: any): Promise<void> {
    await super.close(server);
    await Promise.allSettled([
      this.pubClient?.quit(),
      this.subClient?.quit(),
    ]);
    console.log("[ws] Socket.IO server closed");
  }
}
