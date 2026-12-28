/**
 * Security Headers
 * Applied to every server response to harden the site against common web attacks.
 */

const isProd = process.env.NODE_ENV === "production";
const PRIVATE_NOINDEX_PREFIXES = ["/enroll", "/welcome", "/reschedule", "/api/"];

export function applySecurityHeaders(response: Response, request?: Request): Response {
  const headers = new Headers(response.headers);

  // Prevent clickjacking — disallows framing by any other site
  headers.set("X-Frame-Options", "DENY");

  // Prevent MIME type sniffing — browser must respect declared content-type
  headers.set("X-Content-Type-Options", "nosniff");

  // Control referrer information sent with requests
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Isolate browsing context against Spectre / window-opener leaks while allowing external booking/payment tabs
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");
  headers.set("X-DNS-Prefetch-Control", "off");

  // Disable access to sensitive browser APIs
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  );

  // Force HTTPS for 1 year (strictly in production)
  if (isProd) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }

  // XSS Protection header (legacy browsers)
  headers.set("X-XSS-Protection", "1; mode=block");

  // Harden private checkout / onboarding / API paths against indexing & proxy caching
  if (request) {
    try {
      const pathname = new URL(request.url).pathname;
      const isPrivatePath = PRIVATE_NOINDEX_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(prefix),
      );
      if (isPrivatePath) {
        headers.set("X-Robots-Tag", "noindex, nofollow");
        if (!pathname.startsWith("/api/coaching-offer") && !pathname.startsWith("/api/google-reviews")) {
          headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
        }
      }
    } catch {
      // Ignore malformed request URLs
    }
  }

  const connectSrc = [
    "'self'",
    "https://*.sanity.io",
    "https://api.sanity.io",
    "https://app.cal.com",
    "https://cal.com",
    "https://*.cal.com",
    "https://www.google-analytics.com",
    "https://*.google-analytics.com",
    "https://analytics.google.com",
    "https://www.facebook.com",
    "https://*.elfsight.com",
    "https://wa.me",
    ...(isProd ? [] : ["ws:", "wss:"]),
  ].join(" ");

  // Content Security Policy
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://app.cal.com https://cal.com https://*.cal.com https://www.googletagmanager.com https://connect.facebook.net https://cdn.trustindex.io https://static.elfsight.com https://*.elfsight.com https://www.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://app.cal.com https://*.cal.com",
    "font-src 'self' https://fonts.gstatic.com https://app.cal.com https://*.cal.com data:",
    "img-src 'self' data: blob: https://cdn.sanity.io https://*.sanity.io https://www.facebook.com https://www.google-analytics.com https://*.cal.com https://lh3.googleusercontent.com https:",
    "media-src 'self' https://cdn.sanity.io https://*.sanity.io blob:",
    "frame-src https://app.cal.com https://cal.com https://*.cal.com https://cdn.trustindex.io https://static.elfsight.com https://*.elfsight.com https://www.youtube.com https://www.google.com",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  headers.set("Content-Security-Policy", csp);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
