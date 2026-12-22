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
    const event = scrubEvent({ extra: { nested: [{ blob: photo }] }, message: "short" });
    expect(event.extra.nested[0].blob.length).toBeLessThan(2100);
    expect(event.message).toBe("short");
  });
});
