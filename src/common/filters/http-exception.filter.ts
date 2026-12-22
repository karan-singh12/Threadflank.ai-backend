import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from "@nestjs/common";
import { randomUUID } from "crypto";
import * as Sentry from "@sentry/nestjs";

const SENSITIVE_KEYS = ["password", "token", "secret", "apiKey", "creditCard", "refreshToken"];

// Scanner noise, already counted by the security module
const QUIET_STATUSES = [401, 403, 404, 429];

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = "Internal server error";
    let error = "InternalServerError";

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === "string") {
        message = res;
        error = exception.name;
      } else if (typeof res === "object" && res !== null) {
        message = (res as any).message || (res as any).error || message;
        error = (res as any).error || exception.name;
      }
    } else {
      error = exception?.name || "UnhandledError";
      message = exception instanceof Error ? exception.message : String(exception);
    }

    // class-validator returns an array of messages
    const formattedMessage = Array.isArray(message) ? message.join(", ") : message;
    const userId = request?.user?.userId || request?.user?.id || "anonymous";

    // One line for scanner noise, so real errors don't get buried under stack traces
    if (QUIET_STATUSES.includes(status)) {
      console.warn(`[${status}] ${request?.method} ${request?.url} (${userId})`);
    } else {
      this.logError(request, status, error, formattedMessage, userId, exception);

      // Only server faults go to Sentry; 4xx are the caller's problem
      if (status >= 500) {
        Sentry.withScope((scope) => {
          scope.setTag("route", `${request?.method} ${request?.routeOptions?.url ?? "unknown"}`);
          if (userId !== "anonymous") scope.setUser({ id: String(userId) });
          Sentry.captureException(exception);
        });
      }
    }

    const errors = Array.isArray(message)
      ? message.map((msg) => ({
          field: typeof msg === "string" ? msg.split(" ")[0] : "",
          message: msg,
        }))
      : undefined;

    response.status(status).send({
      success: false,
      statusCode: status,
      message: formattedMessage,
      error,
      errors,
      meta: {
        requestId: request?.id || request?.headers?.["x-request-id"] || randomUUID(),
        version: process.env.API_VERSION || "1.0.0",
      },
      timestamp: new Date().toISOString(),
    });
  }

  private logError(request: any, status: number, error: string, message: string, userId: string, exception: any) {
    const body = this.redactBody(request?.body);
    const stack = exception instanceof Error ? exception.stack : undefined;

    console.error(
      `\n\x1b[41m\x1b[37m[API ERROR CAUGHT]\x1b[0m \x1b[31m${request?.method} ${request?.url} -> HTTP ${status} (${error})\x1b[0m\n` +
        `  \x1b[1mTime:\x1b[0m    ${new Date().toISOString()}\n` +
        `  \x1b[1mMessage:\x1b[0m ${message}\n` +
        `  \x1b[1mUser:\x1b[0m    ${userId}\n` +
        (body ? `  \x1b[1mBody:\x1b[0m    ${JSON.stringify(body)}\n` : "") +
        (stack ? `  \x1b[90m${stack}\x1b[0m\n` : "")
    );
  }

  private redactBody(body: any) {
    if (!body || typeof body !== "object") return undefined;

    const copy = { ...body };
    for (const key of SENSITIVE_KEYS) {
      if (key in copy) copy[key] = "***REDACTED***";
    }
    return copy;
  }
}
