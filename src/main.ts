import * as dotenv from "dotenv";
dotenv.config();

import "./instrument";
import * as Sentry from "@sentry/nestjs";

// Some framework hooks (WebSocket connect/disconnect) are not awaited, so a failed
// promise there must be logged instead of crashing the process
process.on("unhandledRejection", (reason) => {
  console.error("[process] Unhandled promise rejection:", reason);
  Sentry.captureException(reason);
});

import { NestFactory } from "@nestjs/core";
import { Logger, ValidationPipe } from "@nestjs/common";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import * as path from "path";
import { Readable } from "stream";

import { AppModule } from "./app.module";
import { TransformInterceptor } from "./common/interceptors/transform.interceptor";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { RedisIoAdapter } from "./common/adapters/redis-io.adapter";
import { SecurityObservabilityService } from "./modules/Admin-panel/security-observability/security-observability.service";
import { getClientIp } from "./common/utils/client-ip.util";
import { checkProductionEnv } from "./config/production-env";
import { recordHttp, startMetricsServer } from "./metrics/metrics";

async function bootstrap() {
  checkProductionEnv();

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      // Drape sends twins and garment photos inline as data URIs, well past the 1 MB default
      bodyLimit: 30 * 1024 * 1024,

      // Guards against slowloris and hung connections
      connectionTimeout: 120_000,
      keepAliveTimeout: 65_000,

      // Mobile clients upload up to 100 MB over slow links
      requestTimeout: 300_000,
    })
  );

  const fastify = app.getHttpAdapter().getInstance();
  const securityService = app.get(SecurityObservabilityService);

  // Baseline security headers, the API has no use for framing, sniffing or referrers
  fastify.addHook("onSend", async (request: any, reply: any, payload: any) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("Referrer-Policy", "no-referrer");

    // Media is embedded by the web and mobile apps
    reply.header("Cross-Origin-Resource-Policy", "cross-origin");
    reply.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

    if (process.env.NODE_ENV === "production") {
      reply.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }

    // Swagger UI needs inline scripts and styles, so only the JSON API gets a strict CSP
    if (!request.raw?.url?.startsWith("/api/docs")) {
      reply.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    }

    return payload;
  });

  // Passive security telemetry, it never blocks or fails a request.
  // IP blocking is off on purpose: flood protection will sit in front of the API (Cloudflare)
  fastify.addHook("onResponse", async (request: any, reply: any) => {
    recordHttp(request.method, request.routeOptions?.url, reply.statusCode, (reply.elapsedTime || 0) / 1000);

    try {
      securityService.recordRequest({
        ip: getClientIp(request),
        method: request.method,
        url: request.raw?.url || request.url,
        statusCode: reply.statusCode,
        responseTime: reply.elapsedTime || 0,
        userAgent: request.headers?.["user-agent"] || "",
        query: request.query,
        body: request.body,
      });
    } catch {
      // ignore
    }
  });

  // Razorpay signs the exact webhook body, so keep the raw bytes before Fastify parses it
  fastify.addHook("preParsing", async (request: any, _reply: any, payload: any) => {
    if (!request.url?.startsWith("/api/billing/razorpay/webhook")) return payload;

    const chunks: Buffer[] = [];
    for await (const chunk of payload) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    request.rawBody = Buffer.concat(chunks);

    const replay = Readable.from([request.rawBody]) as Readable & { receivedEncodedLength?: number };
    replay.receivedEncodedLength = request.rawBody.length;
    return replay;
  });

  const redisIoAdapter = new RedisIoAdapter(app);
  if (await redisIoAdapter.connectToRedis()) {
    app.useWebSocketAdapter(redisIoAdapter);
  }

  await app.register(multipart, {
    limits: { fileSize: 100 * 1024 * 1024 },
  });

  await app.register(fastifyStatic, {
    root: path.join(process.cwd(), "public"),
    prefix: "/public/",
    decorateReply: false,
  });

  // Health routes stay outside /api so orchestrators and uptime monitors can reach them
  app.setGlobalPrefix("api", {
    exclude: ["", "health", "health/(.*)", "api/health", "api/health/(.*)", "livez", "readyz"],
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Threadflank API")
    .setDescription("Outfit Checker / Threadflank backend API")
    .setVersion(process.env.API_VERSION || "1.0.0")
    .addBearerAuth()
    .build();
  SwaggerModule.setup("api/docs", app, SwaggerModule.createDocument(app, swaggerConfig));

  // Leaving CORS_ORIGINS unset keeps allow-all, so existing deploys keep working
  const corsOrigins = (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins.length ? corsOrigins : "*",
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
    // X-Widget-* headers identify the embeddable try-on on brands' stores
    allowedHeaders: "Content-Type, Accept, Authorization, X-Widget-Key, X-Widget-Origin",
    maxAge: 86400,
  });

  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );

  app.enableShutdownHooks();

  const port = process.env.PORT || process.env.API_PORT || 3003;
  await app.listen(port, "0.0.0.0");
  startMetricsServer();

  new Logger("Bootstrap").log(`Server running on http://localhost:${port}`);
}

bootstrap();
