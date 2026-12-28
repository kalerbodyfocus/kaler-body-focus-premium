import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { sendConsultationEmail } from "../../lib/email-service";
import {
  checkRateLimit,
  getClientIp,
  jsonResponse,
  parseJsonBody,
  sanitizeRecord,
} from "../../lib/request-security";

// ─── Validation Schema ────────────────────────────────────────────────────────
const inquirySchema = z.object({
  // Honeypot — must be empty (bots fill this in, humans don't see it)
  _hp: z.string().max(0, "Bot detected").optional(),

  // Required fields
  fullName: z.string().min(1, "Full name is required").max(100, "Name too long"),
  email: z
    .string()
    .email("Invalid email format")
    .max(254, "Email too long")
    .toLowerCase(),
  phone: z.string().min(1, "Phone number is required").max(30, "Phone number too long"),

  // Optional fields — all with reasonable max lengths
  whatsapp:    z.string().max(30).optional(),
  age:         z.string().max(10).optional(),
  gender:      z.string().max(30).optional(),
  location:    z.string().max(100).optional(),
  weight:      z.string().max(20).optional(),
  height:      z.string().max(20).optional(),
  goal:        z.string().min(1, "Goal is required").max(200, "Goal description too long"),
  goalNotes:   z.string().max(1000).optional(),
  experience:  z.string().max(100).optional(),
  profession:  z.string().max(100).optional(),
  activity:    z.string().max(100).optional(),
  workoutTime: z.string().max(100).optional(),
  diet:        z.string().max(200).optional(),
  sleep:       z.string().max(100).optional(),
  medical:     z.string().max(500).optional(),
  medications: z.string().max(500).optional(),
  struggle:    z.string().max(500).optional(),
  previous:    z.string().max(500).optional(),
  motivation:  z.string().max(500).optional(),
  outcome:     z.string().max(500).optional(),
  source:      z.string().max(100).optional(),
  referral:    z.string().max(200).optional(),
  duration:    z.string().max(100).optional(),
  budget:      z.string().max(100).optional(),
  startDate:   z.string().max(50).optional(),
  preferredLanguage: z.string().max(50).optional(),
});

// ─── Route Handler ────────────────────────────────────────────────────────────
export const Route = createFileRoute("/api/inquiry")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // ── 1. Rate Limit ──
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit("inquiry", ip, 5, 60 * 60 * 1000);
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many requests. Please try again later." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        // ── 2. Content-Type & Size Guard ──
        const parsedBody = await parseJsonBody(request);
        if (!parsedBody.ok) return parsedBody.response;

        try {
          // ── 3. Validate ──
          const parsed = inquirySchema.parse(parsedBody.data);

          // ── 4. Honeypot Check ──
          if (parsed._hp && parsed._hp.length > 0) {
            return jsonResponse({ success: true }, 200);
          }

          // ── 5. Sanitise All Inputs Uniformly ──
          const sanitized = sanitizeRecord(parsed);

          // ── 6. Send Email ──
          await sendConsultationEmail(sanitized);

          return jsonResponse({ success: true }, 200);
        } catch (error: unknown) {
          if (error instanceof z.ZodError) {
            return jsonResponse(
              {
                success: false,
                error: error.issues[0]?.message || "Validation failed",
              },
              400,
            );
          }

          console.error("[API /inquiry] Unhandled error:", error);

          return jsonResponse(
            {
              success: false,
              error: "Something went wrong. Please try again or contact us directly.",
            },
            500,
          );
        }
      },
    },
  },
});
