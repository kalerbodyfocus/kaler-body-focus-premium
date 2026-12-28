import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  CHECKOUT_BIND_COOKIE,
  WELCOME_ACCESS_COOKIE,
  computeHmacHex,
  decryptSessionCookie,
  encryptSessionCookie,
  getEnrollmentSecret,
  getStripeApiKey,
  isValidStripeSessionId,
  parseCookies,
  serializeHttpOnlyCookie,
  timingSafeEqualStrings,
} from "../../lib/crypto-session";
import { checkRateLimit, getClientIp, jsonResponse, parseJsonBody } from "../../lib/request-security";

const verifySchema = z.object({
  sessionId: z.string().trim().optional(),
});

interface CheckoutBindCookiePayload {
  nonce: string;
  createdAt: number;
}

interface WelcomeAccessCookiePayload {
  firstName: string;
  amountDisplay: string;
  paidAtIso: string;
  expiresAt: number;
}

function buildCookieResponse(
  payload: unknown,
  status: number,
  cookiesToSet: string[] = [],
): Response {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  for (const cookie of cookiesToSet) {
    headers.append("Set-Cookie", cookie);
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function formatAmountDisplay(amountTotal: number | null | undefined, currency: string | null | undefined): string {
  if (typeof amountTotal !== "number" || !currency) return "NZ$350";
  try {
    return new Intl.NumberFormat("en-NZ", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: amountTotal % 100 === 0 ? 0 : 2,
    }).format(amountTotal / 100);
  } catch {
    return `${currency.toUpperCase()} ${(amountTotal / 100).toFixed(2)}`;
  }
}

export const Route = createFileRoute("/api/verify-welcome")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit("verify-welcome", ip, 25, 60 * 60 * 1000);
        if (!allowed) {
          return jsonResponse(
            { verified: false, code: "RATE_LIMITED", error: "Too many attempts. Try again later." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const enrollSecret = getEnrollmentSecret();
        if (!enrollSecret) {
          return buildCookieResponse(
            {
              verified: false,
              code: "SERVER_UNCONFIGURED",
              error: "Payment verification is not configured on the server yet.",
            },
            503,
          );
        }

        const cookies = parseCookies(request.headers.get("cookie"));
        const existingAccess = decryptSessionCookie<WelcomeAccessCookiePayload>(
          cookies[WELCOME_ACCESS_COOKIE],
          enrollSecret,
        );

        if (existingAccess && existingAccess.expiresAt > Date.now()) {
          return buildCookieResponse(
            {
              verified: true,
              firstName: existingAccess.firstName,
              amountDisplay: existingAccess.amountDisplay,
              paidAtIso: existingAccess.paidAtIso,
            },
            200,
          );
        }

        const parsedBody = await parseJsonBody(request);
        if (!parsedBody.ok) return parsedBody.response;

        try {
          const { sessionId } = verifySchema.parse(parsedBody.data);

          if (!sessionId) {
            return buildCookieResponse(
              {
                verified: false,
                code: "MISSING_SESSION",
                error: "Payment verification is required to view onboarding access.",
              },
              403,
            );
          }

          if (!isValidStripeSessionId(sessionId)) {
            return buildCookieResponse(
              {
                verified: false,
                code: "INVALID_FORMAT",
                error: "Invalid verification reference.",
              },
              400,
            );
          }

          const stripeKey = getStripeApiKey();
          if (!stripeKey) {
            return buildCookieResponse(
              {
                verified: false,
                code: "SERVER_UNCONFIGURED",
                error: "Stripe verification key is not configured yet.",
              },
              503,
            );
          }

          const stripeRes = await fetch(
            `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
            {
              headers: {
                Authorization: `Bearer ${stripeKey}`,
              },
            },
          );

          if (!stripeRes.ok) {
            return buildCookieResponse(
              {
                verified: false,
                code: "NOT_FOUND",
                error: "We could not verify this payment session.",
              },
              403,
            );
          }

          const session = (await stripeRes.json()) as {
            payment_status?: string;
            status?: string;
            created?: number;
            amount_total?: number | null;
            currency?: string | null;
            client_reference_id?: string | null;
            customer_details?: { name?: string | null } | null;
          };

          if (session.payment_status !== "paid" || session.status !== "complete") {
            return buildCookieResponse(
              {
                verified: false,
                code: "UNPAID",
                error: "Payment has not been completed yet.",
              },
              403,
            );
          }

          const nowSec = Math.floor(Date.now() / 1000);
          if (typeof session.created === "number" && nowSec - session.created > 3600) {
            return buildCookieResponse(
              {
                verified: false,
                code: "EXPIRED",
                error:
                  "This confirmation link has expired. Check your email for your Trainerize invite or message Coach Ranjit.",
              },
              403,
            );
          }

          // Browser Session Binding check when session originated from /api/create-checkout
          if (session.client_reference_id) {
            const bindCookie = decryptSessionCookie<CheckoutBindCookiePayload>(
              cookies[CHECKOUT_BIND_COOKIE],
              enrollSecret,
            );

            if (!bindCookie?.nonce) {
              return buildCookieResponse(
                {
                  verified: false,
                  code: "BROWSER_MISMATCH",
                  error:
                    "For your security, please open this confirmation in the same browser you used to pay — or check your email for your Trainerize login invite.",
                },
                403,
              );
            }

            const expectedHash = computeHmacHex(bindCookie.nonce, enrollSecret);
            if (!timingSafeEqualStrings(expectedHash, session.client_reference_id)) {
              return buildCookieResponse(
                {
                  verified: false,
                  code: "BROWSER_MISMATCH",
                  error:
                    "Session verification mismatch. Check your email for your Trainerize invite or contact Coach Ranjit.",
                },
                403,
              );
            }
          }

          const rawName = session.customer_details?.name?.trim() || "";
          const firstName = rawName.split(/\s+/)[0]?.slice(0, 40) || "Founding Client";
          const amountDisplay = formatAmountDisplay(session.amount_total, session.currency);
          const paidAtIso =
            typeof session.created === "number"
              ? new Date(session.created * 1000).toISOString()
              : new Date().toISOString();

          const welcomePayload: WelcomeAccessCookiePayload = {
            firstName,
            amountDisplay,
            paidAtIso,
            expiresAt: Date.now() + 2 * 60 * 60 * 1000,
          };

          const welcomeCookie = serializeHttpOnlyCookie(
            WELCOME_ACCESS_COOKIE,
            encryptSessionCookie(welcomePayload, enrollSecret),
            2 * 60 * 60,
          );
          const clearBindCookie = serializeHttpOnlyCookie(CHECKOUT_BIND_COOKIE, "", 0);

          return buildCookieResponse(
            {
              verified: true,
              firstName: welcomePayload.firstName,
              amountDisplay: welcomePayload.amountDisplay,
              paidAtIso: welcomePayload.paidAtIso,
            },
            200,
            [welcomeCookie, clearBindCookie],
          );
        } catch {
          return buildCookieResponse(
            { verified: false, code: "INVALID_REQUEST", error: "Invalid verification request." },
            400,
          );
        }
      },
    },
  },
});
