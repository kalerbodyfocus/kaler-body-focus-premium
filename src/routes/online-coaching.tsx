import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Check,
  Clock,
  Dumbbell,
  ExternalLink,
  Instagram,
  Mail,
  MessageCircle,
  Smartphone,
  Star,
  Target,
  Video,
} from "lucide-react";
import Logo from "@/components/site/Logo";
import { ScrollProgress, FloatingActions } from "@/components/site/Floating";
import { OnlineCoachingBooking } from "@/components/site/OnlineCoachingBooking";
import { Reviews } from "@/components/site/Sections";
import { getSanityContent } from "@/lib/sanity";
import { useLiveCoachingOffer } from "@/lib/use-live-coaching-offer";
import { SITE_CONFIG } from "@/config/site-config";
import { trackPageView, trackBookingButtonClick } from "@/lib/analytics";
import founder from "@/assets/founder.jpg";
import gym from "@/assets/gym.jpg";
import ogImage from "@/assets/logo-full.png";

export const Route = createFileRoute("/online-coaching")({
  head: () => ({
    meta: [
      { title: "Online Coaching | Lose Fat & Get Stronger | Kaler Body Focus" },
      {
        name: "description",
        content:
          "12-week online personal training & nutrition coaching with Ranjit Singh (English, Punjabi & Hindi). Founding offer NZ$350. Book your free 30-minute consultation.",
      },
      {
        property: "og:title",
        content: "Lose fat. Get stronger. Without living in the gym. | Kaler Body Focus",
      },
      {
        property: "og:description",
        content:
          "12-week online coaching for busy people in NZ and worldwide. Support in English, Punjabi & Hindi. Book your free 30-minute Google Meet consultation.",
      },
      { property: "og:image", content: ogImage },
    ],
    links: [{ rel: "canonical", href: "/online-coaching" }],
  }),
  loader: async () => {
    return getSanityContent();
  },
  component: OnlineCoachingPage,
});

const CLIENT_RESULT_META: Record<string, { statSuffix?: string; note: string }> = {
  "jobanpreet singh": {
    statSuffix: "in 6 months",
    note: "Sustainable nutrition & structured training around work",
  },
  "ranjit gill": {
    note: "Structured muscle building & homemade nutrition",
  },
  "ranjit singh gill": {
    note: "Structured muscle building & homemade nutrition",
  },
  simar: {
    statSuffix: "in 16 weeks",
    note: "Structured progressive lifting & surplus nutrition",
  },
};

const CLIENT_RESULTS = [
  {
    name: "Jobanpreet Singh",
    stat: "-16kg in 6 months",
    tag: "Fat Loss & Strength",
    note: "Sustainable nutrition & structured training around work",
  },
  {
    name: "Ranjit Gill",
    stat: "+7 kg",
    tag: "Muscle Gain",
    note: "Structured muscle building & homemade nutrition",
  },
  {
    name: "Simar",
    stat: "+9kg in 16 weeks",
    tag: "Muscle Gain",
    note: "Structured progressive lifting & surplus nutrition",
  },
];

const INCLUSIONS = [
  {
    icon: Dumbbell,
    title: "Customised Trainerize Programme",
    desc: "Tailored workouts delivered right inside the Trainerize app around your gym or home equipment.",
  },
  {
    icon: Activity,
    title: "Practical Nutrition Guidance",
    desc: "Realistic eating targets that fit your family meals and culture—no crash diets or starvation.",
  },
  {
    icon: Clock,
    title: "Weekly Check-Ins",
    desc: "Consistent weekly reviews to track progress, solve plateaus, and keep momentum high.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Support",
    desc: "Direct guidance and accountability in English, Punjabi, or Hindi whenever questions come up.",
  },
  {
    icon: Video,
    title: "Video Exercise & Technique Reviews",
    desc: "Clear exercise demos plus form feedback so you lift safely and progress faster.",
  },
  {
    icon: Target,
    title: "Goal Tracking & Adjustments",
    desc: "Continuous tweaks to weights, reps, and calories as your body adapts over the 12 weeks.",
  },
];

