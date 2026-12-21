import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { randomUUID } from "crypto";

export interface ResponseMeta {
  pagination?: any;
  requestId?: string;
  version?: string;
}

export interface Response<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta: ResponseMeta;
  timestamp: string;
}

// Wraps every handler result in the standard { success, statusCode, message, data, meta } envelope
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const statusCode = response.statusCode;

    const requestId = request?.id || request?.headers?.["x-request-id"] || randomUUID();
    const version = process.env.API_VERSION || "1.0.0";

    return next.handle().pipe(
      map((data) => {
        const timestamp = new Date().toISOString();

        if (!data) {
          return {
            success: true,
            statusCode,
            message: "Success",
            data: null as any,
            meta: { requestId, version },
            timestamp,
          };
        }

        // Already an envelope, only fill in meta and timestamp
        if (typeof data === "object" && "success" in data && "statusCode" in data) {
          return {
            ...(data as any),
            meta: { requestId, version, ...((data as any).meta || {}) },
            timestamp: (data as any).timestamp || timestamp,
          };
        }

        // Handlers may return { message, data, meta } to customise the envelope
        let message = "Success";
        let responseData = data;
        let customMeta: any = {};

        if (typeof data === "object") {
          if ("message" in data) message = (data as any).message;

          if ("data" in data) responseData = (data as any).data;
          else if ("message" in data) responseData = null;

          if ("meta" in data) customMeta = (data as any).meta;
        }

        return {
          success: true,
          statusCode,
          message,
          data: responseData,
          meta: { ...customMeta, requestId, version },
          timestamp,
        };
      }),
    );
  }
}
