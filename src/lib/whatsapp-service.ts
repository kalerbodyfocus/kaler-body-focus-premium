import { createHmac, timingSafeEqual } from "node:crypto";
import { parsePhoneNumberFromString } from "libphonenumber-js";

export type WhatsAppNotificationKind =
  | "confirmation"
  | "rescheduled"
  | "reminder"
  | "cancelled";

export interface ConsultationWhatsAppInput {
  kind: WhatsAppNotificationKind;
  uid?: string;
  toPhone?: string;
  fullName: string;
  startUtcIso: string;
  visitorTimeZone?: string;
  meetingUrl?: string;
  rescheduleUrl?: string;
  leadMinutes?: number;
}

export interface WhatsAppSendResult {
  ok: boolean;
  skipped?: boolean;
  messageId?: string;
  error?: string;
}

interface NotificationConfig {
  templateEnvKey: string;
  defaultTemplate: string;
  includeTimingPrefix?: boolean;
  includeRescheduleParam?: boolean;
  optionalOnly?: boolean;
}

const NOTIFICATION_CONFIG: Record<WhatsAppNotificationKind, NotificationConfig> = {
  confirmation: {
    templateEnvKey: "WHATSAPP_CONFIRMATION_TEMPLATE",
    defaultTemplate: "consultation_confirmation",
    includeRescheduleParam: true,
  },
  rescheduled: {
    templateEnvKey: "WHATSAPP_RESCHEDULE_TEMPLATE",
    defaultTemplate: "consultation_rescheduled",
    includeRescheduleParam: false,
  },
  reminder: {
    templateEnvKey: "WHATSAPP_REMINDER_TEMPLATE",
    defaultTemplate: "consultation_reminder",
    includeTimingPrefix: true,
    includeRescheduleParam: false,
  },
  cancelled: {
    templateEnvKey: "WHATSAPP_CANCELLED_TEMPLATE",
    defaultTemplate: "",
    includeRescheduleParam: true,
    optionalOnly: true,
  },
};

// In-memory TTL dedupe cache (prevents duplicate sends between direct API & Cal.com webhook)
const sentNotifications = new Map<string, number>();
const DEDUPE_TTL_MS = 24 * 60 * 60 * 1000;

function pruneDedupeCache(now: number): void {
  if (sentNotifications.size < 200) return;
  for (const [key, expiresAt] of sentNotifications.entries()) {
    if (now > expiresAt) sentNotifications.delete(key);
  }
}

function makeDedupeKey(kind: WhatsAppNotificationKind, uid: string | undefined, startUtcIso: string): string | null {
  if (!uid) return null;
  return `${kind}:${uid}:${startUtcIso}`;
}

export function wasWhatsAppSent(
  kind: WhatsAppNotificationKind,
  uid: string | undefined,
  startUtcIso: string,
): boolean {
  const key = makeDedupeKey(kind, uid, startUtcIso);
  if (!key) return false;
  const expiresAt = sentNotifications.get(key);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    sentNotifications.delete(key);
    return false;
  }
  return true;
}

export function markWhatsAppSent(
  kind: WhatsAppNotificationKind,
  uid: string | undefined,
  startUtcIso: string,
): void {
  const key = makeDedupeKey(kind, uid, startUtcIso);
  if (!key) return;
  const now = Date.now();
  pruneDedupeCache(now);
  sentNotifications.set(key, now + DEDUPE_TTL_MS);
}

/**
 * Formats an ISO UTC timestamp cleanly in an IANA time zone (defaults safely to Pacific/Auckland).
 */
export function formatConsultationSlot(isoUtc: string, timeZone = "Pacific/Auckland"): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return isoUtc;
  try {
    return new Intl.DateTimeFormat("en-NZ", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-NZ", {
      timeZone: "Pacific/Auckland",
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    }).format(date);
  }
}

/**
 * Converts a user-entered phone string into Meta Cloud API digits-only E.164 format (e.g. "64220749673").
 */
export function normalizeWhatsAppDigits(rawPhone?: string): string | null {
  if (!rawPhone || typeof rawPhone !== "string") return null;
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  const parsed = parsePhoneNumberFromString(trimmed, "NZ");
  if (parsed && parsed.isValid()) {
    return parsed.number.replace(/^\+/, "");
  }

  // Fallback for already internationalized digits with spaces/dashes
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 8 && digits.length <= 15) {
    return digits;
  }
  return null;
}

