import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";

const GREY = "\x1b[90m";
const CYAN = "\x1b[36m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RED = "\x1b[31m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest();
    const res = ctx.getResponse();

    const method = req.method || "GET";
    const url = req.originalUrl || req.url || "/";
    const startTime = Date.now();
    const userId = req.user?.userId || req.user?.id;
    const userTag = userId ? ` [User: ${userId}]` : "";

    console.log(`${this.time()} ${CYAN}-->${RESET} ${BOLD}${method}${RESET} ${url}${userTag}`);

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          const statusCode = res.statusCode || 200;
          const color = this.statusColor(statusCode);

          console.log(
            `${this.time()} ${GREEN}<--${RESET} ${BOLD}${method}${RESET} ${url} ${color}${statusCode}${RESET} ${GREY}(${duration}ms)${RESET}`
          );
        },
        error: (err) => {
          const duration = Date.now() - startTime;
          const statusCode = err.status || err.statusCode || 500;

          console.log(
            `${this.time()} ${RED}<--${RESET} ${BOLD}${method}${RESET} ${url} ${RED}${statusCode}${RESET} ${GREY}(${duration}ms)${RESET} ${RED}[Failed: ${err.message || "Error"}]${RESET}`
          );
        },
      })
    );
  }

  private time() {
    return `${GREY}[${new Date().toLocaleTimeString()}]${RESET}`;
  }

  private statusColor(statusCode: number) {
    if (statusCode >= 500) return RED;
    if (statusCode >= 400) return YELLOW;
    if (statusCode >= 300) return CYAN;
    return GREEN;
  }
}
