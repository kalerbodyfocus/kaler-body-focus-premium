import { createFileRoute } from "@tanstack/react-router";
import { jsonResponse } from "../../lib/request-security";
import { getGoogleReviewsSummary } from "../../lib/sanity";

export const Route = createFileRoute("/api/google-reviews")({
  server: {
    handlers: {
      GET: async () => {
        const summary = await getGoogleReviewsSummary();
        return jsonResponse(
          {
            success: true,
            reviews: summary.reviews,
            averageRating: summary.averageRating,
            totalCount: summary.totalCount,
          },
          200,
          { "Cache-Control": "public, max-age=300" },
        );
      },
    },
  },
});