/**
 * Constant-time HMAC-SHA256 verification for webhook signatures (Cal.com X-Cal-Signature-256) and bearer tokens.
 */
export function verifyHmacSha256Signature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;
  const provided = signatureHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(provided)) return false;

  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return timingSafeEqual(Buffer.from(provided, "hex"), Buffer.from(expected, "hex"));
}

export function verifyBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !expectedSecret) return false;
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;
  const token = authHeader.slice(prefix.length).trim();
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expectedSecret, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function getSafeFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] || "there";
  return first.slice(0, 40);
}

function sanitizeTemplateParam(value: string, maxLen = 220): string {
  // Meta template body params cannot contain newlines, tabs, or >4 consecutive spaces
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s{4,}/g, " ").trim().slice(0, maxLen) || "-";
}

function getApiVersion(): string {
  const raw = process.env.WHATSAPP_API_VERSION?.trim() || "v21.0";
  return /^v\d{2}\.\d$/.test(raw) ? raw : "v21.0";
}

const FREE_TEST_COPY: Record<
  WhatsAppNotificationKind,
  (p: { firstName: string; slotText: string; meetUrl: string; rescheduleUrl: string }) => string
> = {
  confirmation: ({ firstName, slotText, meetUrl, rescheduleUrl }) =>
    `*Kaler Body Focus — Booking Confirmed*\n\nHi ${firstName}, your free 30-minute 1-on-1 coaching consultation is confirmed.\n\n🗓️ *Time:* ${slotText}\n🎥 *Google Meet:* ${meetUrl}\n🔄 *Reschedule or Cancel:* ${rescheduleUrl}\n\nPlease join 2 minutes early in a quiet space — look forward to speaking with you!\n\nChat with Coach Ranjit: +64 22 074 9673`,
  rescheduled: ({ firstName, slotText, meetUrl }) =>
    `*Kaler Body Focus — Time Updated*\n\nHi ${firstName}, your consultation time has been updated cleanly.\n\n🗓️ *New Time:* ${slotText}\n🎥 *Google Meet:* ${meetUrl}\n\nYour calendar invite has been updated automatically — see you soon!\n\nDirect chat? WhatsApp Coach Ranjit: +64 22 074 9673`,
  reminder: ({ firstName, slotText, meetUrl }) =>
    `*Kaler Body Focus — Call Reminder*\n\nHi ${firstName}, quick reminder — your 1-on-1 coaching call is coming up soon.\n\n🗓️ *Time:* ${slotText}\n🎥 *Join Google Meet:* ${meetUrl}\n\nPlease join 2 minutes early in a quiet space — speak with you shortly!\n\nChat with Coach Ranjit: +64 22 074 9673`,
  cancelled: ({ firstName, slotText, rescheduleUrl }) =>
    `*Kaler Body Focus — Consultation Cancelled*\n\nHi ${firstName}, your consultation for ${slotText} has been cancelled. Rebook anytime at ${rescheduleUrl}.`,
};

function buildFreeServiceTextBody(
  kind: WhatsAppNotificationKind,
  firstName: string,
  slotText: string,
  meetUrl: string,
  rescheduleUrl: string,
): string {
  return FREE_TEST_COPY[kind]({ firstName, slotText, meetUrl, rescheduleUrl });
}

function buildSlotDisplayText(
  startUtcIso: string,
  visitorTimeZone: string | undefined,
  leadMinutes?: number,
): string {
  const nzSlot = formatConsultationSlot(startUtcIso, "Pacific/Auckland");
  const localSlot = visitorTimeZone
    ? formatConsultationSlot(startUtcIso, visitorTimeZone)
    : nzSlot;

  const base =
    visitorTimeZone && visitorTimeZone !== "Pacific/Auckland"
      ? `${localSlot} (${nzSlot})`
      : nzSlot;

  if (typeof leadMinutes === "number" && leadMinutes > 0) {
    return `Starts in ~${leadMinutes} mins — ${base}`;
  }
  return base;
}

/**
 * Sends a Meta WhatsApp Cloud API Utility template for consultation booking lifecycle events.
 * Uses a consistent 4-parameter body layout across templates:
 * {{1}} Client First Name | {{2}} Consultation Date/Time | {{3}} Google Meet Link | {{4}} Reschedule Link
 */
