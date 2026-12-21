import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { PrismaService } from "../../prisma/prisma.service";
import { getClientIp, isPrivateIp } from "../utils/client-ip.util";

// Requests per IP per minute, used only to flag high request rates
const requestCounts = new Map<string, { count: number; firstRequest: number }>();

// Only real attack syntax counts. Data reaches Prisma as bound parameters, so a lone
// quote is not a signal. Probe scoring and banning live in SecurityObservabilityService
const SUSPICIOUS_PATTERNS = {
  SQL_INJECTION: /(\bunion\s+(all\s+)?select\b|\bselect\b[\s\S]{1,80}\bfrom\b[\s\S]{0,40}\b(information_schema|pg_catalog)\b|;\s*(drop|alter|truncate)\s+table\b|\b(pg_sleep|benchmark|waitfor\s+delay)\b|'\s*or\s*'?\d+'?\s*=\s*'?\d+|\binformation_schema\b)/i,
  XSS_ATTEMPT: /(<script\b|<iframe\b|javascript:|\bonerror\s*=|\bonload\s*=)/i,
  PATH_TRAVERSAL: /(\.\.\/|\.\.\\|%2e%2e%2f)/i,
  COMMAND_INJECTION: /(;\s*(cat|ls|id|whoami|curl|wget|nc|bash|sh)\b|\$\((whoami|id|curl|wget)|`\s*(whoami|id|curl|wget))/i,
};

const SUSPICIOUS_USER_AGENTS = ["curl", "wget", "python-requests", "nikto", "sqlmap", "nmap"];
const SENSITIVE_ENDPOINTS = ["/login", "/password", "/otp", "/reset"];
const SENSITIVE_FIELDS = ["password", "token", "secret", "apiKey", "creditCard"];

@Injectable()
export class TrafficMonitorInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest();
    const res = ctx.getResponse();
    const rawRes = res.raw || res;
    const startTime = Date.now();

    // Never trust a client-supplied header for identity
    const ip = getClientIp(req);
    const userId = req.user?.id || req.user?.userId || req.user?._id;
    const userType = req.user?.role || "guest";
    const userAgent = req.headers?.["user-agent"] || "";
    const url = req.originalUrl || req.url || "";

    const existing = this.countRequest(ip, startTime);
    const suspicionReasons = this.findSuspicionReasons(req, url, userAgent);

    if (existing && existing.count > 120 && !isPrivateIp(ip)) {
      suspicionReasons.push(`High request rate: ${existing.count} requests per minute`);
    }

    const logTraffic = async (statusCode: number, errorMessage?: string) => {
      try {
        const reasons = [...suspicionReasons];

        // 401/403 alone is routine (expired token, wrong role), so only 5xx is noted here
        if (statusCode >= 500) reasons.push("Server error triggered");

        const validUserType = ["admin", "user", "guest"].includes(userType?.toLowerCase())
          ? userType.toLowerCase()
          : "guest";

        await this.prisma.trafficLog.create({
          data: {
            ip: ip.substring(0, 45),
            method: (req.method || "GET").substring(0, 10),
            url: url.substring(0, 10000),
            statusCode,
            responseTime: Date.now() - startTime,
            userAgent: userAgent ? userAgent.substring(0, 500) : null,
            userId: userId ? String(userId).substring(0, 255) : null,
            userType: validUserType,
            timestamp: new Date(startTime),
            requestBody: this.sanitizeBody(req.body, url),
            errorMessage: errorMessage || null,
            suspicious: suspicionReasons.length > 0,
            suspicionReasons: reasons.length > 0 ? reasons : null,
          },
        });
      } catch (error) {
        console.error("Traffic monitoring logging error:", error);
      }
    };

    return next.handle().pipe(
      tap({
        next: () => logTraffic(res.statusCode || rawRes.statusCode || 200),
        error: (err) => logTraffic(err.status || err.statusCode || 500, err.message || "Internal server error"),
      })
    );
  }

  private countRequest(ip: string, now: number) {
    const key = `${ip}:${Math.floor(now / 60000)}`;
    const existing = requestCounts.get(key);

    if (existing) existing.count++;
    else requestCounts.set(key, { count: 1, firstRequest: now });

    // Drop windows older than five minutes
    for (const [k, value] of requestCounts.entries()) {
      if (now - value.firstRequest > 300000) requestCounts.delete(k);
    }

    return existing;
  }

  private findSuspicionReasons(req: any, url: string, userAgent: string): string[] {
    const reasons: string[] = [];

    let decodedUrl = url;
    try {
      decodedUrl = decodeURIComponent(url);
    } catch {
      // malformed encoding, check it as-is
    }

    if (SUSPICIOUS_PATTERNS.SQL_INJECTION.test(decodedUrl)) reasons.push("Potential SQL injection attempt detected in URL");
    if (SUSPICIOUS_PATTERNS.XSS_ATTEMPT.test(decodedUrl)) reasons.push("Potential XSS attempt detected in URL");
    if (SUSPICIOUS_PATTERNS.PATH_TRAVERSAL.test(decodedUrl)) reasons.push("Path traversal attempt detected");

    if (req.body && typeof req.body === "object") {
      const body = JSON.stringify(req.body);

      if (SUSPICIOUS_PATTERNS.SQL_INJECTION.test(body)) reasons.push("Potential SQL injection attempt detected in request body");
      if (SUSPICIOUS_PATTERNS.XSS_ATTEMPT.test(body)) reasons.push("Potential XSS attempt detected in request body");
      if (SUSPICIOUS_PATTERNS.COMMAND_INJECTION.test(body)) reasons.push("Potential command injection attempt detected");
    }

    const agent = userAgent.toLowerCase();
    if (SUSPICIOUS_USER_AGENTS.some((a) => agent.includes(a))) {
      reasons.push(`Suspicious user agent: ${userAgent}`);
    }

    return reasons;
  }

  private sanitizeBody(body: any, url: string) {
    if (!body || SENSITIVE_ENDPOINTS.some((endpoint) => url.includes(endpoint))) return null;

    const copy = { ...body };
    for (const field of SENSITIVE_FIELDS) {
      if (copy[field]) copy[field] = "***REDACTED***";
    }
    return copy;
  }
}
