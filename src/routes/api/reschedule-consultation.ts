import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  buildBrandedRescheduleUrl,
  isValidBookingUid,
  resolveRequestOrigin,
  verifyRescheduleSignature,
} from "../../lib/crypto-session";
import { sendConsultationEmail } from "../../lib/email-service";
import {
  checkRateLimit,
  getClientIp,
  jsonResponse,
  parseJsonBody,
  sanitizeString,
} from "../../lib/request-security";
import { formatConsultationSlot, sendConsultationWhatsApp } from "../../lib/whatsapp-service";

const actionBodySchema = z.object({
  action: z.enum(["reschedule", "cancel"]).default("reschedule"),
  uid: z.string().trim().min(6).max(64),
  sig: z.string().trim().min(16).max(64),
  slotStart: z.string().trim().optional(),
  reason: z.string().trim().max(250).optional().default(""),
  visitorTimeZone: z.string().trim().min(1).max(80).default("Pacific/Auckland"),
});

interface CalBookingRecord {
  uid?: string;
  status?: string;
  start?: string;
  startTime?: string;
  description?: string;
  location?: string;
  meetingUrl?: string;
  metadata?: Record<string, unknown>;
  attendees?: Array<{
    name?: string;
    email?: string;
    timeZone?: string;
    phoneNumber?: string;
  }>;
  responses?: Record<string, { value?: unknown } | unknown>;
  bookingFieldsResponses?: Record<string, { value?: unknown } | unknown>;
}

function readMetaString(val: unknown): string | undefined {
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : undefined;
}

function extractPhoneFromFieldBag(
  bag: Record<string, { value?: unknown } | unknown> | undefined,
): string | undefined {
  if (!bag || typeof bag !== "object") return undefined;
  for (const key of ["whatsapp", "attendeePhoneNumber", "phone"]) {
    const raw = bag[key];
    const val =
      typeof raw === "string"
        ? readMetaString(raw)
        : raw && typeof raw === "object" && "value" in raw
          ? readMetaString((raw as { value?: unknown }).value)
          : undefined;
    if (val) return val;
  }
  const notesEntry = bag.notes;
  const notesText =
    typeof notesEntry === "string"
      ? notesEntry
      : notesEntry && typeof notesEntry === "object" && "value" in notesEntry
        ? readMetaString((notesEntry as { value?: unknown }).value)
        : undefined;
  return notesText?.match(/WhatsApp:\s*([^\n\r]+)/i)?.[1]?.trim();
}

function extractPhoneFromBooking(booking: CalBookingRecord): string | undefined {
  const meta = booking.metadata && typeof booking.metadata === "object" ? booking.metadata : {};
  const firstAttendee = booking.attendees?.[0];
  return (
    readMetaString(meta.whatsapp) ||
    readMetaString(firstAttendee?.phoneNumber) ||
    extractPhoneFromFieldBag(booking.bookingFieldsResponses) ||
    extractPhoneFromFieldBag(booking.responses) ||
    booking.description?.match(/WhatsApp:\s*([^\n\r]+)/i)?.[1]?.trim()
  );
}

