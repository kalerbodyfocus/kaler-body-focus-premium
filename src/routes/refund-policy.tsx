import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { LegalLayout } from "@/components/site/LegalLayout";
import { resolveLiveCoachingPricing } from "@/lib/stripe-pricing";
import { useLiveCoachingOffer } from "@/lib/use-live-coaching-offer";
import { SITE_CONFIG } from "@/config/site-config";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({
    meta: [
      { title: "Refund Policy — Online Coaching | Kaler Body Focus" },
      {
        name: "description",
        content:
          "Clear refund, pause, and rescheduling policy for Kaler Body Focus 12-Week Online Coaching.",
      },
    ],
    links: [{ rel: "canonical", href: "/refund-policy" }],
  }),
  loader: async () => resolveLiveCoachingPricing(),
  component: RefundPolicyPage,
});

function buildRefundTerms(livePriceText: string) {
  return [
    {
      title: "Consultation",
      detail: "Give 4+ hours’ notice to cancel or reschedule.",
    },
    {
      title: "Full refund",
      detail: `${livePriceText} is refundable before your plan is delivered and coaching starts.`,
    },
    {
      title: "After that",
      detail:
        "No change-of-mind refunds, including for missed check-ins, not following the plan or no contact.",
    },
    {
      title: "Illness / injury",
      detail: "Pause up to 4 weeks, or credit toward a restart within 6 months.",
    },
    {
      title: "If we cancel",
      detail: "If we can’t reschedule, we refund the unused portion.",
    },
    {
      title: "Your rights",
      detail:
        "This policy doesn’t limit your rights under NZ consumer law, including the Consumer Guarantees Act.",
    },
  ];
}

function RefundPolicyPage() {
  const initialPricing = Route.useLoaderData();
  const { pricing } = useLiveCoachingOffer(initialPricing);
  const livePriceText = pricing.displayPrice;

  return (
    <LegalLayout eyebrow="Transparent Terms" title="Refund Policy — Online Coaching">
      <p className="text-foreground/75">
        We keep our 12-Week Online Coaching ({livePriceText}) terms simple, fair, and transparent:
      </p>

      <ul className="space-y-4">
        {buildRefundTerms(livePriceText).map((item) => (
          <li
            key={item.title}
            className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 sm:p-5 flex items-start gap-3"
          >
            <Check className="w-4 h-4 text-gold shrink-0 mt-1" />
            <div>
              <span className="font-semibold text-white">{item.title}: </span>
              <span className="text-foreground/80">{item.detail}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-2 pt-2">
        <h2 className="font-display font-bold text-lg text-white">
          How to Request a Refund, Pause, or Reschedule
        </h2>
        <p className="text-foreground/75">
          Email{" "}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="text-gold hover:underline">
            {SITE_CONFIG.contactEmail}
          </a>{" "}
          or message Coach Ranjit directly on{" "}
          <a
            href={SITE_CONFIG.whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold hover:underline"
          >
            WhatsApp (+64 22 074 9673)
          </a>
          . For free consultation time changes, you can also use the personal reschedule link in
          your email or WhatsApp confirmation.
        </p>
      </div>
    </LegalLayout>
  );
}
