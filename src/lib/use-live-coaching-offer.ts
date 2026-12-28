import { useEffect, useState } from "react";
import { getFallbackCoachingPricing, type CoachingPricing } from "./stripe-pricing";

export interface CoachingOfferMeta {
  badge?: string;
  title?: string;
  durationLabel?: string;
  description?: string;
  highlights?: string[];
  enrollHighlights?: string[];
}

export function useLiveCoachingOffer(
  initialPricing?: CoachingPricing | null,
  initialOffer?: CoachingOfferMeta,
) {
  const [pricing, setPricing] = useState<CoachingPricing>(
    () => initialPricing || getFallbackCoachingPricing(),
  );
  const [offer, setOffer] = useState<CoachingOfferMeta>(initialOffer || {});

  useEffect(() => {
    if (initialPricing?.priceId) {
      setPricing(initialPricing);
      if (initialOffer) setOffer(initialOffer);
      return;
    }

    let cancelled = false;
    fetch("/api/coaching-offer")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { pricing?: CoachingPricing; offer?: CoachingOfferMeta } | null) => {
        if (cancelled || !data) return;
        if (data.pricing?.displayPrice) setPricing(data.pricing);
        if (data.offer) setOffer((prev) => ({ ...prev, ...data.offer }));
      })
      .catch(() => {
        // Keep initial/fallback values cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [initialPricing?.priceId]);

  return { pricing, offer };
}
