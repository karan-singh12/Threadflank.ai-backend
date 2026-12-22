import { checkProductionEnv, findProductionEnvProblems } from "./production-env";

const good = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://u:p@db.example.com:5432/app",
  JWT_SECRET: "a",
  ADMIN_JWT_SECRET: "b",
  ADMIN_JWT_REFRESH_SECRET: "c",
  BRAND_JWT_SECRET: "d",
  BRAND_JWT_REFRESH_SECRET: "e",
  CORS_ORIGINS: "https://threadflank.com,https://brands.threadflank.com",
  USER_EMAIL_VERIFY_URL: "https://threadflank.com/verify-email",
  USER_PASSWORD_RESET_URL: "https://threadflank.com/reset-password",
  BRAND_EMAIL_VERIFY_URL: "https://brands.threadflank.com/verify-email",
  BRAND_PASSWORD_RESET_URL: "https://brands.threadflank.com/reset-password",
  ADMIN_PASSWORD_RESET_URL: "https://admin.threadflank.com/reset-password/",
};

describe("production env check", () => {
  it("accepts a complete production config", () => {
    expect(findProductionEnvProblems(good)).toEqual([]);
  });

  it("reports missing secrets once each", () => {
    const problems = findProductionEnvProblems({ ...good, JWT_SECRET: "", CORS_ORIGINS: undefined });
    expect(problems).toEqual(["JWT_SECRET is not set", "CORS_ORIGINS is not set"]);
  });

  it("flags localhost links and sandbox payments", () => {
    const problems = findProductionEnvProblems({
      ...good,
      USER_EMAIL_VERIFY_URL: "http://localhost:3000/verify-email",
      CORS_ORIGINS: "https://threadflank.com,http://127.0.0.1:3000",
      PAYMENTS_SANDBOX: "true",
    });
    expect(problems).toHaveLength(3);
  });

  it("does not flag hosts that only contain the word localhost", () => {
    expect(findProductionEnvProblems({ ...good, CORS_ORIGINS: "https://notlocalhost.com" })).toEqual([]);
  });

  it("does nothing outside production", () => {
    const log = jest.fn();
    checkProductionEnv({ NODE_ENV: "development" }, log);
    expect(log).not.toHaveBeenCalled();
  });

  it("logs without exiting unless ENV_STRICT=true", () => {
    const log = jest.fn();
    const exit = jest.spyOn(process, "exit").mockImplementation((() => undefined) as never);

    checkProductionEnv({ ...good, JWT_SECRET: "" }, log);
    expect(log).toHaveBeenCalledWith("[env] JWT_SECRET is not set");
    expect(exit).not.toHaveBeenCalled();

    checkProductionEnv({ ...good, JWT_SECRET: "", ENV_STRICT: "true" }, log);
    expect(exit).toHaveBeenCalledWith(1);
    exit.mockRestore();
  });
});
