import { createFileRoute } from "@tanstack/react-router";
import { getSiteSettings } from "../../lib/sanity";
import { resolveLiveCoachingPricing } from "../../lib/stripe-pricing";
import { jsonResponse } from "../../lib/request-security";

export const Route = createFileRoute("/api/coaching-offer")({
  server: {
    handlers: {
      GET: async () => {
        const [pricing, settings] = await Promise.all([
          resolveLiveCoachingPricing(),
          getSiteSettings(),
        ]);

        return jsonResponse(
          {
            success: true,
            pricing,
            offer: {
              badge: settings.onlineOfferBadge,
              title: settings.onlineOfferTitle,
              durationLabel: settings.onlineOfferDurationLabel,
              description: settings.onlineOfferDescription,
              highlights: settings.onlineOfferHighlights,
              enrollHighlights: settings.enrollHighlights,
            },
          },
          200,
          { "Cache-Control": "public, max-age=60" },
        );
      },
    },
  },
});
