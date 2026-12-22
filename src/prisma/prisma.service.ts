import { Injectable, OnModuleInit, OnApplicationShutdown } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnApplicationShutdown {
  constructor() {
    const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/chat_db";
    // On Windows "localhost" resolves to ::1 first, and Docker Desktop's IPv6 forwarding can
    // stall long enough to hit the 2s connect timeout below. 127.0.0.1 connects in ~20ms.
    if (/@localhost[:/]/.test(connectionString)) {
      console.warn("[prisma] DATABASE_URL uses 'localhost'; use 127.0.0.1 to avoid slow IPv6 connects and connection timeouts.");
    }
    const pool = new Pool({
      connectionString,
      // Supabase's transaction pooler (port 6543) multiplexes client connections, so 10 is cheap;
      // 3 queued busy pages (Brands, Discover) past the connect timeout and returned 500s.
      max: Number(process.env.DB_POOL_MAX) || 10,
      idleTimeoutMillis: 30000,
      // A remote pooler (Supabase, Tokyo) often takes over 2s to hand out a connection from India;
      // 2s made scheduled jobs fail with "Connection terminated due to connection timeout".
      connectionTimeoutMillis: 10000,
    });
    // An idle connection that drops (database restart, network blip) is emitted as a pool
    // "error" event; with no listener Node treats it as fatal and the server exits.
    pool.on("error", (err) => console.warn("[prisma] idle database connection error:", err.message));
    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      console.log("[prisma] Connected to PostgreSQL");
    } catch (err: any) {
      console.warn("[prisma] Could not connect, the database may be offline:", err.message);
    }
  }

  async onApplicationShutdown() {
    await this.$disconnect();
    console.log("[prisma] Disconnected from PostgreSQL");
  }
}