async function fetchCalBooking(uid: string, calApiKey: string): Promise<CalBookingRecord | null> {
  const res = await fetch(`https://api.cal.com/v2/bookings/${encodeURIComponent(uid)}`, {
    headers: {
      Authorization: `Bearer ${calApiKey}`,
      "cal-api-version": "2024-08-13",
    },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: CalBookingRecord };
  return json.data || null;
}

function extractClientContact(booking: CalBookingRecord) {
  const meta = booking.metadata && typeof booking.metadata === "object" ? booking.metadata : {};
  const firstAttendee = booking.attendees?.[0];
  return {
    fullName: readMetaString(firstAttendee?.name) || "Client",
    email: readMetaString(firstAttendee?.email) || "",
    toPhone: extractPhoneFromBooking(booking),
    storedTimeZone:
      readMetaString(meta.visitorTimeZone) ||
      readMetaString(firstAttendee?.timeZone) ||
      "Pacific/Auckland",
  };
}

export const Route = createFileRoute("/api/reschedule-consultation")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit(
          "reschedule-lookup",
          ip,
          30,
          60 * 60 * 1000,
        );
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many requests. Try again shortly." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const url = new URL(request.url);
        const uid = url.searchParams.get("uid")?.trim() || "";
        const sig = url.searchParams.get("sig")?.trim() || "";

        if (!isValidBookingUid(uid) || !verifyRescheduleSignature(uid, sig)) {
          return jsonResponse(
            { success: false, error: "Invalid or expired booking link." },
            403,
          );
        }

        const calApiKey = process.env.CAL_API_KEY?.trim();
        if (!calApiKey) {
          return jsonResponse(
            { success: false, error: "Calendar rescheduling is not configured yet." },
            503,
          );
        }

        const booking = await fetchCalBooking(uid, calApiKey);
        if (!booking) {
          return jsonResponse(
            { success: false, error: "Booking not found or already updated." },
            404,
          );
        }

        const contact = extractClientContact(booking);
        const firstName = contact.fullName.split(/\s+/)[0]?.slice(0, 40) || "there";
        const currentStart = readMetaString(booking.startTime) || readMetaString(booking.start) || "";

        return jsonResponse({
          success: true,
          booking: {
            uid: booking.uid || uid,
            status: booking.status || "accepted",
            firstName,
            startTime: currentStart,
            visitorTimeZone: contact.storedTimeZone,
            nzSlotLabel: currentStart ? formatConsultationSlot(currentStart, "Pacific/Auckland") : "",
            localSlotLabel: currentStart ? formatConsultationSlot(currentStart, contact.storedTimeZone) : "",
          },
        });
      },

      POST: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit(
          "reschedule-consultation",
          ip,
          12,
          60 * 60 * 1000,
        );
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many booking update attempts. Try again later." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const parsedBody = await parseJsonBody(request);
        if (!parsedBody.ok) return parsedBody.response;

        try {
          const parsed = actionBodySchema.parse(parsedBody.data);

          if (!isValidBookingUid(parsed.uid) || !verifyRescheduleSignature(parsed.uid, parsed.sig)) {
            return jsonResponse(
              { success: false, error: "Invalid or expired booking link." },
              403,
            );
          }

          const calApiKey = process.env.CAL_API_KEY?.trim();
          if (!calApiKey) {
            return jsonResponse(
              { success: false, error: "Calendar API key is not configured on the server." },
              503,
            );
          }

          const existing = await fetchCalBooking(parsed.uid, calApiKey);
          if (!existing) {
            return jsonResponse(
              { success: false, error: "Booking was not found or may already have changed." },
              404,
            );
          }

          const contact = extractClientContact(existing);
          const cleanReason = sanitizeString(parsed.reason || "");

          if (parsed.action === "cancel") {
            const calCancelRes = await fetch(
              `https://api.cal.com/v2/bookings/${encodeURIComponent(parsed.uid)}/cancel`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${calApiKey}`,
                  "cal-api-version": "2024-08-13",
                },
                body: JSON.stringify({
                  cancellationReason: cleanReason || "Cancelled via Kaler Body Focus",
                }),
              },
            );

            if (!calCancelRes.ok) {
              const errText = await calCancelRes.text();
              console.error("[API /reschedule-consultation] Cal.com cancel error:", calCancelRes.status, errText);
              return jsonResponse(
                {
                  success: false,
                  error: "This consultation could not be cancelled or is already cancelled.",
                },
                409,
              );
            }

            const existingStart =
              readMetaString(existing.startTime) ||
              readMetaString(existing.start) ||
              new Date().toISOString();
            const nzSlotLabel = formatConsultationSlot(existingStart, "Pacific/Auckland");
            const localSlotLabel = formatConsultationSlot(existingStart, parsed.visitorTimeZone);
            const siteOrigin = resolveRequestOrigin(request);

            const whatsappResult = await sendConsultationWhatsApp({
              kind: "cancelled",
              uid: parsed.uid,
              toPhone: contact.toPhone,
              fullName: contact.fullName,
              startUtcIso: existingStart,
              visitorTimeZone: parsed.visitorTimeZone,
              rescheduleUrl: `${siteOrigin}/online-coaching`,
            });

            console.info("[API /reschedule-consultation] Cancel WhatsApp status:", {
              uid: parsed.uid,
              ok: whatsappResult.ok,
              skipped: Boolean(whatsappResult.skipped),
              messageId: whatsappResult.messageId || null,
              error: whatsappResult.error || null,
            });

            if (contact.email) {
              await sendConsultationEmail({
                fullName: contact.fullName,
                email: contact.email,
                phone: contact.toPhone || "On file",
                whatsapp: contact.toPhone || "On file",
                goal: "Consultation Cancelled",
                goalNotes: `Cancelled Slot: ${nzSlotLabel} (Client Local: ${localSlotLabel})${cleanReason ? ` | Reason: ${cleanReason}` : ""}`,
                source: "Branded Website Cancellation",
              });
            }

            return jsonResponse({
              success: true,
              action: "cancel",
              nzSlotLabel,
              localSlotLabel,
              whatsappSent: whatsappResult.ok && !whatsappResult.skipped,
            });
          }

          if (!parsed.slotStart || Number.isNaN(Date.parse(parsed.slotStart))) {
            return jsonResponse(
              { success: false, error: "Valid consultation slot is required." },
              400,
            );
          }

          const startUtcIso = new Date(parsed.slotStart).toISOString();
          const calRes = await fetch(
            `https://api.cal.com/v2/bookings/${encodeURIComponent(parsed.uid)}/reschedule`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${calApiKey}`,
                "cal-api-version": "2024-08-13",
              },
              body: JSON.stringify({
                start: startUtcIso,
                reschedulingReason: cleanReason || "Rescheduled via Kaler Body Focus",
              }),
            },
          );

          if (!calRes.ok) {
            const errText = await calRes.text();
            console.error("[API /reschedule-consultation] Cal.com error:", calRes.status, errText);
            const isConflict = calRes.status === 409;
            return jsonResponse(
              {
                success: false,
                error: isConflict
                  ? "That slot was just taken. Please pick another open time."
                  : "Cal.com could not reschedule to that slot. Please try another time or refresh.",
              },
              isConflict ? 409 : 422,
            );
          }

          const calJson = (await calRes.json()) as {
            data?: {
              uid?: string;
              start?: string;
              startTime?: string;
              meetingUrl?: string;
              location?: string;
            };
          };

          const newUid = readMetaString(calJson.data?.uid) || parsed.uid;
          const newStartIso =
            readMetaString(calJson.data?.startTime) ||
            readMetaString(calJson.data?.start) ||
            startUtcIso;

          const rawLocation = readMetaString(calJson.data?.location) || existing.location || "";
          const resolvedMeetUrl =
            readMetaString(calJson.data?.meetingUrl) ||
            readMetaString(existing.meetingUrl) ||
            (rawLocation.startsWith("https://") ? rawLocation : undefined);

          const nextRescheduleUrl = buildBrandedRescheduleUrl(newUid, request);
          const nzSlotLabel = formatConsultationSlot(newStartIso, "Pacific/Auckland");
          const localSlotLabel = formatConsultationSlot(newStartIso, parsed.visitorTimeZone);

          const whatsappResult = await sendConsultationWhatsApp({
            kind: "rescheduled",
            uid: newUid,
            toPhone: contact.toPhone,
            fullName: contact.fullName,
            startUtcIso: newStartIso,
            visitorTimeZone: parsed.visitorTimeZone,
            meetingUrl: resolvedMeetUrl,
            rescheduleUrl: nextRescheduleUrl,
          });

          console.info("[API /reschedule-consultation] WhatsApp status:", {
            uid: newUid,
            ok: whatsappResult.ok,
            skipped: Boolean(whatsappResult.skipped),
            messageId: whatsappResult.messageId || null,
            error: whatsappResult.error || null,
          });

          if (contact.email) {
            await sendConsultationEmail({
              fullName: contact.fullName,
              email: contact.email,
              phone: contact.toPhone || "On file",
              whatsapp: contact.toPhone || "On file",
              goal: "Consultation Rescheduled",
              goalNotes: `New Slot: ${nzSlotLabel} (Client Local: ${localSlotLabel})${cleanReason ? ` | Reason: ${cleanReason}` : ""}`,
              source: "Branded Website Reschedule",
            });
          }

          return jsonResponse({
            success: true,
            action: "reschedule",
            nzSlotLabel,
            localSlotLabel,
            whatsappSent: whatsappResult.ok && !whatsappResult.skipped,
            booking: {
              uid: newUid,
              startTime: newStartIso,
              meetingUrl: resolvedMeetUrl,
              rescheduleUrl: nextRescheduleUrl,
            },
          });
        } catch (error: unknown) {
          if (error instanceof z.ZodError) {
            return jsonResponse(
              { success: false, error: error.issues[0]?.message || "Invalid request details." },
              400,
            );
          }
          console.error("[API /reschedule-consultation] Unhandled error:", error);
          return jsonResponse(
            { success: false, error: "Could not update booking right now. Please try again." },
            500,
          );
        }
      },
    },
  },
});
