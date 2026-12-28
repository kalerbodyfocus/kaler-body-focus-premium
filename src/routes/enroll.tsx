import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Logo from "@/components/site/Logo";
import { getSiteSettings } from "@/lib/sanity";
import { resolveLiveCoachingPricing } from "@/lib/stripe-pricing";
import { useLiveCoachingOffer } from "@/lib/use-live-coaching-offer";
import { SITE_CONFIG } from "@/config/site-config";
import { trackBookingButtonClick, trackPageView } from "@/lib/analytics";
import gym from "@/assets/gym.jpg";

export const Route = createFileRoute("/enroll")({
  head: () => ({
    meta: [
      { title: "Founding Client Enrollment | Kaler Body Focus" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Secure 12-week online coaching enrollment with Coach Ranjit Singh — Kaler Body Focus.",
      },
    ],
  }),
  loader: async () => {
    const [pricing, settings] = await Promise.all([
      resolveLiveCoachingPricing(),
      getSiteSettings(),
    ]);
    return { pricing, settings };
  },
  component: EnrollPage,
});

const ENROLL_HIGHLIGHTS = [
  "12 weeks structured training built around your lifestyle & equipment",
  "Practical nutrition targets tailored for sustainable fat loss & strength",
  "ABC Trainerize Pro app login delivered automatically to your inbox",
  "Weekly progress check-ins, form reviews & 1-on-1 adjustments",
  "Direct WhatsApp coaching support in English, Punjabi & Hindi",
];

