import * as http from "http";
import { AddressInfo } from "net";
import { recordHttp, registry, startMetricsServer, timeDrapeStage, trackQueue } from "./metrics";

const get = (port: number, path: string) =>
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    http
      .get({ host: "127.0.0.1", port, path }, (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
      })
      .on("error", reject);
  });

describe("metrics", () => {
  it("labels requests by route pattern, and unmatched paths share one label", async () => {
    recordHttp("GET", "/api/users/:id", 200, 0.05);
    recordHttp("GET", undefined, 404, 0.001);

    const text = await registry.metrics();
    expect(text).toContain('http_requests_total{method="GET",route="/api/users/:id",status="200"} 1');
    expect(text).toContain('http_requests_total{method="GET",route="unmatched",status="404"} 1');
  });

  it("reads queue counts at scrape time", async () => {
    trackQueue({ name: "background-jobs", getJobCounts: async () => ({ waiting: 3, active: 1 }) });
    const text = await registry.metrics();
    expect(text).toContain('bullmq_queue_jobs{queue="background-jobs",state="waiting"} 3');
    expect(text).toContain('bullmq_queue_jobs{queue="background-jobs",state="failed"} 0');
  });

  it("serves /metrics on its own port and 404s everything else", async () => {
    const port = await new Promise<number>((resolve) => {
      const probe = http.createServer().listen(0, () => {
        const p = (probe.address() as AddressInfo).port;
        probe.close(() => resolve(p));
      });
    });
    const server = startMetricsServer(port)!;
    await new Promise((r) => server.once("listening", r));

    const metrics = await get(port, "/metrics");
    expect(metrics.status).toBe(200);
    expect(metrics.body).toContain("process_cpu_user_seconds_total");
    expect((await get(port, "/api/health")).status).toBe(404);
    server.close();
  });

  it("times drape stages, failed ones too, and passes results and errors through", async () => {
    await expect(timeDrapeStage("render", async () => "image")).resolves.toBe("image");
    await expect(timeDrapeStage("render", async () => Promise.reject(new Error("engine down")))).rejects.toThrow("engine down");

    const text = await registry.metrics();
    expect(text).toContain('drape_stage_duration_seconds_count{stage="render"} 2');
  });

  it("stays off with METRICS_PORT=off", () => {
    process.env.METRICS_PORT = "off";
    expect(startMetricsServer()).toBeNull();
    delete process.env.METRICS_PORT;
  });
});
