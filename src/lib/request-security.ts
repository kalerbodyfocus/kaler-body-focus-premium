/**
 * Shared Request Security Helpers
 * Rate limiting, strict JSON/size parsing, and uniform string sanitization.
 */

const rateLimitStores = new Map<string, Map<string, { count: number; resetAt: number }>>();

// Periodically prune expired rate-limit entries
setInterval(() => {
  const now = Date.now();
  for (const store of rateLimitStores.values()) {
    for (const [ip, record] of store.entries()) {
      if (now > record.resetAt) store.delete(ip);
    }
  }
}, 15 * 60 * 1000);

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function checkRateLimit(
  bucket: string,
  ip: string,
  maxRequests = 10,
  windowMs = 60 * 60 * 1000,
): { allowed: boolean; retryAfterSecs: number } {
  let store = rateLimitStores.get(bucket);
  if (!store) {
    store = new Map();
    rateLimitStores.set(bucket, store);
  }

  const now = Date.now();
  const record = store.get(ip);

  if (!record || now > record.resetAt) {
    store.set(ip, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSecs: 0 };
  }

  if (record.count >= maxRequests) {
    return { allowed: false, retryAfterSecs: Math.ceil((record.resetAt - now) / 1000) };
  }

  record.count++;
  return { allowed: true, retryAfterSecs: 0 };
}

export function sanitizeString(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/[\r\n\0]+/g, " ")
    .trim();
}

export function sanitizeRecord<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    result[key] = typeof val === "string" ? sanitizeString(val) : val;
  }
  return result as T;
}

export async function parseJsonBody(
  request: Request,
  maxBytes = 32 * 1024,
): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Unsupported content type." }, 415),
    };
  }

  const rawBody = await request.text();
  if (rawBody.length > maxBytes) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Request payload too large." }, 413),
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawBody) };
  } catch {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Invalid request format." }, 400),
    };
  }
}

export function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}
