import { hashUserId, scrubEvent } from "./sentry-scrub";

describe("scrubEvent", () => {
  const photo = `data:image/jpeg;base64,${"A".repeat(50_000)}`;

  it("drops bodies, cookies, auth headers and token query params", () => {
    const event = scrubEvent({
      request: {
        url: "https://api.threadflank.com/api/drape/tryon?token=abc&page=2",
        data: { selfie: photo },
        cookies: { session: "x" },
        headers: { Authorization: "Bearer abc", "user-agent": "jest", Cookie: "s=1" },
        query_string: "token=abc&page=2",
      },
    });

    expect(event.request.data).toBeUndefined();
    expect(event.request.cookies).toBeUndefined();
    expect(event.request.headers).toEqual({ "user-agent": "jest" });
    expect(event.request.query_string).toBe("page=2");
    expect(event.request.url).toBe("https://api.threadflank.com/api/drape/tryon?page=2");
  });

  it("keeps only a hashed user id", () => {
    const event = scrubEvent({ user: { id: "user-1", email: "a@b.com", username: "a" } });
    expect(event.user).toEqual({ id: hashUserId("user-1") });
    expect(JSON.stringify(event)).not.toContain("a@b.com");
  });

  it("truncates long strings anywhere in the event", () => {
    const event = scrubEvent({ extra: { nested: [{ blob: "A".repeat(50_000) }] }, message: "short" });
    expect(event.extra.nested[0].blob.length).toBeLessThan(2100);
    expect(event.message).toBe("short");
  });

  it("redacts photos, tokens and emails quoted inside free text", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln";
    const event = scrubEvent({
      exception: { values: [{ value: `No account for a@b.com, token ${jwt}, image ${photo}` }] },
      extra: { note: "open https://x.test/reset?token=abc123&page=2" },
    });

    expect(event.exception.values[0].value).toBe("No account for [email], token [jwt], image [data-uri]");
    expect(event.extra.note).toBe("open https://x.test/reset?token=[redacted]&page=2");
  });

  it("redacts query secrets in streamed span attributes", () => {
    const span = scrubEvent({
      name: "POST /api/user/auth/login",
      attributes: { "url.path": "/api/user/auth/login?token=abc123", "url.query": "token=abc123&page=2" },
    });

    expect(span.attributes["url.path"]).toBe("/api/user/auth/login?token=[redacted]");
    expect(span.attributes["url.query"]).toBe("token=[redacted]&page=2");
  });

  it("leaves package versions in stack paths alone", () => {
    const frame = "node_modules/.pnpm/next@16.3.0/dist/server.js";
    expect(scrubEvent({ message: frame }).message).toBe(frame);
  });
});
