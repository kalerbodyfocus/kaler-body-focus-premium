import { createFileRoute } from "@tanstack/react-router";
import {
  getStripeApiKey,
  isValidStripeSessionId,
  verifyStripeWebhookSignature,
} from "../../lib/crypto-session";
import { sendConsultationEmail } from "../../lib/email-service";
import { jsonResponse, sanitizeRecord } from "../../lib/request-security";

interface StripeCheckoutCompletedObject {
  id?: string;
  created?: number;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string | null;
  customer_details?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: {
      country?: string | null;
      city?: string | null;
    } | null;
  } | null;
  metadata?: Record<string, string> | null;
}

interface StripeLineItem {
  price?: {
    id?: string;
    product?: string | { id?: string } | null;
  } | null;
}

async function verifyCoachingLineItem(
  sessionId: string,
  targetProductOrPriceId: string,
  stripeKey: string,
): Promise<{ ok: true; matched: boolean } | { ok: false; status: number }> {
  const res = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}/line_items?limit=10`,
    {
      headers: { Authorization: `Bearer ${stripeKey}` },
    },
  );

  if (!res.ok) {
    console.error("[API /stripe-webhook] Failed to fetch line_items:", res.status);
    return { ok: false, status: res.status };
  }

  const json = (await res.json()) as { data?: StripeLineItem[] };
  const items = json.data || [];

  const matched = items.some((item) => {
    const priceId = item.price?.id;
    const productId =
      typeof item.price?.product === "string"
        ? item.price.product
        : item.price?.product?.id;
    return priceId === targetProductOrPriceId || productId === targetProductOrPriceId;
  });

  return { ok: true, matched };
}

async function appendToPaidClientsSheet(row: {
  email: string;
  fullName: string;
  phone: string;
  country: string;
  city: string;
  amount: string;
  currency: string;
  program: string;
  sessionId: string;
  paidAtIso: string;
}): Promise<{ ok: boolean; skipped?: boolean; deduped?: boolean; error?: string }> {
  const sheetUrl = process.env.GOOGLE_PAID_CLIENTS_SHEET_URL?.trim();
  const sheetSecret = process.env.GOOGLE_PAID_CLIENTS_SHEET_SECRET?.trim();

  if (!sheetUrl || !sheetSecret) {
    return { ok: false, skipped: true, error: "Google Sheet bridge env vars not configured." };
  }

  try {
    const res = await fetch(sheetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: sheetSecret,
        ...row,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      deduped?: boolean;
      error?: string;
    };

    if (!res.ok || data.ok === false) {
      return { ok: false, error: data.error || `Google Sheet HTTP ${res.status}` };
    }

    return { ok: true, deduped: Boolean(data.deduped) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    console.error("[API /stripe-webhook] Sheet bridge error:", msg);
    return { ok: false, error: msg };
  }
}

export const Route = createFileRoute("/api/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
        if (!webhookSecret) {
          return jsonResponse(
            { ok: false, error: "STRIPE_WEBHOOK_SECRET is not configured." },
            503,
          );
        }

        const rawBody = await request.text();
        if (rawBody.length > 256 * 1024) {
          return jsonResponse({ ok: false, error: "Payload too large." }, 413);
        }

        const sigHeader = request.headers.get("stripe-signature");
        if (!verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret)) {
          return jsonResponse({ ok: false, error: "Invalid Stripe signature." }, 401);
        }

        let event: {
          id?: string;
          type?: string;
          data?: { object?: StripeCheckoutCompletedObject };
        };

        try {
          event = JSON.parse(rawBody) as typeof event;
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON." }, 400);
        }

        if (event.type !== "checkout.session.completed" || !event.data?.object) {
          return jsonResponse({ ok: true, ignored: true, type: event.type || "unknown" });
        }

        const session = event.data.object;
        if (session.payment_status !== "paid") {
          return jsonResponse({ ok: true, skipped: "unpaid" });
        }

        // Strict Product / Price ID verification: prevents unrelated future Stripe products from onboarding
        const targetId = process.env.STRIPE_COACHING_PRICE_ID?.trim();
        const stripeKey = getStripeApiKey();

        if (targetId && stripeKey) {
          if (!isValidStripeSessionId(session.id)) {
            return jsonResponse({ ok: false, error: "Invalid Stripe session ID." }, 400);
          }

          const lineCheck = await verifyCoachingLineItem(session.id, targetId, stripeKey);
          if (!lineCheck.ok) {
            return jsonResponse(
              { ok: false, error: "Could not verify purchased Stripe line items." },
              502,
            );
          }
          if (!lineCheck.matched) {
            return jsonResponse({
              ok: true,
              skipped: "non_coaching_product",
              sessionId: session.id,
            });
          }
        }

        const amountTotal = session.amount_total ?? 0;
        const currency = (session.currency || "nzd").toUpperCase();

        // Only check STRIPE_COACHING_AMOUNT_CENTS when strict product line-item filtering isn't active
        if (!targetId || !stripeKey) {
          const expectedAmountCents = Number(process.env.STRIPE_COACHING_AMOUNT_CENTS || 35000);
          if (
            Number.isFinite(expectedAmountCents) &&
            expectedAmountCents > 0 &&
            amountTotal > 0 &&
            amountTotal !== expectedAmountCents
          ) {
            return jsonResponse({ ok: true, skipped: "amount_mismatch", amountTotal });
          }
        }

        const buyerName = session.customer_details?.name?.trim() || "Paid Coaching Client";
        const buyerEmail = session.customer_details?.email?.trim() || "";
        const buyerPhone = session.customer_details?.phone?.trim() || "";
        const buyerCountry = session.customer_details?.address?.country?.trim() || "";
        const buyerCity = session.customer_details?.address?.city?.trim() || "";
        const amountDisplay = `${currency} ${(amountTotal / 100).toFixed(2)}`;
        const paidAtIso =
          typeof session.created === "number"
            ? new Date(session.created * 1000).toISOString()
            : new Date().toISOString();

        if (!buyerEmail) {
          return jsonResponse({ ok: true, skipped: "missing_customer_email" });
        }

        const sheetResult = await appendToPaidClientsSheet({
          email: buyerEmail,
          fullName: buyerName,
          phone: buyerPhone,
          country: buyerCountry,
          city: buyerCity,
          amount: (amountTotal / 100).toFixed(2),
          currency,
          program: "12-Week Online Coaching Founding Offer",
          sessionId: session.id || event.id || "",
          paidAtIso,
        });

        // If Sheet bridge is configured and fails transiently, return 502 so Stripe retries cleanly
        if (!sheetResult.ok && !sheetResult.skipped) {
          return jsonResponse(
            { ok: false, error: sheetResult.error || "Failed to log paid client row." },
            502,
          );
        }

        if (!sheetResult.deduped) {
          const cleanEmailPayload = sanitizeRecord({
            fullName: buyerName,
            email: buyerEmail,
            phone: buyerPhone || "Provided in consultation",
            goal: `PAID ${amountDisplay} — Founding 12-Week Online Coaching`,
            goalNotes: `Verified Stripe Session: ${session.id || "n/a"}. Logged to Google Sheet for automatic Trainerize Pro activation.`,
            budget: amountDisplay,
            source: "Stripe Checkout Webhook (Verified Online Coaching)",
          });

          await sendConsultationEmail(cleanEmailPayload);
        }

        return jsonResponse({
          ok: true,
          received: event.id,
          amountDisplay,
          sheetLogged: sheetResult.ok,
          deduped: Boolean(sheetResult.deduped),
        });
      },
    },
  },
});
