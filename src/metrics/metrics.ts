import * as http from "http";
import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from "prom-client";

// One registry for the process. /metrics is served on its own port (METRICS_PORT, default 9464)
// that the reverse proxy never exposes, so it stays off the public API, its prefix and throttler
export const registry = new Registry();
collectDefaultMetrics({ register: registry });

export const httpRequests = new Counter({
  name: "http_requests_total",
  help: "HTTP requests by method, route pattern and status",
  labelNames: ["method", "route", "status"] as const,
  registers: [registry],
});

export const httpDuration = new Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration by method, route pattern and status",
  labelNames: ["method", "route", "status"] as const,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, 60],
  registers: [registry],
});

export const aiCallDuration = new Histogram({
  name: "ai_call_duration_seconds",
  help: "AI provider call duration by provider, task and outcome",
  labelNames: ["provider", "task", "success"] as const,
  buckets: [0.25, 0.5, 1, 2, 5, 10, 20, 40, 60, 120],
  registers: [registry],
});

export const aiCallCost = new Counter({
  name: "ai_call_cost_usd_total",
  help: "Estimated AI spend in USD by provider",
  labelNames: ["provider"] as const,
  registers: [registry],
});

export const drapeStageDuration = new Histogram({
  name: "drape_stage_duration_seconds",
  help: "Drape pipeline stage duration, failed attempts included",
  labelNames: ["stage"] as const,
  buckets: [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 40, 60, 120, 300],
  registers: [registry],
});

// render: one person dressed, compose: a group image, fetch: result bytes from the engine,
// store: upload to storage
export type DrapeStage = "render" | "compose" | "video" | "fetch" | "cutout" | "store";

// Failures are timed too: a render that hangs until its timeout is what this should show
export async function timeDrapeStage<T>(stage: DrapeStage, work: () => Promise<T>): Promise<T> {
  const end = drapeStageDuration.startTimer({ stage });
  try {
    return await work();
  } finally {
    end();
  }
}

// Read at scrape time, so nothing polls between scrapes
type SocketServer = { engine?: { clientsCount?: number } };
let socketServer: SocketServer | null = null;
export const trackSocketServer = (server: SocketServer) => {
  socketServer = server;
};

new Gauge({
  name: "socketio_connected_clients",
  help: "Socket.IO clients connected to this instance",
  registers: [registry],
  collect() {
    this.set(socketServer?.engine?.clientsCount ?? 0);
  },
});

type CountingQueue = { name: string; getJobCounts: (...states: string[]) => Promise<Record<string, number>> };
const queues: CountingQueue[] = [];
export const trackQueue = (queue: CountingQueue) => {
  if (!queues.includes(queue)) queues.push(queue);
};

const QUEUE_STATES = ["waiting", "active", "delayed", "failed", "completed"];
new Gauge({
  name: "bullmq_queue_jobs",
  help: "BullMQ jobs by queue and state",
  labelNames: ["queue", "state"] as const,
  registers: [registry],
  async collect() {
    this.reset();
    for (const q of queues) {
      try {
        const counts = await q.getJobCounts(...QUEUE_STATES);
        for (const state of QUEUE_STATES) this.set({ queue: q.name, state }, counts[state] ?? 0);
      } catch {
        // Redis down: report nothing rather than fail the whole scrape
      }
    }
  },
});

// Route pattern, never the raw URL, so IDs and scanner paths can't blow up label cardinality
export function recordHttp(method: string, route: string | undefined, status: number, seconds: number) {
  const labels = { method, route: route || "unmatched", status: String(status) };
  httpRequests.inc(labels);
  httpDuration.observe(labels, seconds);
}

export function startMetricsServer(port = Number(process.env.METRICS_PORT ?? 9464)): http.Server | null {
  if (!port || process.env.METRICS_PORT === "off") return null;
  const server = http.createServer(async (req, res) => {
    if (req.url !== "/metrics") {
      res.writeHead(404).end();
      return;
    }
    try {
      res.writeHead(200, { "Content-Type": registry.contentType }).end(await registry.metrics());
    } catch (err) {
      res.writeHead(500).end(String(err));
    }
  });
  server.listen(port);
  // Never holds the process open during graceful shutdown
  server.unref();
  return server;
}
