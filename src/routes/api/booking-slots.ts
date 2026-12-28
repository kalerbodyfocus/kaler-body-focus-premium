import { createFileRoute } from "@tanstack/react-router";
import { checkRateLimit, getClientIp, jsonResponse } from "../../lib/request-security";

export interface BookingSlot {
  start: string;
  end: string;
}

const NZ_TZ = "Pacific/Auckland";
const CACHE_TTL_MS = 15 * 1000; // Short 15s cache so Cal.com edits reflect quickly

let cachedSlots: {
  expiresAt: number;
  slotsByDate: Record<string, BookingSlot[]>;
  mode: "live" | "preview";
} | null = null;

function getNzParts(date: Date): {
  year: number;
  month: number;
  day: number;
  weekday: string;
  hour: number;
  minute: number;
} {
  const parts = new Intl.DateTimeFormat("en-NZ", {
    timeZone: NZ_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: get("weekday"),
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
  };
}

function nzWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const nzAtGuess = getNzParts(utcGuess);
  const guessMs = Date.UTC(
    nzAtGuess.year,
    nzAtGuess.month - 1,
    nzAtGuess.day,
    nzAtGuess.hour,
    nzAtGuess.minute,
    0,
  );
  const targetMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  return new Date(utcGuess.getTime() + (targetMs - guessMs));
}

function buildPreviewNzSlots(): Record<string, BookingSlot[]> {
  const now = Date.now();
  const minNoticeMs = 4 * 60 * 60 * 1000;
  const slotsByDate: Record<string, BookingSlot[]> = {};

  for (let offsetDays = 0; offsetDays < 14; offsetDays++) {
    const probe = new Date(now + offsetDays * 24 * 60 * 60 * 1000);
    const { year, month, day, weekday } = getNzParts(probe);
    const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    let windows: Array<[number, number]> = [];
    if (weekday === "Sun") {
      continue;
    } else if (weekday === "Sat") {
      // Saturday 4:00 PM - 10:00 PM NZT (30-min call + 15-min buffer)
      windows = [
        [16, 0],
        [16, 45],
        [17, 30],
        [18, 15],
        [19, 0],
        [19, 45],
        [20, 30],
        [21, 15],
      ];
    } else {
      // Mon-Fri 12:00 PM - 2:00 PM & 6:00 PM - 9:00 PM NZT
      windows = [
        [12, 0],
        [12, 45],
        [13, 30],
        [18, 0],
        [18, 45],
        [19, 30],
        [20, 15],
      ];
    }

    const daySlots: BookingSlot[] = [];
    for (const [h, m] of windows) {
      const startDate = nzWallTimeToUtc(year, month, day, h, m);
      if (startDate.getTime() - now >= minNoticeMs) {
        const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
        daySlots.push({
          start: startDate.toISOString(),
          end: endDate.toISOString(),
        });
      }
    }

    if (daySlots.length > 0) {
      slotsByDate[dateKey] = daySlots;
    }
  }

  return slotsByDate;
}

export const Route = createFileRoute("/api/booking-slots")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit("booking-slots", ip, 60, 60 * 60 * 1000);
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many requests. Please try again shortly." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const now = Date.now();
        if (cachedSlots && now < cachedSlots.expiresAt) {
          return jsonResponse(
            {
              success: true,
              mode: cachedSlots.mode,
              slotsByDate: cachedSlots.slotsByDate,
            },
            200,
            { "Cache-Control": "no-store" },
          );
        }

        const calApiKey = process.env.CAL_API_KEY?.trim();
        const username = process.env.CAL_USERNAME?.trim() || "kalerbodyfocus";
        const eventTypeSlug = process.env.CAL_EVENT_SLUG?.trim() || "30min-consultation";
        const eventTypeId = process.env.CAL_EVENT_TYPE_ID?.trim();

        if (!calApiKey) {
          const previewSlots = buildPreviewNzSlots();
          cachedSlots = {
            expiresAt: now + CACHE_TTL_MS,
            slotsByDate: previewSlots,
            mode: "preview",
          };
          return jsonResponse(
            {
              success: true,
              mode: "preview",
              slotsByDate: previewSlots,
            },
            200,
            { "Cache-Control": "no-store" },
          );
        }

        try {
          const startIso = new Date(now).toISOString();
          const endIso = new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString();

          const params = new URLSearchParams({
            start: startIso,
            end: endIso,
            format: "range",
            timeZone: NZ_TZ,
          });

          if (eventTypeId && /^\d+$/.test(eventTypeId)) {
            params.set("eventTypeId", eventTypeId);
          } else {
            params.set("username", username);
            params.set("eventTypeSlug", eventTypeSlug);
          }

          const calRes = await fetch(`https://api.cal.com/v2/slots?${params.toString()}`, {
            headers: {
              Authorization: `Bearer ${calApiKey}`,
              "cal-api-version": "2024-09-04",
            },
          });

          if (!calRes.ok) {
            const errText = await calRes.text();
            console.error("[API /booking-slots] Cal.com slots error:", calRes.status, errText);
            throw new Error("Cal.com slots request failed");
          }

          const calJson = (await calRes.json()) as {
            data?: Record<string, Array<{ start?: string; end?: string; time?: string }>>;
          };

          const rawMap = calJson.data || {};
          const normalized: Record<string, BookingSlot[]> = {};

          for (const [dateKey, list] of Object.entries(rawMap)) {
            if (!Array.isArray(list)) continue;
            const cleanSlots: BookingSlot[] = [];
            for (const item of list) {
              const start = item.start || item.time;
              if (!start) continue;
              const startMs = Date.parse(start);
              if (Number.isNaN(startMs)) continue;
              const end = item.end || new Date(startMs + 30 * 60 * 1000).toISOString();
              cleanSlots.push({ start, end });
            }
            if (cleanSlots.length > 0) {
              normalized[dateKey] = cleanSlots;
            }
          }

          cachedSlots = {
            expiresAt: now + CACHE_TTL_MS,
            slotsByDate: normalized,
            mode: "live",
          };

          return jsonResponse(
            {
              success: true,
              mode: "live",
              slotsByDate: normalized,
            },
            200,
            { "Cache-Control": "no-store" },
          );
        } catch (error) {
          console.error("[API /booking-slots] Falling back to schedule preview:", error);
          const fallback = buildPreviewNzSlots();
          return jsonResponse(
            {
              success: true,
              mode: "preview",
              slotsByDate: fallback,
            },
            200,
            { "Cache-Control": "no-store" },
          );
        }
      },
    },
  },
});
