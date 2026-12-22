import { timingSafeEqual } from "crypto";

// k6 runs send x-load-test-key so the rate limiter doesn't cap the test itself. Never honoured in
// production, and only with a LOAD_TEST_KEY of at least 16 characters
export function isLoadTestRequest(headers: Record<string, unknown> | undefined, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === "production") return false;
  const key = env.LOAD_TEST_KEY;
  if (!key || key.length < 16) return false;

  const sent = headers?.["x-load-test-key"];
  if (typeof sent !== "string" || sent.length !== key.length) return false;
  return timingSafeEqual(Buffer.from(sent), Buffer.from(key));
}
