import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { buildBrandedRescheduleUrl } from "../../lib/crypto-session";
import { sendConsultationEmail } from "../../lib/email-service";
import {
  checkRateLimit,
  getClientIp,
  jsonResponse,
  parseJsonBody,
  sanitizeRecord,
} from "../../lib/request-security";
import { formatConsultationSlot, sendConsultationWhatsApp } from "../../lib/whatsapp-service";

const bookSchema = z.object({
  _hp: z.string().max(0).optional(),
  fullName: z.string().trim().min(1, "Full name is required").max(100),
  email: z.string().trim().email("Valid email is required").max(254).toLowerCase(),
  whatsapp: z.string().trim().min(4, "WhatsApp number is required").max(30),
  age: z.string().trim().min(1, "Age is required").max(10),
  weight: z.string().trim().min(1, "Weight is required").max(20),
  height: z.string().trim().min(1, "Height is required").max(20),
  goal: z.string().trim().min(1, "Goal is required").max(200),
  obstacle: z.string().trim().min(1, "Obstacle is required").max(200),
  preferredLanguage: z.string().trim().min(1, "Language is required").max(50),
  slotStart: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Valid consultation slot is required",
    }),
  visitorTimeZone: z.string().trim().min(1).max(80),
});

export const Route = createFileRoute("/api/book-consultation")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit("book-consultation", ip, 8, 60 * 60 * 1000);
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many booking attempts. Please try again later." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const parsedBody = await parseJsonBody(request);
        if (!parsedBody.ok) return parsedBody.response;

        try {
          const parsed = bookSchema.parse(parsedBody.data);

          if (parsed._hp && parsed._hp.length > 0) {
            return jsonResponse({ success: true, mode: "live", booking: null }, 200);
          }

          const clean = sanitizeRecord(parsed);
          const startUtcIso = new Date(clean.slotStart).toISOString();
          const nzSlotLabel = formatConsultationSlot(startUtcIso, "Pacific/Auckland");
          const localSlotLabel = formatConsultationSlot(startUtcIso, clean.visitorTimeZone);

          const notesSummary = [
            `Online Coaching Consultation (Instagram Funnel)`,
            `NZ Slot: ${nzSlotLabel}`,
            `Client Local Slot: ${localSlotLabel}`,
            `WhatsApp: ${clean.whatsapp}`,
            `Preferred Language: ${clean.preferredLanguage}`,
            `Main Goal: ${clean.goal}`,
            `Biggest Obstacle: ${clean.obstacle}`,
            `Age: ${clean.age} | Weight: ${clean.weight} kg | Height: ${clean.height} cm`,
          ].join("\n");

          const calApiKey = process.env.CAL_API_KEY?.trim();
          const username = process.env.CAL_USERNAME?.trim() || "kalerbodyfocus";
          const eventTypeSlug = process.env.CAL_EVENT_SLUG?.trim() || "30min-consultation";
          const eventTypeId = process.env.CAL_EVENT_TYPE_ID?.trim();

          let bookingResult: {
            uid: string;
            startTime: string;
            meetingUrl?: string;
            rescheduleUrl?: string;
          } | null = null;
          let mode: "live" | "preview" = "preview";

          if (calApiKey) {
            const payload: Record<string, unknown> = {
              start: startUtcIso,
              attendee: {
                name: clean.fullName,
                email: clean.email,
                timeZone: clean.visitorTimeZone,
                language: "en",
              },
              bookingFieldsResponses: {
                notes: notesSummary,
              },
              metadata: {
                whatsapp: clean.whatsapp,
                visitorTimeZone: clean.visitorTimeZone,
                goal: clean.goal,
                obstacle: clean.obstacle,
                preferredLanguage: clean.preferredLanguage,
              },
            };

            if (eventTypeId && /^\d+$/.test(eventTypeId)) {
              payload.eventTypeId = Number(eventTypeId);
            } else {
              payload.username = username;
              payload.eventTypeSlug = eventTypeSlug;
            }

            const calRes = await fetch("https://api.cal.com/v2/bookings", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${calApiKey}`,
                "cal-api-version": "2024-08-13",
              },
              body: JSON.stringify(payload),
            });

            if (!calRes.ok) {
              const errText = await calRes.text();
              console.error("[API /book-consultation] Cal.com error:", calRes.status, errText);
              return jsonResponse(
                {
                  success: false,
                  error:
                    "That time slot was just taken or is unavailable. Please choose another slot.",
                },
                409,
              );
            }

            const calJson = (await calRes.json()) as {
              data?: {
                uid?: string;
                startTime?: string;
                meetingUrl?: string;
                location?: string;
              };
            };

            const uid = calJson.data?.uid || "";
            const rawLocation = calJson.data?.location || "";
            const resolvedMeetUrl =
              calJson.data?.meetingUrl ||
              (rawLocation.startsWith("https://") ? rawLocation : undefined);
            mode = "live";
            bookingResult = {
              uid,
              startTime: calJson.data?.startTime || startUtcIso,
              meetingUrl: resolvedMeetUrl,
              rescheduleUrl: uid ? buildBrandedRescheduleUrl(uid, request) : undefined,
            };
          }

          const whatsappResult =
            mode === "live" && bookingResult
              ? await sendConsultationWhatsApp({
                  kind: "confirmation",
                  uid: bookingResult.uid,
                  toPhone: clean.whatsapp,
                  fullName: clean.fullName,
                  startUtcIso: bookingResult.startTime,
                  visitorTimeZone: clean.visitorTimeZone,
                  meetingUrl: bookingResult.meetingUrl,
                  rescheduleUrl: bookingResult.rescheduleUrl,
                })
              : { ok: false, skipped: true, error: "Skipped because booking mode is not live." };

          console.info("[API /book-consultation] WhatsApp status:", {
            mode,
            uid: bookingResult?.uid || null,
            ok: whatsappResult.ok,
            skipped: Boolean(whatsappResult.skipped),
            messageId: whatsappResult.messageId || null,
            error: whatsappResult.error || null,
          });

          await sendConsultationEmail({
            fullName: clean.fullName,
            email: clean.email,
            phone: clean.whatsapp,
            whatsapp: clean.whatsapp,
            age: clean.age,
            weight: clean.weight,
            height: clean.height,
            goal: clean.goal,
            goalNotes: `Booked Consultation Slot: ${nzSlotLabel} (Client Local: ${localSlotLabel})`,
            struggle: clean.obstacle,
            preferredLanguage: clean.preferredLanguage,
            source: "Instagram / Online Coaching Booking",
          });

          return jsonResponse({
            success: true,
            mode,
            nzSlotLabel,
            localSlotLabel,
            whatsappSent: whatsappResult.ok && !whatsappResult.skipped,
            booking: bookingResult || {
              uid: "pending-cal-api-key",
              startTime: startUtcIso,
              rescheduleUrl: `https://cal.com/${username}/${eventTypeSlug}`,
            },
          });
        } catch (error: unknown) {
          if (error instanceof z.ZodError) {
            return jsonResponse(
              {
                success: false,
                error: error.issues[0]?.message || "Please check your booking details.",
              },
              400,
            );
          }

          console.error("[API /book-consultation] Unhandled error:", error);
          return jsonResponse(
            {
              success: false,
              error: "Something went wrong confirming your consultation. Please try again.",
            },
            500,
          );
        }
      },
    },
  },
});
