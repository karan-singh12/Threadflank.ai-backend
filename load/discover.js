// Read-heavy browse traffic: the Discover feed and brand directory, the busiest public pages.
// Ramps to TARGET_VUS (default 50). Run: k6 run -e BASE_URL=... -e LOAD_TEST_KEY=... load/discover.js
import http from "k6/http";
import { check, sleep } from "k6";
import { API, headers, readThresholds } from "./lib/config.js";

const target = Number(__ENV.TARGET_VUS || 50);

export const options = {
  stages: [
    { duration: "1m", target: Math.ceil(target / 2) },
    { duration: "3m", target },
    { duration: "1m", target: 0 },
  ],
  thresholds: readThresholds,
};

export default function () {
  const responses = http.batch([
    ["GET", `${API}/feed/media?limit=20`, null, { headers, tags: { kind: "read", name: "feed" } }],
    ["GET", `${API}/brands/directory`, null, { headers, tags: { kind: "read", name: "directory" } }],
    ["GET", `${API}/brands/showcase`, null, { headers, tags: { kind: "read", name: "showcase" } }],
  ]);
  for (const r of responses) check(r, { "status 200": (res) => res.status === 200 });
  sleep(Math.random() * 2 + 1);
}
