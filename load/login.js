// Login under load: bcrypt makes this CPU-bound, so it shows how many sign-ins a box can take.
// Needs a verified test account: -e LOGIN_EMAIL=... -e LOGIN_PASSWORD=...
import http from "k6/http";
import { check, sleep } from "k6";
import { API, headers } from "./lib/config.js";

export const options = {
  stages: [
    { duration: "30s", target: 10 },
    { duration: "2m", target: Number(__ENV.TARGET_VUS || 20) },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1000"],
  },
};

export default function () {
  const res = http.post(`${API}/user/auth/login`, JSON.stringify({ email: __ENV.LOGIN_EMAIL, password: __ENV.LOGIN_PASSWORD }), { headers });
  check(res, { "login 200/201": (r) => r.status === 200 || r.status === 201 });
  sleep(1);
}
