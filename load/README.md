# Load tests (k6)

Scripts for [k6](https://grafana.com/docs/k6/latest/). `BASE_URL` is the API origin **without** `/api`.

| Script | What it measures | Needs |
|---|---|---|
| `smoke.js` | Boots and serves: 2 users, 30 s. Runs in CI on every push | nothing |
| `discover.js` | Feed + brand directory + showcase reads, ramping to `TARGET_VUS` (50) | nothing |
| `login.js` | Sign-ins per second (bcrypt bound) | `LOGIN_EMAIL`, `LOGIN_PASSWORD` of a verified test account |
| `socket.js` | Live Socket.IO connections one instance holds | `TOKEN` (user JWT) |
| `ask-data.js` | Admin text-to-SQL agent, 5 questions only (real calls cost money) | `ADMIN_TOKEN` |

Reads must hold `p(95) < 500 ms` and fewer than 1% failed requests.

## AI routes

Start the API with `AI_MOCK=true` and every AI text call returns a canned reply after
`AI_MOCK_DELAY_MS` (800 ms), so `ask-data.js` costs nothing and measures the API rather than the
vendor. It is ignored when `NODE_ENV=production`. Leave it off only for the few real calls that
give you engine latency numbers.

## Rate limiter

Outside production the limiter is off unless `THROTTLE_ENABLED=true`. To load-test with it on,
set `LOAD_TEST_KEY` (16+ characters) on the API and pass the same value to k6; requests carrying
it as `x-load-test-key` skip the limiter. The API ignores the header when `NODE_ENV=production`,
so never point these scripts at production: use a staging copy with its own database.

## Run

With k6 installed:

```bash
k6 run -e BASE_URL=http://localhost:3003 load/smoke.js
k6 run -e BASE_URL=https://staging-api.example.com -e LOAD_TEST_KEY=... -e TARGET_VUS=100 load/discover.js
```

Or with Docker (from the repo root; on Windows Git Bash prefix `MSYS_NO_PATHCONV=1`):

```bash
docker run --rm -v "$PWD/load:/load" -e BASE_URL=http://host.docker.internal:3003 grafana/k6 run /load/discover.js
```

Watch the Grafana dashboard (`docs/observability.md`) while a test runs: request rate, p95 by
route, event-loop lag and Postgres pool use show where it gives out first.
