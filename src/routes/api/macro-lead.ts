import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { resolveRequestOrigin } from "../../lib/crypto-session";
import { sendMacroCalculatorEmails } from "../../lib/email-service";
import { calculateMacroTargets, SESSION_LABELS } from "../../lib/macro-calculator";
import { checkRateLimit, getClientIp, jsonResponse, parseJsonBody } from "../../lib/request-security";
import { saveMacroLeadToSanity } from "../../lib/sanity";
import { resolveLiveCoachingPricing } from "../../lib/stripe-pricing";

const macroLeadSchema = z.object({
  _hp: z.string().max(0).optional(),
  fullName: z.string().trim().min(1, "Full name is required").max(100),
  email: z.string().trim().email("Valid email is required").max(254).toLowerCase(),
  whatsapp: z.string().trim().max(30).optional().default(""),
  privacyConsent: z.literal(true, {
    message: "Privacy consent is required to unlock and receive your results.",
  }),
  age: z.number().int().min(18).max(80),
  weight: z.number().min(35).max(300),
  height: z.number().min(120).max(230),
  sex: z.enum(["male", "female"]),
  activity: z.enum(["sedentary", "light", "moderate", "very"]),
  exerciseIndex: z.number().int().min(0).max(4),
  goal: z.enum(["fatloss", "maintain", "muscle"]),
  adjustmentPct: z.number().min(-30).max(30),
  proteinPerKg: z.number().min(1.59).max(2.21).transform((n) => Math.round(n * 10) / 10),
  fatPct: z.number().int().min(20).max(35),
});

async function appendMacroLeadToSheet(payload: Record<string, unknown>): Promise<boolean> {
  const sheetUrl = process.env.GOOGLE_MACRO_LEADS_SHEET_URL?.trim();
  const sheetSecret = process.env.GOOGLE_MACRO_LEADS_SHEET_SECRET?.trim();
  if (!sheetUrl || !sheetSecret) return false;

  try {
    const res = await fetch(sheetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: sheetSecret, ...payload }),
    });
    return res.ok;
  } catch (err) {
    console.warn("[API /macro-lead] Google Sheet append error:", err);
    return false;
  }
}

export const Route = createFileRoute("/api/macro-lead")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit("macro-lead", ip, 10, 60 * 60 * 1000);
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many submissions. Please try again shortly." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const parsedBody = await parseJsonBody(request);
        if (!parsedBody.ok) return parsedBody.response;

        try {
          const parsed = macroLeadSchema.parse(parsedBody.data);

          if (parsed._hp && parsed._hp.length > 0) {
            return jsonResponse({ success: true }, 200);
          }

          const calc = calculateMacroTargets({
            age: parsed.age,
            weight: parsed.weight,
            height: parsed.height,
            sex: parsed.sex,
            activity: parsed.activity,
            exerciseIndex: parsed.exerciseIndex,
            goal: parsed.goal,
            adjustmentPct: parsed.adjustmentPct,
            proteinPerKg: parsed.proteinPerKg,
            fatPct: parsed.fatPct,
          });

          if (!calc.ok) {
            return jsonResponse({ success: false, error: calc.message }, 400);
          }

          const now = new Date();
          const consentTimestamp = now.toISOString();
          const submittedAtNz = now.toLocaleString("en-NZ", {
            timeZone: "Pacific/Auckland",
            dateStyle: "medium",
            timeStyle: "short",
          });
          const exerciseLabel = SESSION_LABELS[parsed.exerciseIndex];
          const origin = resolveRequestOrigin(request);
          const coachingPricing = await resolveLiveCoachingPricing().catch(() => null);

          const [emailResult, sanityResult, sheetOk] = await Promise.all([
            sendMacroCalculatorEmails({
              fullName: parsed.fullName,
              email: parsed.email,
              whatsapp: parsed.whatsapp,
              privacyConsent: true,
              consentTimestampNz: submittedAtNz,
              siteUrl: origin,
              coachingPriceDisplay: coachingPricing?.displayPrice || "NZ$350",
              inputs: {
                age: parsed.age,
                sex: parsed.sex,
                weight: parsed.weight,
                height: parsed.height,
                activity: parsed.activity,
                exerciseLabel,
                goalLabel: calc.result.goalLabel,
                adjustmentPct: parsed.adjustmentPct,
                proteinPerKg: parsed.proteinPerKg,
                fatPct: parsed.fatPct,
              },
              results: {
                calories: calc.result.calories,
                tdee: calc.result.tdee,
                protein: calc.result.protein,
                proteinKcal: calc.result.proteinKcal,
                carbs: calc.result.carbs,
                carbsKcal: calc.result.carbsKcal,
                fat: calc.result.fat,
                fatKcal: calc.result.fatKcal,
                pcts: calc.result.pcts,
                floorNote: calc.result.floorNote,
                breakdownRows: calc.result.breakdownRows,
              },
            }),
            saveMacroLeadToSanity({
              fullName: parsed.fullName,
              email: parsed.email,
              whatsapp: parsed.whatsapp,
              privacyConsent: true,
              consentTimestamp,
              goal: `${calc.result.goalLabel} (${parsed.adjustmentPct >= 0 ? "+" : ""}${parsed.adjustmentPct}%)`,
              targetCalories: Math.round(calc.result.calories),
              proteinGrams: Math.round(calc.result.protein),
              carbsGrams: Math.round(calc.result.carbs),
              fatGrams: Math.round(calc.result.fat),
              tdee: Math.round(calc.result.tdee),
              inputsSummary: `${parsed.age}y ${parsed.sex} · ${parsed.weight}kg · ${parsed.height}cm · ${parsed.activity} · ${exerciseLabel} · P:${parsed.proteinPerKg}g/kg · F:${parsed.fatPct}%`,
            }),
            appendMacroLeadToSheet({
              submittedAtNz,
              fullName: parsed.fullName,
              email: parsed.email,
              whatsapp: parsed.whatsapp,
              privacyConsent: true,
              age: parsed.age,
              sex: parsed.sex,
              weight: parsed.weight,
              height: parsed.height,
              activity: parsed.activity,
              exerciseLabel,
              goalLabel: calc.result.goalLabel,
              adjustmentPct: parsed.adjustmentPct,
              tdee: Math.round(calc.result.tdee),
              targetCalories: Math.round(calc.result.calories),
              proteinGrams: Math.round(calc.result.protein),
              carbsGrams: Math.round(calc.result.carbs),
              fatGrams: Math.round(calc.result.fat),
            }),
          ]);

          return jsonResponse({
            success: true,
            visitorSent: emailResult.visitorSent,
            coachSent: emailResult.coachSent,
            archived: sanityResult.ok || sheetOk,
          });
        } catch (error) {
          if (error instanceof z.ZodError) {
            return jsonResponse(
              { success: false, error: error.issues[0]?.message || "Invalid submission." },
              400,
            );
          }
          console.error("[API /macro-lead] Unexpected error:", error);
          return jsonResponse(
            { success: false, error: "Could not deliver your macro email right now." },
            500,
          );
        }
      },
    },
  },
});
