// Production misconfigurations that would otherwise fail silently: links in emails pointing at
// localhost, JWTs signed with the built-in fallback secret, or sandbox payments granting free credits
const REQUIRED = [
  "DATABASE_URL",
  "JWT_SECRET",
  "ADMIN_JWT_SECRET",
  "ADMIN_JWT_REFRESH_SECRET",
  "BRAND_JWT_SECRET",
  "BRAND_JWT_REFRESH_SECRET",
  "CORS_ORIGINS",
] as const;

// Links users click in emails, and browser origins; none may point at a local machine
const PUBLIC_URLS = [
  "USER_EMAIL_VERIFY_URL",
  "USER_PASSWORD_RESET_URL",
  "BRAND_EMAIL_VERIFY_URL",
  "BRAND_PASSWORD_RESET_URL",
  "ADMIN_PASSWORD_RESET_URL",
  "CORS_ORIGINS",
] as const;

const LOCAL_HOST = /(^|[/,\s@])(localhost|127\.0\.0\.1|0\.0\.0\.0)([:/,\s]|$)/i;

export function findProductionEnvProblems(env: NodeJS.ProcessEnv): string[] {
  const problems: string[] = [];

  for (const key of REQUIRED) {
    if (!env[key]?.trim()) problems.push(`${key} is not set`);
  }

  for (const key of PUBLIC_URLS) {
    const value = env[key]?.trim();
    if (!value) {
      if (!problems.includes(`${key} is not set`)) problems.push(`${key} is not set`);
      continue;
    }
    if (LOCAL_HOST.test(value)) problems.push(`${key} points at a local address (${value})`);
  }

  if (env.PAYMENTS_SANDBOX === "true") problems.push("PAYMENTS_SANDBOX=true grants credits without a real payment");

  return problems;
}

// Logs every problem; exits only with ENV_STRICT=true, so an older deploy missing a value keeps running
export function checkProductionEnv(env: NodeJS.ProcessEnv = process.env, log: (msg: string) => void = console.error): void {
  if (env.NODE_ENV !== "production") return;

  const problems = findProductionEnvProblems(env);
  if (!problems.length) return;

  for (const p of problems) log(`[env] ${p}`);

  if (env.ENV_STRICT === "true") {
    log(`[env] ${problems.length} production setting(s) wrong, refusing to start (ENV_STRICT=true)`);
    process.exit(1);
  }
}
