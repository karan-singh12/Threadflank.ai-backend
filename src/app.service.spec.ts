import { ServiceUnavailableException } from "@nestjs/common";
import { AppService } from "./app.service";
import { AppController } from "./app.controller";

describe("AppService readiness", () => {
  const makePrisma = (shouldFail = false) =>
    ({
      $queryRaw: shouldFail
        ? jest.fn().mockRejectedValue(new Error("Connection refused"))
        : jest.fn().mockResolvedValue([{ "?column?": 1 }]),
    }) as any;

  const makeRedis = (shouldFail = false) =>
    ({
      getClient: () => ({
        ping: shouldFail
          ? jest.fn().mockRejectedValue(new Error("Redis offline"))
          : jest.fn().mockResolvedValue("PONG"),
      }),
    }) as any;

  const env = { ...process.env };

  beforeEach(() => {
    // The shutdown hook arms a 25 s force-exit timer that must never fire inside Jest
    jest.useFakeTimers();
    delete process.env.REDIS_HOST;
    delete process.env.REDIS_URL;
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    process.env = { ...env };
    jest.restoreAllMocks();
  });

  it("returns ready=true when DB is up and Redis is not configured", async () => {
    const service = new AppService(makePrisma(false), makeRedis(true));
    const result = await service.getReadinessStatus();

    expect(result.ready).toBe(true);
    expect(result.database).toBe("connected");
    expect(result.redis).toBe("not_configured");
  });

  it("returns ready=true when DB is up and configured Redis is connected", async () => {
    process.env.REDIS_HOST = "redis";
    const service = new AppService(makePrisma(false), makeRedis(false));
    const result = await service.getReadinessStatus();

    expect(result.ready).toBe(true);
    expect(result.database).toBe("connected");
    expect(result.redis).toBe("connected");
  });

  it("returns ready=false when configured Redis is down", async () => {
    process.env.REDIS_HOST = "redis";
    const service = new AppService(makePrisma(false), makeRedis(true));
    const result = await service.getReadinessStatus();

    expect(result.ready).toBe(false);
    expect(result.redis).toBe("disconnected");
    expect(result.error).toContain("Redis offline");
  });

  it("returns ready=false when DB check fails", async () => {
    const service = new AppService(makePrisma(true), makeRedis(false));
    const result = await service.getReadinessStatus();

    expect(result.ready).toBe(false);
    expect(result.database).toBe("disconnected");
    expect(result.error).toContain("Connection refused");
  });

  it("returns ready=false immediately when shutting down", async () => {
    const prisma = makePrisma(false);
    const service = new AppService(prisma, makeRedis(false));

    service.beforeApplicationShutdown("SIGTERM");
    const result = await service.getReadinessStatus();

    expect(result.ready).toBe(false);
    expect(result.error).toBe("Server is shutting down");
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it("AppController throws 503 ServiceUnavailableException when not ready", async () => {
    const service = new AppService(makePrisma(false), undefined);
    service.beforeApplicationShutdown("SIGTERM");
    const controller = new AppController(service);

    await expect(controller.getReadiness()).rejects.toThrow(ServiceUnavailableException);
  });
});
