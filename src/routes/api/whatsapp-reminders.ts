import { createFileRoute } from "@tanstack/react-router";
import { buildBrandedRescheduleUrl } from "../../lib/crypto-session";
import { jsonResponse } from "../../lib/request-security";
import {
  sendConsultationWhatsApp,
  verifyBearerSecret,
} from "../../lib/whatsapp-service";

interface CalUpcomingBooking {
  id?: number;
  uid?: string;
  start?: string;
  startTime?: string;
  location?: string;
  meetingUrl?: string;
  rescheduleUrl?: string;
  metadata?: Record<string, unknown>;
  attendees?: Array<{
    name?: string;
    email?: string;
    timeZone?: string;
    phoneNumber?: string;
  }>;
}

function getPositiveNumber(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

async function handleReminderSweep(request: Request): Promise<Response> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return jsonResponse(
      { ok: false, error: "CRON_SECRET is not configured on server." },
      503,
    );
  }

  if (!verifyBearerSecret(request.headers.get("authorization"), cronSecret)) {
    return jsonResponse({ ok: false, error: "Unauthorized." }, 401);
  }

  const calApiKey = process.env.CAL_API_KEY?.trim();
  if (!calApiKey) {
    return jsonResponse({ ok: false, error: "CAL_API_KEY is not configured." }, 503);
  }

  const url = new URL(request.url);
  const dryRun = url.searchParams.get("dryRun") === "1";

  const leadMinutes = getPositiveNumber(process.env.WHATSAPP_REMINDER_LEAD_MINUTES, 60);
  const windowMinutes = getPositiveNumber(process.env.WHATSAPP_REMINDER_WINDOW_MINUTES, 20);
  const halfWindowMs = (windowMinutes * 60 * 1000) / 2;
  const nowMs = Date.now();
  const minStartMs = Math.max(nowMs + 5 * 60 * 1000, nowMs + leadMinutes * 60 * 1000 - halfWindowMs);
  const maxStartMs = nowMs + leadMinutes * 60 * 1000 + halfWindowMs;

  try {
    const calRes = await fetch("https://api.cal.com/v2/bookings?status=upcoming&take=50", {
      headers: {
        Authorization: `Bearer ${calApiKey}`,
        "Content-Type": "application/json",
        "cal-api-version": "2024-08-13",
      },
    });

    if (!calRes.ok) {
      const errText = await calRes.text();
      console.error("[API /whatsapp-reminders] Cal.com error:", calRes.status, errText);
      return jsonResponse({ ok: false, error: "Failed to fetch upcoming bookings." }, 502);
    }

    const calJson = (await calRes.json()) as {
      data?: CalUpcomingBooking[] | { bookings?: CalUpcomingBooking[] };
    };

    const bookings: CalUpcomingBooking[] = Array.isArray(calJson.data)
      ? calJson.data
      : calJson.data?.bookings || [];

    const processed: Array<{ uid: string; status: string }> = [];

    for (const booking of bookings) {
      const startIso = booking.startTime || booking.start;
      if (!startIso || !booking.uid) continue;

      const startMs = Date.parse(startIso);
      if (Number.isNaN(startMs) || startMs < minStartMs || startMs >= maxStartMs) {
        continue;
      }

      const meta = booking.metadata && typeof booking.metadata === "object" ? booking.metadata : {};
      if (meta.waReminderSent) {
        processed.push({ uid: booking.uid, status: "already_reminded" });
        continue;
      }

      const firstAttendee = booking.attendees?.[0];
      const toPhone =
        (typeof meta.whatsapp === "string" && meta.whatsapp.trim()) ||
        firstAttendee?.phoneNumber;

      if (!toPhone) {
        processed.push({ uid: booking.uid, status: "missing_phone" });
        continue;
      }

      const minutesRemaining = Math.max(10, Math.round((startMs - nowMs) / 60000));
      if (dryRun) {
        processed.push({ uid: booking.uid, status: `dry_run_matched_${minutesRemaining}m` });
        continue;
      }

      const meetingUrl =
        booking.meetingUrl ||
        (booking.location?.startsWith("https://") ? booking.location : undefined);

      const sendResult = await sendConsultationWhatsApp({
        kind: "reminder",
        uid: booking.uid,
        toPhone,
        fullName: firstAttendee?.name || "Client",
        startUtcIso: new Date(startMs).toISOString(),
        visitorTimeZone:
          (typeof meta.visitorTimeZone === "string" && meta.visitorTimeZone) ||
          firstAttendee?.timeZone,
        meetingUrl,
        rescheduleUrl: buildBrandedRescheduleUrl(booking.uid, request),
        leadMinutes: minutesRemaining,
      });

      processed.push({
        uid: booking.uid,
        status: sendResult.ok
          ? sendResult.skipped
            ? "skipped_dedupe"
            : "sent"
          : `failed:${sendResult.error || "unknown"}`,
      });
    }

    return jsonResponse({
      ok: true,
      dryRun,
      checkedUpcoming: bookings.length,
      windowMinutes,
      leadMinutes,
      processed,
    });
  } catch (err) {
    console.error("[API /whatsapp-reminders] Unexpected error:", err);
    return jsonResponse({ ok: false, error: "Internal reminder runner error." }, 500);
  }
}

export const Route = createFileRoute("/api/whatsapp-reminders")({
  server: {
    handlers: {
      GET: async ({ request }) => handleReminderSweep(request),
      POST: async ({ request }) => handleReminderSweep(request),
    },
  },
});
