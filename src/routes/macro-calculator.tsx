import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/site/Logo";
import { FloatingActions, ScrollProgress } from "@/components/site/Floating";
import { MacroCalculator } from "@/components/site/MacroCalculator";
import { resolveLiveCoachingPricing } from "@/lib/stripe-pricing";
import { useLiveCoachingOffer } from "@/lib/use-live-coaching-offer";
import { getSiteSettings } from "@/lib/sanity";
import { trackPageView } from "@/lib/analytics";
import ogImage from "@/assets/logo-full.png";

export const Route = createFileRoute("/macro-calculator")({
  head: () => ({
    meta: [
      { title: "Free Roti Plate Macro Calculator | Kaler Body Focus" },
      {
        name: "description",
        content:
          "Free daily macro calculator from Kaler Body Focus. Estimate your daily calories, protein, carbohydrates and fat from your body, activity, training and goal.",
      },
      { property: "og:title", content: "Free Roti Plate Macro Calculator | Kaler Body Focus" },
      {
        property: "og:description",
        content:
          "Evidence-based estimate of your daily calories, protein, carbohydrates and fat — personalised to your body, activity and goal.",
      },
      { property: "og:image", content: ogImage },
    ],
    links: [{ rel: "canonical", href: "/macro-calculator" }],
  }),
  loader: async () => {
    const [settings, pricing] = await Promise.all([
      getSiteSettings(),
      resolveLiveCoachingPricing(),
    ]);
    return { settings, pricing };
  },
  component: MacroCalculatorPage,
});

function MacroCalculatorPage() {
  const { settings, pricing: initialPricing } = Route.useLoaderData();
  const { pricing } = useLiveCoachingOffer(initialPricing);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    trackPageView("/macro-calculator", "Free Roti Plate Macro Calculator | Kaler Body Focus");
  }, []);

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

  return (
    <main className="min-h-[100dvh] bg-background text-foreground flex flex-col justify-between overflow-x-clip">
      <ScrollProgress />

      {/* Homepage-Matched Scroll-Blur Header */}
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
          <Link to="/" aria-label="Back to Kaler Body Focus Homepage" className="flex items-center shrink-0">
            <Logo variant="nav" scrolled={scrolled} />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-gold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
            <Link
              to="/online-coaching"
              className="btn-gold btn-gold-hover text-xs sm:text-sm !py-2 !px-4 whitespace-nowrap"
            >
              Online Coaching
            </Link>
          </div>
        </div>
      </motion.header>

      <div className="pt-20 sm:pt-24 flex-1">
        <MacroCalculator standalone coachingPriceDisplay={pricing.displayPrice} />
      </div>

      <footer className="py-8 border-t border-white/[0.06] text-center text-xs text-muted-foreground">
        <div className="container-px max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-5">
          <span>© {new Date().getFullYear()} Kaler Body Focus · Christchurch, New Zealand</span>
          <Link to="/" className="hover:text-gold transition-colors">
            Home
          </Link>
          <Link to="/online-coaching" className="hover:text-gold transition-colors">
            Online Coaching
          </Link>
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

      <FloatingActions settings={settings} />
    </main>
  );
}