const EASE_LUXURY: [number, number, number, number] = [0.16, 1, 0.3, 1];

function OnlineCoachingPage() {
  const {
    settings,
    transformations,
    googleReviews,
    googleRating,
    googleReviewCount,
    coachingPricing,
  } = Route.useLoaderData();
  const [scrolled, setScrolled] = useState(false);

  const { pricing, offer } = useLiveCoachingOffer(coachingPricing, {
    badge: settings?.onlineOfferBadge,
    title: settings?.onlineOfferTitle,
    durationLabel: settings?.onlineOfferDurationLabel,
    description: settings?.onlineOfferDescription,
    highlights: settings?.onlineOfferHighlights,
  });

  const livePriceText = pricing.displayPrice;
  const offerBadgeText = offer.badge || settings?.onlineOfferBadge || "Founding Offer · First 5 Clients";
  const offerTitleText = offer.title || settings?.onlineOfferTitle || "12-Week Online Coaching";
  const offerDurationText = offer.durationLabel || settings?.onlineOfferDurationLabel || "in full";
  const offerDescriptionText =
    offer.description ||
    settings?.onlineOfferDescription ||
    "Special founding rate for my first 5 founding online clients, then the price increases.";
  const offerHighlightsList =
    (offer.highlights && offer.highlights.length > 0 ? offer.highlights : settings?.onlineOfferHighlights) || [
      "Full 12 weeks structured coaching",
      "English, Punjabi & Hindi support",
      "Start with a free 30-min video call",
    ];
  const heroCtaText = settings?.onlineLandingHeroCta || "Book My Free Online Consultation";
  const badge1Text = settings?.onlineLandingBadge1 || "REPs Registered";
  const badge2Text = settings?.onlineLandingBadge2 || "6+ years coaching";
  const badge3Text = settings?.onlineLandingBadge3 || "500+ sessions delivered";
  const coachTags =
    settings?.aboutTags && settings.aboutTags.length > 0
      ? [badge1Text, ...settings.aboutTags.filter((t) => t !== badge1Text)]
      : [badge1Text, "No shortcuts", "No crash diets", "No generic programmes"];

  const ratingDisplay =
    typeof googleRating === "number" && googleRating > 0 ? googleRating.toFixed(1) : "5.0";
  const ratingCountText =
    typeof googleReviewCount === "number" && googleReviewCount > 0
      ? ` (${googleReviewCount})`
      : "";
  const photoTransformations = (transformations || [])
    .filter((item) => item.beforeImage || item.afterImage)
    .slice(0, 3);

  const displayedResults =
    photoTransformations.length > 0
      ? photoTransformations.map((item) => {
          const clientKey = (item.clientName || "").trim().toLowerCase();
          const meta = CLIENT_RESULT_META[clientKey];
          const rawValue = (item.value || "").trim();
          const baseValue =
            clientKey === "simar" ? rawValue.replace(/\b6\s*weeks\b/gi, "16 weeks") : rawValue;
          const hasTimeframe = /\b(week|weeks|wk|wks|month|months|mo|year|years)\b/i.test(
            baseValue,
          );
          const stat =
            !hasTimeframe && meta?.statSuffix && baseValue
              ? `${baseValue} ${meta.statSuffix}`
              : baseValue;
          return {
            name: item.clientName || "Coaching Client",
            stat,
            tag: item.tag || "Client Transformation",
            note: (item.text || "").trim() || meta?.note || "Custom training & nutrition coaching",
          };
        })
      : CLIENT_RESULTS;

  useEffect(() => {
    trackPageView("/online-coaching", "Online Coaching | Kaler Body Focus");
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

  const scrollToBooking = (sourceLabel: string) => {
    trackBookingButtonClick(sourceLabel);
    const el = document.getElementById("book-consultation");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const trainerizeLoginUrl =
    (import.meta.env.VITE_TRAINERIZE_LOGIN_URL as string | undefined)?.trim() ||
    "https://my.trainerize.com";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <ScrollProgress />

      {/* Homepage-Matched Scroll-Blur Header */}
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: EASE_LUXURY }}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled
            ? "py-2.5 sm:py-3 bg-background/80 backdrop-blur-xl border-b border-white/5"
            : "py-3.5 sm:py-5 bg-transparent"
        }`}
      >
        <div className="container-px flex items-center justify-between gap-4">
          <Link to="/" aria-label="Back to Kaler Body Focus Homepage" className="flex items-center shrink-0">
            <Logo variant="nav" scrolled={scrolled} />
          </Link>

          <motion.a
            href="#book-consultation"
            whileTap={{ scale: 0.985 }}
            onClick={(e) => {
              e.preventDefault();
              scrollToBooking("header");
            }}
            className="hidden md:inline-flex btn-gold btn-gold-hover text-sm !py-2.5 !px-5 whitespace-nowrap cursor-pointer"
          >
            {heroCtaText}
          </motion.a>
        </div>
      </motion.header>

      {/* Full-Bleed Luxury Gym Hero (Matched to Homepage Style, Distinct Scene) */}
      <section className="relative min-h-0 md:min-h-[90svh] flex items-start md:items-end pt-24 pb-10 sm:pt-28 sm:pb-14 md:pt-32 md:pb-20 overflow-hidden isolate border-b border-white/[0.06]">
        <motion.div
          initial={{ scale: 1.04, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: EASE_LUXURY }}
          className="absolute inset-0 -z-20"
        >
          <img
            src={settings?.onlineLandingImage || gym}
            alt="Luxury strength coaching studio background"
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/80 to-ink/45 md:via-ink/70 md:to-ink/25 pointer-events-none" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/92 via-ink/70 to-ink/45 md:from-ink/88 md:via-ink/45 md:to-ink/20 pointer-events-none" />

        <div className="container-px max-w-5xl mx-auto w-full">
          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
            }}
            className="max-w-3xl"
          >
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 12 },
                show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_LUXURY } },
              }}
              className="text-center sm:text-left"
            >
              <span className="eyebrow inline-flex items-center gap-2 text-[10px] sm:text-xs tracking-[0.18em]">
                <span className="w-5 h-px bg-gold hidden sm:inline-block" />
                {settings?.onlineLandingEyebrow || "12-Week Online Coaching · NZ & Worldwide"}
              </span>

              <h1 className="mt-3 sm:mt-4 font-display font-black text-[clamp(1.95rem,7vw,4.35rem)] leading-[1.02] tracking-tight">
                {settings?.onlineLandingHeadline1 || "Lose fat."}{" "}
                <span className="text-gold-gradient italic">
                  {settings?.onlineLandingHeadlineAccent || "Get stronger."}
                </span>{" "}
                {settings?.onlineLandingHeadline2 || "Without living in the gym."}
              </h1>

              <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-foreground/75 max-w-2xl leading-relaxed">
                {settings?.onlineLandingSubtitle ||
                  "Personalised training & practical nutrition for busy people in New Zealand and overseas — coached in English, Punjabi & Hindi."}
              </p>
            </motion.div>

            {/* Refined Obsidian Proof Pill — zero loud gold box border */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 14 },
                show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_LUXURY } },
              }}
              className="mt-4 sm:mt-6 relative rounded-2xl bg-[#0B0B0E]/95 border border-white/[0.08] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)] overflow-hidden max-w-xl"
            >
              <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/45 to-transparent" />
              <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-widest text-gold font-semibold">
                    {settings?.onlineLandingHeroStatTag || "Featured Client Result"}
                  </div>
                  <div className="font-display font-bold text-base sm:text-lg text-white mt-0.5 truncate">
                    {settings?.onlineLandingHeroStatName || "Jobanpreet Singh"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Individual results vary</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="px-3.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] font-display font-black text-base sm:text-xl text-gold-gradient">
                    {settings?.onlineLandingHeroStatValue || "-16kg in 6 months"}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Primary CTA */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 14 },
                show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_LUXURY } },
              }}
              className="mt-5 sm:mt-7 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5"
            >
              <motion.a
                href="#book-consultation"
                whileTap={{ scale: 0.985 }}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToBooking("hero");
                }}
                className="btn-gold btn-gold-hover w-full sm:w-auto cursor-pointer"
              >
                {heroCtaText} <ArrowRight className="w-4 h-4" />
              </motion.a>
              <span className="text-xs text-muted-foreground text-center sm:text-left">
                Free 30-min Google Meet · {offerBadgeText} ({livePriceText})
              </span>
            </motion.div>

            {/* Compact Trust Line */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 10 },
                show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_LUXURY } },
              }}
              className="mt-6 pt-5 border-t border-white/[0.07] flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-xs sm:text-sm text-foreground/80"
            >
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Check className="w-4 h-4 text-gold" /> {badge1Text}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Check className="w-4 h-4 text-gold" /> {badge2Text}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Check className="w-4 h-4 text-gold" /> {badge3Text}
              </span>
              <a
                href="#reviews"
                className="inline-flex items-center gap-1.5 font-semibold hover:text-gold transition-colors"
              >
                <Star className="w-4 h-4 fill-gold text-gold" /> {ratingDisplay} Google reviews
                {ratingCountText}
              </a>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Client Proof Strip (All 3 Results Near Top) */}
      <section className="py-12 md:py-18 bg-surface/30 border-b border-white/[0.06]">
        <div className="container-px max-w-5xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
            <div>
              <span className="eyebrow">Proven Client Transformations</span>
              <h2 className="mt-2 font-display font-black text-2xl sm:text-4xl">
                Real People. <span className="text-gold-gradient">Real Online Results.</span>
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">Individual results vary</span>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {displayedResults.map((item, idx) => (
              <motion.div
                key={`${item.name}-${idx}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_LUXURY }}
                className="relative rounded-2xl bg-[#0B0B0E]/95 border border-white/[0.07] hover:border-white/20 hover:-translate-y-0.5 transition-all duration-300 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)] overflow-hidden min-w-0"
              >
                <div className="h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div className="p-5 sm:p-6">
                  <div className="text-[11px] uppercase tracking-widest text-gold font-semibold">
                    {item.tag}
                  </div>
                  <div className="mt-2 font-display font-black text-2xl text-white">{item.stat}</div>
                  <div className="mt-1 font-semibold text-sm text-gold-soft">{item.name}</div>
                  <p className="mt-2 text-xs text-foreground/70 leading-relaxed">{item.note}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <p className="mt-4 text-[11px] text-muted-foreground text-center sm:text-left">
            * Individual results vary depending on starting point, nutrition adherence, and training
            consistency.
          </p>

          {photoTransformations.length > 0 && (
            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {photoTransformations.map((item, idx) => (
                <div
                  key={`${item.clientName || idx}`}
                  className="group relative rounded-2xl overflow-hidden bg-[#0B0B0E]/95 border border-white/[0.08] min-h-[290px]"
                >
                  {item.beforeImage && item.afterImage ? (
                    <div className="absolute inset-0 grid grid-cols-2">
                      <div className="relative border-r border-white/10 overflow-hidden">
                        <img
                          src={item.beforeImage}
                          alt={`${item.clientName || "Client"} before`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 text-[10px] font-semibold uppercase tracking-wider text-white">
                          Before
                        </span>
                      </div>
                      <div className="relative overflow-hidden">
                        <img
                          src={item.afterImage}
                          alt={`${item.clientName || "Client"} after`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-gold/90 text-[10px] font-bold uppercase tracking-wider text-black">
                          After
                        </span>
                      </div>
                    </div>
                  ) : (
                    <img
                      src={item.beforeImage || item.afterImage}
                      alt={item.text || "Client transformation"}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-ink via-ink/90 to-transparent">
                    <div className="text-[10px] uppercase tracking-widest text-gold font-bold">
                      {item.tag}
                    </div>
                    <div className="font-display font-bold text-lg text-white">{item.value}</div>
                    {item.text && (
                      <div className="text-[11px] text-foreground/75 mt-0.5 line-clamp-2">
                        {item.text}
                      </div>
                    )}
                    {item.clientName && (
                      <div className="text-xs text-foreground/80 mt-0.5 font-medium">
                        {item.clientName}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Compact Meet Your Coach Bio & Photo */}
      <section className="py-10 md:py-16 border-b border-white/[0.06]">
        <div className="container-px max-w-5xl mx-auto">
          <div className="rounded-3xl bg-[#0B0B0E]/95 border border-white/[0.08] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)] overflow-hidden p-5 sm:p-8">
            <div className="grid sm:grid-cols-[200px_1fr] md:grid-cols-[220px_1fr] gap-6 sm:gap-8 items-center">
              <div className="relative overflow-hidden rounded-2xl border border-gold/25 max-w-[220px] mx-auto sm:mx-0 w-full">
                <img
                  src={settings?.aboutImage || founder}
                  alt="Ranjit Singh — Founder of Kaler Body Focus"
                  loading="lazy"
                  className="w-full aspect-[4/5] object-cover object-center"
                />
              </div>
              <div className="min-w-0">
                <span className="eyebrow">Meet Your Coach</span>
                <h2 className="mt-2 font-display font-black text-2xl sm:text-3xl leading-tight">
                  {settings?.aboutTitle || "Ranjit Singh."}{" "}
                  <span className="text-gold-gradient">
                    {settings?.aboutSubtitle || "Built to coach."}
                  </span>
                </h2>
                <p className="mt-3 text-xs sm:text-sm text-foreground/75 leading-relaxed">
                  {settings?.aboutParagraph1 ||
                    "I'm Ranjit Singh, founder of Kaler Body Focus and a personal trainer based in Christchurch, New Zealand. I work with busy professionals, parents and everyday people who are tired of programmes that don't deliver lasting results. My coaching combines evidence-based training, practical nutrition, accountability and personalised support to build stronger bodies, healthier lifestyles and long-term confidence."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {coachTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full border border-gold/30 bg-gold/5 text-[11px] font-medium text-gold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12-Week Founding Offer & Inclusions */}
      <section className="py-14 md:py-22 border-b border-white/[0.06]">
        <div className="container-px max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-[1.08fr_1.42fr] gap-8 items-start">
            {/* Obsidian Founding Offer Card with Hairline Specular Top Accent */}
            <div className="relative rounded-3xl bg-[#0B0B0E]/95 border border-white/[0.08] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] overflow-hidden min-w-0">
              <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/55 to-transparent" />
              <div className="p-6 sm:p-8">
                <span className="inline-block px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] uppercase tracking-widest text-gold font-semibold">
                  {offerBadgeText}
                </span>
                <h2 className="mt-4 font-display font-black text-2xl sm:text-3xl">
                  {offerTitleText}
                </h2>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-display font-black text-4xl sm:text-5xl text-gold-gradient">
                    {livePriceText}
                  </span>
                  <span className="text-sm text-muted-foreground">{offerDurationText}</span>
                </div>
                <p className="mt-3 text-xs sm:text-sm text-foreground/75 leading-relaxed">
                  {offerDescriptionText}
                </p>

                <div className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 text-xs sm:text-sm text-foreground/85">
                  {offerHighlightsList.map((bullet) => (
                    <div key={bullet} className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-gold shrink-0" /> {bullet}
                    </div>
                  ))}
                </div>

                <motion.a
                  href="#book-consultation"
                  whileTap={{ scale: 0.985 }}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToBooking("offer_card");
                  }}
                  className="btn-gold btn-gold-hover w-full mt-6 cursor-pointer"
                >
                  {heroCtaText} <ArrowRight className="w-4 h-4" />
                </motion.a>
              </div>
            </div>

            {/* What's Included Grid */}
            <div className="min-w-0">
              <span className="eyebrow">What&apos;s Included</span>
              <h3 className="mt-2 font-display font-black text-2xl sm:text-3xl">
                {settings?.onlineLandingInclusionsTitle ||
                  "Everything you need to stay consistent and get results."}
              </h3>
              <div className="mt-6 grid sm:grid-cols-2 gap-3.5">
                {INCLUSIONS.map((inc, idx) => (
                  <motion.div
                    key={inc.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.04, ease: EASE_LUXURY }}
                    className="rounded-2xl bg-[#0B0B0E]/90 border border-white/[0.07] hover:border-white/20 hover:-translate-y-0.5 transition-all duration-300 p-4 sm:p-5 min-w-0"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] grid place-items-center mb-3">
                      <inc.icon className="w-4 h-4 text-gold" />
                    </div>
                    <h4 className="font-display font-bold text-sm sm:text-base">{inc.title}</h4>
                    <p className="mt-1.5 text-xs text-foreground/70 leading-relaxed">{inc.desc}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Step Native Luxury Qualification + Dual-Timezone Booking */}
      <OnlineCoachingBooking coachingPriceDisplay={livePriceText} />

      {/* Live Verified Google Reviews on Landing Page */}
      <div className="border-t border-white/[0.06] bg-surface/20">
        <Reviews
          settings={settings}
          googleReviews={googleReviews}
          googleRating={googleRating}
          googleReviewCount={googleReviewCount}
        />
      </div>

      {/* Existing Client App Portal */}
      <section className="py-12 md:py-16 bg-surface/30 border-y border-white/[0.06]">
        <div className="container-px max-w-2xl mx-auto">
          <div className="rounded-2xl bg-[#0B0B0E]/95 border border-white/[0.07] hover:border-white/15 transition-colors p-6 sm:p-8 text-center min-w-0">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-gold font-semibold">
              <Smartphone className="w-4 h-4" /> Existing Client Portal
            </div>
            <h3 className="mt-2 font-display font-bold text-xl sm:text-2xl">
              {settings?.onlineLandingPortalTitle || "ABC Trainerize Client Access"}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-foreground/70 leading-relaxed max-w-md mx-auto">
              {settings?.onlineLandingPortalDescription ||
                "Already an enrolled coaching client? Sign in below to access your custom training plan, nutrition targets, and weekly check-ins."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href={trainerizeLoginUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost btn-ghost-hover text-xs !py-2.5 !px-4"
              >
                Trainerize Client Login <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://apps.apple.com/app/abc-trainerize/id1032578428"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-full border border-white/10 text-xs hover:border-gold hover:text-gold transition-colors"
              >
                iOS App
              </a>
              <a
                href="https://play.google.com/store/apps/details?id=com.trainerize.trainerize"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-full border border-white/10 text-xs hover:border-gold hover:text-gold transition-colors"
              >
                Android App
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="py-10 pb-24 md:pb-12 border-t border-white/[0.07]">
        <div className="container-px max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>
            © {new Date().getFullYear()} Kaler Body Focus · Christchurch, New Zealand ·{" "}
            <Link to="/" className="text-gold hover:underline">
              In-Person Christchurch Website
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-5">
            <Link to="/privacy-policy" className="hover:text-gold transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-gold transition-colors">
              Terms
            </Link>
            <Link to="/refund-policy" className="hover:text-gold transition-colors">
              Refund Policy
            </Link>
            <Link to="/terms" hash="health-disclaimer" className="hover:text-gold transition-colors">
              Health Disclaimer
            </Link>
            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="hover:text-gold transition-colors"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              aria-label="Email"
              className="hover:text-gold transition-colors"
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>
        </div>
      </footer>

      <FloatingActions />

      {/* Mobile Sticky Booking Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-ink via-ink/95 to-transparent">
        <motion.a
          href="#book-consultation"
          whileTap={{ scale: 0.985 }}
          onClick={(e) => {
            e.preventDefault();
            scrollToBooking("mobile_sticky");
          }}
          className="btn-gold btn-gold-hover w-full !py-3 text-sm cursor-pointer"
        >
          {heroCtaText}
        </motion.a>
      </div>
    </main>
  );
}