function EnrollPage() {
  const { pricing: initialPricing, settings } = Route.useLoaderData();
  const { pricing, offer } = useLiveCoachingOffer(initialPricing, {
    badge: settings?.onlineOfferBadge,
    title: settings?.onlineOfferTitle,
    durationLabel: settings?.onlineOfferDurationLabel,
    enrollHighlights: settings?.enrollHighlights,
  });

  const livePriceText = pricing.displayPrice;
  const offerBadge = offer.badge || settings?.onlineOfferBadge || "Founding Client Offer";
  const offerTitle = offer.title || settings?.onlineOfferTitle || "12-Week Online Coaching";
  const highlights =
    (offer.enrollHighlights && offer.enrollHighlights.length > 0
      ? offer.enrollHighlights
      : settings?.enrollHighlights) || ENROLL_HIGHLIGHTS;

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const isScrolled = window.scrollY > 30;
      setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    trackPageView("/enroll");
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("cancelled") === "1") {
        setCancelled(true);
        window.history.replaceState({}, "", "/enroll");
      }
    }
  }, []);

  function handleCheckout() {
    if (loading) return;

    setLoading(true);
    setErrorMsg(null);
    trackBookingButtonClick("enroll_stripe_pay");

    const stripeUrl =
      (import.meta.env.VITE_STRIPE_COACHING_LINK as string | undefined)?.trim() ||
      "https://buy.stripe.com/4gMfZj1kPfY0aFP45N18c0b";

    window.location.assign(stripeUrl);
  }

  return (
    <main className="relative min-h-[100dvh] bg-ink text-foreground flex flex-col justify-between overflow-x-clip isolate">
      {/* Blurred Luxury Coaching Studio Background (Matched to Online Coaching) */}
      <div aria-hidden="true" className="fixed inset-0 -z-20 overflow-hidden pointer-events-none">
        <img
          src={settings?.onlineLandingImage || gym}
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-center scale-110 blur-[14px] brightness-[0.38] contrast-110"
        />
      </div>
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-gradient-to-b from-ink/75 via-ink/55 to-ink/95"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 24%, rgba(212, 175, 55, 0.10) 0%, transparent 58%)",
        }}
      />

      {/* Homepage-Matched Fixed Frosted-Blur Navbar */}
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled
            ? "py-2.5 sm:py-3 bg-background/80 backdrop-blur-xl border-b border-white/5"
            : "py-3.5 sm:py-5 bg-background/60 backdrop-blur-xl border-b border-white/5"
        }`}
      >
        <div className="container-px flex items-center justify-between gap-4">
          <Link to="/online-coaching" aria-label="Kaler Body Focus" className="flex items-center shrink-0">
            <Logo variant="nav" scrolled={scrolled} />
          </Link>
        </div>
      </motion.header>

      {/* Main Obsidian Enrollment Card */}
      <section className="relative z-10 pt-24 pb-8 sm:pt-28 sm:pb-12 md:pt-32 md:pb-16 flex-1 flex items-center">
        <div className="container-px max-w-xl mx-auto w-full min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-2xl sm:rounded-3xl bg-[#0B0B0E]/85 backdrop-blur-xl border border-white/[0.1] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.92)] overflow-hidden"
          >
            {/* Razor-thin champagne-gold specular top hairline */}
            <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/60 to-transparent" />

            <div className="p-5 sm:p-8 md:p-9 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 border border-gold/25 text-[10px] sm:text-[11px] uppercase tracking-widest text-gold font-semibold">
                  <Sparkles className="w-3 h-3 shrink-0" /> {offerBadge}
                </span>
                <span className="text-[11px] sm:text-xs text-muted-foreground">
                  Secure Online Enrollment
                </span>
              </div>

              <h1 className="mt-4 font-display font-black text-[1.65rem] leading-[1.15] sm:text-3xl tracking-tight">
                {offerTitle}
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-foreground/70 leading-relaxed">
                Complete your enrollment below to lock in your spot with Coach Ranjit Singh and
                activate your automatic Trainerize onboarding.
              </p>

              {/* Price Box */}
              <div className="mt-6 rounded-2xl bg-white/[0.025] border border-white/[0.07] p-4 sm:p-5 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">
                    Total Investment
                  </div>
                  <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                    <span className="font-display font-black text-3xl sm:text-4xl text-gold-gradient">
                      {livePriceText}
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {offer.durationLabel || "in full"} · 12 weeks
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-emerald-400/90 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                  No Hidden Fees
                </span>
              </div>

              {/* Checklist */}
              <ul className="mt-6 space-y-2.5 text-xs sm:text-sm text-foreground/85">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {cancelled && (
                <div className="mt-5 rounded-xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-xs text-amber-200">
                  Checkout was cancelled — no payment was taken. You can continue below whenever
                  you&apos;re ready.
                </div>
              )}

              {errorMsg && (
                <div className="mt-5 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              {/* Direct One-Click Secure Checkout */}
              <div className="mt-7">
                <motion.button
                  type="button"
                  onClick={handleCheckout}
                  disabled={loading}
                  whileTap={{ scale: 0.985 }}
                  className="btn-gold btn-gold-hover w-full cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Opening Secure Stripe Checkout...
                    </>
                  ) : (
                    <>
                      Pay {livePriceText} Securely Now <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-gold" /> Powered by Stripe
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-gold" /> Card · Apple Pay · Google Pay
                </span>
              </div>

              <p className="mt-3 text-center text-[11px] text-muted-foreground/90 leading-relaxed">
                Full {livePriceText} refund available before your plan is delivered. By enrolling
                you agree to our{" "}
                <Link to="/refund-policy" className="text-gold hover:underline">
                  Refund Policy
                </Link>
                ,{" "}
                <Link to="/terms" className="text-gold hover:underline">
                  Terms
                </Link>{" "}
                &amp;{" "}
                <Link to="/terms" hash="health-disclaimer" className="text-gold hover:underline">
                  Health Disclaimer
                </Link>
                .
              </p>
            </div>
          </motion.div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground px-1">
            <Link
              to="/online-coaching"
              className="inline-flex items-center gap-1.5 hover:text-gold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Consultation Page
            </Link>
            <a
              href={SITE_CONFIG.whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gold transition-colors"
            >
              Questions? Message Ranjit
            </a>
          </div>
        </div>
      </section>

      <footer className="relative z-10 py-6 border-t border-white/[0.06] bg-[#070709]/60 backdrop-blur-md text-center text-[11px] text-muted-foreground">
        <div className="container-px max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-5">
          <span>© {new Date().getFullYear()} Kaler Body Focus · Christchurch, New Zealand</span>
          <Link to="/privacy-policy" className="hover:text-gold transition-colors">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-gold transition-colors">
            Terms &amp; Health Disclaimer
          </Link>
          <Link to="/refund-policy" className="hover:text-gold transition-colors">
            Refund Policy
          </Link>
        </div>
      </footer>
    </main>
  );
}
