import { isLoadTestRequest } from "./load-test-bypass";

describe("isLoadTestRequest", () => {
  const key = "k6-local-key-0123456789";
  const headers = { "x-load-test-key": key };

  it("is never on in production, even with the right key", () => {
    expect(isLoadTestRequest(headers, { NODE_ENV: "production", LOAD_TEST_KEY: key })).toBe(false);
  });

  it("bypasses outside production with the matching key", () => {
    expect(isLoadTestRequest(headers, { NODE_ENV: "development", LOAD_TEST_KEY: key })).toBe(true);
  });

  it("needs a key on the server, of at least 16 characters", () => {
    expect(isLoadTestRequest(headers, { NODE_ENV: "development" })).toBe(false);
    expect(isLoadTestRequest({ "x-load-test-key": "short" }, { NODE_ENV: "development", LOAD_TEST_KEY: "short" })).toBe(false);
  });

  it("rejects a wrong or missing header", () => {
    const env = { NODE_ENV: "development", LOAD_TEST_KEY: key };
    expect(isLoadTestRequest({ "x-load-test-key": key.replace("k6", "x6") }, env)).toBe(false);
    expect(isLoadTestRequest({}, env)).toBe(false);
    expect(isLoadTestRequest(undefined, env)).toBe(false);
  });
});
