import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { applySecurityHeaders } from "./lib/security-headers";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

const SIGNED_WEBHOOK_PATHS = new Set([
  "/api/stripe-webhook",
  "/api/cal-webhook",
  "/api/whatsapp-webhook",
]);

function isCrossSiteMutationBlocked(request: Request, pathname: string): boolean {
  const method = request.method.toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return false;
  if (!pathname.startsWith("/api/") || SIGNED_WEBHOOK_PATHS.has(pathname)) return false;

  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") return true;

  const origin = request.headers.get("origin")?.trim();
  if (origin) {
    const requestHost =
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      request.headers.get("host")?.trim() ||
      new URL(request.url).host;
    try {
      const originHost = new URL(origin).host;
      if (requestHost && originHost.toLowerCase() !== requestHost.toLowerCase()) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return false;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname;

      // Enforce case sensitivity on API routes (reject /API/... etc.)
      if (pathname !== pathname.toLowerCase() && pathname.toLowerCase().startsWith("/api/")) {
        return applySecurityHeaders(
          new Response(JSON.stringify({ ok: false, error: "Not found." }), {
            status: 404,
            headers: { "Content-Type": "application/json" },
          }),
          request,
        );
      }

      // Block cross-site forged POST/PUT/PATCH/DELETE API mutations
      if (isCrossSiteMutationBlocked(request, pathname)) {
        return applySecurityHeaders(
          new Response(JSON.stringify({ ok: false, error: "Cross-origin request blocked." }), {
            status: 403,
            headers: { "Content-Type": "application/json" },
          }),
          request,
        );
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return applySecurityHeaders(normalized, request);
    } catch (error) {
      console.error(error);
      return applySecurityHeaders(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
        request,
      );
    }
  },
};
