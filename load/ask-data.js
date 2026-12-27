// Text-to-SQL agent (admin "Ask your data"). Run the API with AI_MOCK=true unless you want real
// engine latency: real calls cost money, so this stays tiny. Needs: -e ADMIN_TOKEN=...
import http from "k6/http";
import { check, sleep } from "k6";
import { API, headers } from "./lib/config.js";

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: { http_req_failed: ["rate<0.2"], http_req_duration: ["p(95)<20000"] },
};

const questions = [
  "How many users signed up in the last 7 days?",
  "Which 5 brands have the most published catalog items?",
  "What was the total estimated AI cost yesterday by provider?",
  "How many try-ons succeeded vs failed this week?",
  "How many credit packs were bought this month?",
];

export default function () {
  const question = questions[__ITER % questions.length];
  const res = http.post(`${API}/admin-panel/ai/ask-data`, JSON.stringify({ question }), {
    headers: { ...headers, Authorization: `Bearer ${__ENV.ADMIN_TOKEN}` },
    timeout: "60s",
  });
  check(res, { "answered": (r) => r.status === 200 || r.status === 201 });
  sleep(2);
}
