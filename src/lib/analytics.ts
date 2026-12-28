/**
 * Conversion & Funnel Analytics Helper (GA4 + Meta Pixel)
 * Fires only when VITE_GA4_MEASUREMENT_ID / VITE_META_PIXEL_ID are configured.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

export const GA4_ID = (import.meta.env.VITE_GA4_MEASUREMENT_ID as string | undefined)?.trim() || "";
export const META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID as string | undefined)?.trim() || "";

export function trackPageView(pagePath: string, pageTitle?: string): void {
  if (typeof window === "undefined") return;

  if (GA4_ID && typeof window.gtag === "function") {
    window.gtag("event", "page_view", {
      page_path: pagePath,
      page_title: pageTitle || document.title,
    });
  }

  if (META_PIXEL_ID && typeof window.fbq === "function") {
    window.fbq("track", "PageView");
  }
}

export function trackBookingButtonClick(locationLabel: string): void {
  if (typeof window === "undefined") return;

  if (GA4_ID && typeof window.gtag === "function") {
    window.gtag("event", "booking_button_click", {
      button_location: locationLabel,
      funnel: "online_coaching",
    });
  }

  if (META_PIXEL_ID && typeof window.fbq === "function") {
    window.fbq("trackCustom", "BookingButtonClick", {
      location: locationLabel,
      funnel: "online_coaching",
    });
  }
}

export function trackFormStart(funnelName = "online_coaching"): void {
  if (typeof window === "undefined") return;

  if (GA4_ID && typeof window.gtag === "function") {
    window.gtag("event", "form_start", { funnel: funnelName });
  }

  if (META_PIXEL_ID && typeof window.fbq === "function") {
    window.fbq("trackCustom", "FormStart", { funnel: funnelName });
  }
}

export function trackCompletedBooking(details?: { goal?: string; language?: string }): void {
  if (typeof window === "undefined") return;

  if (GA4_ID && typeof window.gtag === "function") {
    window.gtag("event", "completed_booking", {
      funnel: "online_coaching",
      goal: details?.goal,
      language: details?.language,
    });
  }

  if (META_PIXEL_ID && typeof window.fbq === "function") {
    window.fbq("track", "Schedule", {
      content_name: "Online Coaching Consultation",
      goal: details?.goal,
      language: details?.language,
    });
  }
}
