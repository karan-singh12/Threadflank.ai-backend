import { createHash } from "crypto";

// Drape bodies carry selfies, twins and garment photos as data URIs, so no event may keep a
// request body, a token, an email or a long string (stray base64)
const MAX_STRING = 2000;
const SECRET_HEADER = /^(authorization|cookie|set-cookie|x-api-key|x-widget-key|proxy-authorization)$/i;
const SECRET_QUERY = /(token|key|secret|signature|password|code)/i;

type AnyRecord = Record<string, any>;

export const hashUserId = (id: string) => createHash("sha256").update(id).digest("hex").slice(0, 16);

// Error messages and breadcrumbs quote their input, so free text is redacted too. The email rule
// needs a lettered domain ending, so "next@16.3.0" in a stack path survives
const REDACTIONS: [RegExp, string][] = [
  [/data:[\w.+-]+\/[\w.+-]+;base64,[A-Za-z0-9+/=]+/g, "[data-uri]"],
  [/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[jwt]"],
  [/[\w.+-]+@(?:[\w-]+\.)+[A-Za-z]{2,}/g, "[email]"],
  [/((?:^|[?&])[\w-]*(?:token|key|secret|signature|password|code)[\w-]*=)[^&\s"']+/gi, "$1[redacted]"],
];

const redact = (text: string) => REDACTIONS.reduce((out, [pattern, to]) => out.replace(pattern, to), text);

function truncate(value: unknown, depth = 0): unknown {
  if (typeof value === "string") {
    const clean = redact(value);
    return clean.length > MAX_STRING ? `${clean.slice(0, MAX_STRING)}…[truncated]` : clean;
  }
  if (depth > 8 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => truncate(v, depth + 1));
  const out: AnyRecord = {};
  for (const [k, v] of Object.entries(value)) out[k] = truncate(v, depth + 1);
  return out;
}

function scrubQuery(query: unknown): unknown {
  if (typeof query === "string") {
    return query
      .split("&")
      .filter((pair) => !SECRET_QUERY.test(pair.split("=")[0] ?? ""))
      .join("&");
  }
  if (query && typeof query === "object") {
    return Object.fromEntries(Object.entries(query as AnyRecord).filter(([k]) => !SECRET_QUERY.test(k)));
  }
  return query;
}

function scrubUrl(url: unknown): unknown {
  if (typeof url !== "string" || !url.includes("?")) return url;
  const [path, query] = url.split("?", 2);
  const kept = scrubQuery(query) as string;
  return kept ? `${path}?${kept}` : path;
}

export function scrubEvent<T extends AnyRecord>(event: T): T {
  const e: AnyRecord = event;

  if (e.request) {
    delete e.request.data;
    delete e.request.cookies;
    if (e.request.headers) {
      e.request.headers = Object.fromEntries(Object.entries(e.request.headers).filter(([k]) => !SECRET_HEADER.test(k)));
    }
    e.request.query_string = scrubQuery(e.request.query_string);
    e.request.url = scrubUrl(e.request.url);
  }

  if (e.user) {
    const id = e.user.id ?? e.user.userId;
    e.user = id ? { id: hashUserId(String(id)) } : undefined;
  }

  if (Array.isArray(e.breadcrumbs)) {
    e.breadcrumbs = e.breadcrumbs.map((b: AnyRecord) => {
      if (b?.data?.url) b.data.url = scrubUrl(b.data.url);
      return b;
    });
  }

  return truncate(e) as T;
}
