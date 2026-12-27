# Metrics: Prometheus and Grafana

The API serves Prometheus metrics at `http://<host>:9464/metrics`, on a separate port from the API (set `METRICS_PORT`, or `METRICS_PORT=off` to disable). The port is never published by `deploy/docker-compose.prod.yml` or proxied by Caddy, so it is not reachable from the internet.

## Run it locally

```bash
npm run start:dev                                  # API on :3003, metrics on :9464
docker compose --profile observability up -d       # Prometheus :9090, Grafana :3005
```

Open http://localhost:3005 → Dashboards → Threadflank → **Threadflank API** (anonymous view is on; admin password `admin` unless `GRAFANA_ADMIN_PASSWORD` is set). Prometheus scrapes both the compose `app` service and an API running on the host.

## Metrics

| Metric | Labels | Source |
|---|---|---|
| `http_requests_total`, `http_request_duration_seconds` | `method`, `route` (pattern, never the raw URL), `status` | Fastify `onResponse` hook in `main.ts` |
| `ai_call_duration_seconds`, `ai_call_cost_usd_total` | `provider`, `task`, `success` | `AiRequestLoggerService`, same numbers as `AiRequestLog` |
| `drape_stage_duration_seconds` | `stage` (`render`, `compose`, `video`, `fetch`, `cutout`, `store`) | `timeDrapeStage` in `DrapeService`, failed attempts included |
| `socketio_connected_clients` | | Socket.IO engine, read at scrape time |
| `bullmq_queue_jobs` | `queue`, `state` | `getJobCounts()`, read at scrape time |
| `process_*`, `nodejs_*` | | prom-client default metrics (memory, CPU, event loop lag, GC) |

Unmatched paths (scanners, typos) all share `route="unmatched"`, so label cardinality stays bounded.
