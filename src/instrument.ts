import * as Sentry from "@sentry/nestjs";
import { scrubEvent } from "./common/observability/sentry-scrub";

// Loaded first in main.ts so Sentry can instrument everything after it. Off without SENTRY_DSN
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
    release: process.env.GIT_SHA,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),

    // The SDK collects bodies, query data and prompts by default. Drape bodies hold selfies and
    // garment photos, and AI prompts can hold user text, so collect none of it
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: { allow: ["user-agent", "content-type", "content-length"] }, response: false },
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
    },

    beforeSend: (event) => scrubEvent(event),
    // The SDK streams spans by default, and their url attributes keep the query string
    beforeSendSpan: (span) => scrubEvent(span),
    beforeBreadcrumb: (crumb) => (crumb.category === "console" ? null : crumb),
  });
}