export async function sendConsultationWhatsApp(
  input: ConsultationWhatsAppInput,
): Promise<WhatsAppSendResult> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      skipped: true,
      error: "WhatsApp Cloud API credentials not configured yet.",
    };
  }

  const config = NOTIFICATION_CONFIG[input.kind];
  const templateName = process.env[config.templateEnvKey]?.trim() || config.defaultTemplate;
  const useFreeServiceText =
    process.env.WHATSAPP_FREE_TEXT_TEST?.trim().toLowerCase() === "true";

  if (!useFreeServiceText && !templateName) {
    return {
      ok: false,
      skipped: true,
      error: config.optionalOnly
        ? `Optional template (${config.templateEnvKey}) not configured.`
        : `Missing template name (${config.templateEnvKey}).`,
    };
  }

  if (wasWhatsAppSent(input.kind, input.uid, input.startUtcIso)) {
    return { ok: true, skipped: true };
  }

  const recipientDigits = normalizeWhatsAppDigits(input.toPhone);
  if (!recipientDigits) {
    return {
      ok: false,
      skipped: true,
      error: "Recipient WhatsApp number is missing or invalid.",
    };
  }

  const languageCode = process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en";
  const slotText = buildSlotDisplayText(
    input.startUtcIso,
    input.visitorTimeZone,
    config.includeTimingPrefix ? input.leadMinutes : undefined,
  );

  const defaultBookingLink = `https://cal.com/${process.env.CAL_USERNAME?.trim() || "kalerbodyfocus"}/${process.env.CAL_EVENT_SLUG?.trim() || "30min-consultation"}`;
  const meetUrlText = input.meetingUrl?.trim() || "Check your calendar invite for Google Meet link";
  const rescheduleUrlText = input.rescheduleUrl?.trim() || defaultBookingLink;

  const firstName = getSafeFirstName(input.fullName);
  const rawParams = config.includeRescheduleParam
    ? [firstName, slotText, meetUrlText, rescheduleUrlText]
    : [firstName, slotText, meetUrlText];
  const parameters = rawParams.map((text) => ({
    type: "text",
    text: sanitizeTemplateParam(text),
  }));

  const endpoint = `https://graph.facebook.com/${getApiVersion()}/${encodeURIComponent(phoneNumberId)}/messages`;

  const payloadBody = useFreeServiceText
    ? {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipientDigits,
        type: "text",
        text: {
          preview_url: false,
          body: buildFreeServiceTextBody(
            input.kind,
            firstName,
            slotText,
            meetUrlText,
            rescheduleUrlText,
          ),
        },
      }
    : {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipientDigits,
        type: "template",
        template: {
          name: templateName,
          language: { code: languageCode },
          components: [
            {
              type: "body",
              parameters,
            },
          ],
        },
      };

  if (process.env.WHATSAPP_DRY_RUN?.trim().toLowerCase() === "true") {
    console.info("[WhatsApp Cloud API — DRY RUN ($0.00)] Would send:", {
      endpoint,
      to: recipientDigits,
      mode: useFreeServiceText ? "free-service-text" : "template",
      template: templateName,
      language: languageCode,
      parameters: parameters.map((p) => p.text),
    });
    return {
      ok: true,
      skipped: true,
      messageId: `dry_run_${Date.now()}`,
    };
  }

  console.info("[WhatsApp Cloud API] Sending:", {
    kind: input.kind,
    uid: input.uid || null,
    to: recipientDigits,
    mode: useFreeServiceText ? "free-service-text" : "template",
    template: useFreeServiceText ? null : templateName,
  });

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payloadBody),
    });

    const data = (await res.json()) as {
      messages?: Array<{ id?: string; message_status?: string }>;
      error?: { message?: string; code?: number; error_data?: unknown };
    };

    if (!res.ok) {
      const msg = data.error?.message || `Meta Graph API HTTP ${res.status}`;
      console.error("[WhatsApp Cloud API] Send FAILED:", {
        status: res.status,
        code: data.error?.code,
        msg,
        error_data: data.error?.error_data,
      });
      return { ok: false, error: msg };
    }

    const messageId = data.messages?.[0]?.id;
    console.info("[WhatsApp Cloud API] Meta accepted:", {
      messageId,
      status: data.messages?.[0]?.message_status || "accepted",
    });

    markWhatsAppSent(input.kind, input.uid, input.startUtcIso);
    return {
      ok: true,
      messageId,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    console.error("[WhatsApp Cloud API] Unexpected error:", message);
    return { ok: false, error: message };
  }
}
