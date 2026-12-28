import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqualStrings } from "../../lib/crypto-session";
import { jsonResponse } from "../../lib/request-security";
import { listMacroLeadsFromSanity } from "../../lib/sanity";

function csvCell(value: unknown): string {
  let str = String(value ?? "").replace(/[\r\n\0]+/g, " ").trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export const Route = createFileRoute("/api/macro-leads-export")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const expectedSecret =
          process.env.GOOGLE_MACRO_LEADS_SHEET_SECRET?.trim() ||
          process.env.CRON_SECRET?.trim();

        if (!expectedSecret || expectedSecret.length < 16) {
          return jsonResponse(
            { ok: false, error: "Export secret is not configured (CRON_SECRET or GOOGLE_MACRO_LEADS_SHEET_SECRET)." },
            503,
          );
        }

        const authHeader = request.headers.get("authorization") || "";
        const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const url = new URL(request.url);
        const querySecret = url.searchParams.get("secret")?.trim() || "";
        const provided = bearerToken || querySecret;

        if (!provided || !timingSafeEqualStrings(provided, expectedSecret)) {
          return jsonResponse({ ok: false, error: "Unauthorized." }, 401);
        }

        const leads = await listMacroLeadsFromSanity();
        const header = [
          "Submitted At (ISO)",
          "Full Name",
          "Email",
          "WhatsApp",
          "Privacy Consent",
          "Goal",
          "Target Calories",
          "Protein (g)",
          "Carbs (g)",
          "Fat (g)",
          "TDEE (kcal)",
          "Inputs Summary",
        ].join(",");

        const rows = leads.map((l) =>
          [
            csvCell(l.consentTimestamp),
            csvCell(l.fullName),
            csvCell(l.email),
            csvCell(l.whatsapp),
            csvCell(l.privacyConsent ? "Yes" : "No"),
            csvCell(l.goal),
            csvCell(l.targetCalories),
            csvCell(l.proteinGrams),
            csvCell(l.carbsGrams),
            csvCell(l.fatGrams),
            csvCell(l.tdee),
            csvCell(l.inputsSummary),
          ].join(","),
        );

        const csv = [header, ...rows].join("\r\n");
        const dateTag = new Date().toISOString().slice(0, 10);

        return new Response(csv, {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="kaler-macro-leads-${dateTag}.csv"`,
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
