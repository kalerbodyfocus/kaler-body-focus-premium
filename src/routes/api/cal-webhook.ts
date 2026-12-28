import { createFileRoute } from "@tanstack/react-router";
import { buildBrandedRescheduleUrl } from "../../lib/crypto-session";
import { jsonResponse } from "../../lib/request-security";
import {
  sendConsultationWhatsApp,
  verifyHmacSha256Signature,
  type WhatsAppNotificationKind,
} from "../../lib/whatsapp-service";

interface CalWebhookAttendee {
  name?: string;
  email?: string;
  timeZone?: string;
  phoneNumber?: string;
}

interface CalWebhookPayload {
  uid?: string;
  bookingId?: number;
  rescheduleUid?: string;
  startTime?: string;
  description?: string;
  location?: string;
  meetingUrl?: string;
  rescheduleUrl?: string;
  videoCallData?: { url?: string };
  metadata?: Record<string, unknown>;
  attendees?: CalWebhookAttendee[];
  responses?: Record<string, { value?: unknown } | unknown>;
  bookingFieldsResponses?: Record<string, { value?: unknown } | unknown>;
}

const EVENT_TO_KIND: Record<string, WhatsAppNotificationKind> = {
  BOOKING_CREATED: "confirmation",
  BOOKING_RESCHEDULED: "rescheduled",
  BOOKING_CANCELLED: "cancelled",
};

function readString(val: unknown): string | undefined {
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : undefined;
}

function readResponseField(
  responses: CalWebhookPayload["responses"],
  keys: string[],
): string | undefined {
  if (!responses || typeof responses !== "object") return undefined;
  for (const key of keys) {
    const entry = responses[key];
    if (typeof entry === "string" && entry.trim()) return entry.trim();
    if (entry && typeof entry === "object" && "value" in entry) {
      const v = readString((entry as { value?: unknown }).value);
      if (v) return v;
    }
  }
  return undefined;
}

function extractBookingDetails(payload: CalWebhookPayload, request: Request) {
  const firstAttendee = payload.attendees?.[0];
  const meta = payload.metadata && typeof payload.metadata === "object" ? payload.metadata : {};

  const notesText =
    readResponseField(payload.bookingFieldsResponses, ["notes"]) ||
    readResponseField(payload.responses, ["notes"]) ||
    readString(payload.description);
  const notesWhatsAppMatch = notesText?.match(/WhatsApp:\s*([^\n\r]+)/i)?.[1]?.trim();

  const toPhone =
    readString(meta.whatsapp) ||
    readString(firstAttendee?.phoneNumber) ||
    readResponseField(payload.bookingFieldsResponses, ["whatsapp", "attendeePhoneNumber", "phone"]) ||
    readResponseField(payload.responses, ["whatsapp", "attendeePhoneNumber", "phone"]) ||
    notesWhatsAppMatch;

  const rawMeet =
    readString(payload.videoCallData?.url) ||
    readString(payload.meetingUrl) ||
    (payload.location?.startsWith("https://") ? payload.location.trim() : undefined);

  const uid = readString(payload.uid) || readString(payload.rescheduleUid);

  return {
    uid,
    fullName: readString(firstAttendee?.name) || "Client",
    toPhone,
    startUtcIso: readString(payload.startTime) || new Date().toISOString(),
    visitorTimeZone: readString(meta.visitorTimeZone) || readString(firstAttendee?.timeZone),
    meetingUrl: rawMeet,
    rescheduleUrl: uid ? buildBrandedRescheduleUrl(uid, request) : readString(payload.rescheduleUrl),
  };
}

export const Route = createFileRoute("/api/cal-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const webhookSecret = process.env.CAL_WEBHOOK_SECRET?.trim();
        if (!webhookSecret) {
          return jsonResponse(
            { ok: false, error: "CAL_WEBHOOK_SECRET is not configured on server." },
            503,
          );
        }

        const rawBody = await request.text();
        if (rawBody.length > 128 * 1024) {
          return jsonResponse({ ok: false, error: "Webhook payload too large." }, 413);
        }

        const signature = request.headers.get("x-cal-signature-256");
        if (!verifyHmacSha256Signature(rawBody, signature, webhookSecret)) {
          return jsonResponse({ ok: false, error: "Invalid webhook signature." }, 401);
        }

        let body: { triggerEvent?: string; payload?: CalWebhookPayload };
        try {
          body = JSON.parse(rawBody) as { triggerEvent?: string; payload?: CalWebhookPayload };
        } catch {
          return jsonResponse({ ok: false, error: "Malformed JSON webhook body." }, 400);
        }

        const triggerEvent = body.triggerEvent?.toUpperCase() || "";
        if (triggerEvent === "PING") {
          return jsonResponse({ ok: true, pong: true });
        }

        const kind = EVENT_TO_KIND[triggerEvent];
        if (!kind || !body.payload) {
          return jsonResponse({ ok: true, ignored: true, triggerEvent });
        }

        const details = extractBookingDetails(body.payload, request);
        const result = await sendConsultationWhatsApp({
          kind,
          ...details,
        });

        console.info("[API /cal-webhook] Processed:", {
          triggerEvent,
          kind,
          uid: details.uid || null,
          ok: result.ok,
          skipped: Boolean(result.skipped),
          messageId: result.messageId || null,
          error: result.error || null,
        });

        return jsonResponse({
          ok: true,
          triggerEvent,
          whatsapp: result,
        });
      },
    },
  },
});
