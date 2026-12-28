import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout } from "@/components/site/LegalLayout";
import { resolveLiveCoachingPricing } from "@/lib/stripe-pricing";
import { useLiveCoachingOffer } from "@/lib/use-live-coaching-offer";
import { SITE_CONFIG } from "@/config/site-config";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions | Kaler Body Focus" },
      {
        name: "description",
        content:
          "Terms of service, consultation scheduling guidelines, and health disclaimer for Kaler Body Focus.",
      },
    ],
    links: [{ rel: "canonical", href: "/terms" }],
  }),
  loader: async () => resolveLiveCoachingPricing(),
  component: TermsPage,
});

function TermsPage() {
  const initialPricing = Route.useLoaderData();
  const { pricing } = useLiveCoachingOffer(initialPricing);
  const livePriceText = pricing.displayPrice;

  return (
    <LegalLayout eyebrow="Service Agreement" title="Terms & Conditions">
      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          1. Coaching Services
        </h2>
        <p>
          Kaler Body Focus provides 1-on-1 personal training in Christchurch, New Zealand and
          structured 12-week online fitness and nutrition coaching worldwide. Services begin once
          your consultation/intake is completed and your coaching programme is delivered via ABC
          Trainerize or in person.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          2. Consultations &amp; Rescheduling
        </h2>
        <p>
          Free 30-minute strategy consultations are conducted via Google Meet. Please give at least{" "}
          <strong>4+ hours&apos; notice</strong> to cancel or reschedule using your personal link in
          your confirmation email or WhatsApp message so another client can take that time.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          3. Payments &amp; Refunds
        </h2>
        <p>
          Online Coaching pricing is currently <strong>{livePriceText} in full</strong> for 12
          weeks, processed securely via Stripe. Full eligibility rules for refunds, pauses, and
          credits are detailed in our{" "}
          <Link to="/refund-policy" className="text-gold hover:underline font-medium">
            Refund Policy
          </Link>
          .
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          4. Client Responsibilities &amp; Programme Use
        </h2>
        <p>
          All customised workouts, nutrition targets, and instructional materials provided are for
          your personal use only and may not be resold, redistributed, or shared publicly. You agree
          to provide accurate health and injury history and train safely within your capabilities.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          5. Governing Law &amp; Contact
        </h2>
        <p>
          These terms are governed by the laws of New Zealand, including your statutory rights
          under the Consumer Guarantees Act 1993 where applicable. Questions? Email{" "}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="text-gold hover:underline">
            {SITE_CONFIG.contactEmail}
          </a>
          .
        </p>
      </div>
    </LegalLayout>
  );
}
