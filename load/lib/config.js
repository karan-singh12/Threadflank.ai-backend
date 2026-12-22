// Shared settings. BASE_URL is the API origin without /api, e.g. http://localhost:3003
export const BASE_URL = (__ENV.BASE_URL || "http://localhost:3003").replace(/\/+$/, "");
export const API = `${BASE_URL}/api`;

// Skips the rate limiter outside production (the API ignores it in production)
export const headers = {
  "Content-Type": "application/json",
  ...(__ENV.LOAD_TEST_KEY ? { "x-load-test-key": __ENV.LOAD_TEST_KEY } : {}),
};

export const readThresholds = {
  http_req_failed: ["rate<0.01"],
  "http_req_duration{kind:read}": ["p(95)<500"],
};
