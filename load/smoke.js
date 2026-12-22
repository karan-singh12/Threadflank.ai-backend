// CI smoke: 2 virtual users for 30 s against a freshly started API. Catches a broken boot or route,
// not capacity. Run: k6 run load/smoke.js
import http from "k6/http";
import { check, sleep } from "k6";
import { API, BASE_URL, headers } from "./lib/config.js";

export const options = {
  vus: 2,
  duration: "30s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<2000"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const ready = http.get(`${BASE_URL}/readyz`, { headers });
  check(ready, { "readyz 200": (r) => r.status === 200 });

  const feed = http.get(`${API}/feed/media?limit=12`, { headers, tags: { kind: "read" } });
  check(feed, { "feed 200": (r) => r.status === 200 });

  const directory = http.get(`${API}/brands/directory`, { headers, tags: { kind: "read" } });
  check(directory, { "directory 200": (r) => r.status === 200 });

  sleep(1);
}
