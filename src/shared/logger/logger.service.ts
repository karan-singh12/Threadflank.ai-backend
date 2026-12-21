import { Injectable, Logger } from '@nestjs/common';

// Thin wrapper over the Nest Logger with a context per call
//   this.logger.info("ChatGateway", "User connected", { userId })
@Injectable()
export class AppLogger {
  private readonly nestLogger = new Logger('App');

  info(context: string, message: string, meta?: Record<string, unknown>): void {
    const formatted = meta ? `${message} | ${JSON.stringify(meta)}` : message;
    this.nestLogger.log(`[${context}] ${formatted}`);
  }

  warn(context: string, message: string, meta?: Record<string, unknown>): void {
    const formatted = meta ? `${message} | ${JSON.stringify(meta)}` : message;
    this.nestLogger.warn(`[${context}] ${formatted}`);
  }

  error(context: string, message: string, error?: unknown): void {
    const errMessage = error instanceof Error ? error.message : String(error ?? '');
    this.nestLogger.error(`[${context}] ${message}${errMessage ? ` — ${errMessage}` : ''}`);
  }

  // only visible in development
  debug(context: string, message: string, meta?: Record<string, unknown>): void {
    if (process.env.NODE_ENV !== 'production') {
      const formatted = meta ? `${message} | ${JSON.stringify(meta)}` : message;
      this.nestLogger.debug(`[${context}] ${formatted}`);
    }
  }
}
