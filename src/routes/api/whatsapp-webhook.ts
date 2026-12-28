import { timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { jsonResponse } from "../../lib/request-security";
import { verifyHmacSha256Signature } from "../../lib/whatsapp-service";

function safeTokenMatch(provided: string | null, expected: string | undefined): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

interface WhatsAppWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        statuses?: Array<{
          id?: string;
          status?: string;
          timestamp?: string;
          recipient_id?: string;
          errors?: Array<{
            code?: number;
            title?: string;
            message?: string;
            error_data?: { details?: string };
          }>;
        }>;
        messages?: Array<{
          from?: string;
          id?: string;
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

export const Route = createFileRoute("/api/whatsapp-webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const mode = url.searchParams.get("hub.mode");
        const verifyToken = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge") || "";
        const expectedToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();

        if (mode === "subscribe" && safeTokenMatch(verifyToken, expectedToken)) {
          return new Response(challenge, {
            status: 200,
            headers: { "Content-Type": "text/plain" },
          });
        }

        return new Response("Forbidden", { status: 403 });
      },
      POST: async ({ request }) => {
        const rawBody = await request.text();
        if (rawBody.length > 256 * 1024) {
          return jsonResponse({ ok: false, error: "Payload too large." }, 413);
        }

        const appSecret =
          process.env.META_APP_SECRET?.trim() || process.env.WHATSAPP_APP_SECRET?.trim();
        if (appSecret) {
          const sigHeader = request.headers.get("x-hub-signature-256");
          if (!verifyHmacSha256Signature(rawBody, sigHeader, appSecret)) {
            return jsonResponse({ ok: false, error: "Invalid Meta webhook signature." }, 401);
          }
        }

        try {
          const payload = JSON.parse(rawBody) as WhatsAppWebhookPayload;
          for (const entry of payload.entry || []) {
            for (const change of entry.changes || []) {
              const statuses = change.value?.statuses || [];
              for (const st of statuses) {
                if (st.status === "failed" || (st.errors && st.errors.length > 0)) {
                  console.error("[WhatsApp Webhook] DELIVERY FAILED:", JSON.stringify(st, null, 2));
                } else {
                  console.info("[WhatsApp Webhook] Status update:", {
                    id: st.id,
                    status: st.status,
                    recipient: st.recipient_id,
                  });
                }
              }

              const messages = change.value?.messages || [];
              for (const msg of messages) {
                console.info("[WhatsApp Webhook] Inbound message:", {
                  from: msg.from,
                  type: msg.type,
                  text: msg.text?.body?.slice(0, 80),
                });
              }
            }
          }
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON." }, 400);
        }

        return jsonResponse({ ok: true });
      },
    },
  },
});
