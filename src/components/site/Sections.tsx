import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef, ElementType } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Dumbbell,
  Heart,
  Instagram,
  Facebook,
  Mail,
  MapPin,
  MessageCircle,
  Trophy,
  Target,
  Brain,
  Activity,
  Apple,
  Shield,
  Clock,
  Star,
  Quote,
  X,
} from "lucide-react";
import { Reveal, Counter } from "./Reveal";
import { WHATSAPP, CONTACT_EMAIL, FACEBOOK_URL, INSTAGRAM_URL } from "./Floating";
import Logo from "./Logo";
import { SITE_CONFIG } from "@/config/site-config";
import { SiteSettings, TestimonialItem, TransformationItem, GoogleReview } from "@/lib/sanity";
import { scrollToSection } from "@/lib/scroll";
import hero from "@/assets/hero.jpg";
import founder from "@/assets/founder.jpg";
import gym from "@/assets/gym.jpg";
import training from "@/assets/training.jpg";
import online from "@/assets/online.jpg";
import logoFull from "@/assets/logo-full.png";

export function Hero({ settings }: { settings?: SiteSettings }) {
  const locationText = settings?.locationText || "Christchurch · New Zealand";
  const heroPrimaryCta = settings?.heroPrimaryCta || SITE_CONFIG.cta.heroPrimary;
  const heroSecondaryCta = settings?.heroSecondaryCta || SITE_CONFIG.cta.heroSecondary;
  const freeConsultationAlert = settings?.freeConsultationAlert || SITE_CONFIG.cta.heroSupport;

  const titleLine1 = settings?.heroTitleLine1 || "Train With";
  const titleLine2 = settings?.heroTitleLine2 || "Focus.";
  const titleLine3 = settings?.heroTitleLine3 || "Not Frustration.";
  const description = settings?.heroDescription || "Get a coach who builds your plan, your way — and actually stays with you. Evidence-based training, real nutrition strategy, and accountability that delivers measurable results.";

  const stat1Value = settings?.heroStat1Value !== undefined ? settings.heroStat1Value : 500;
  const stat1Suffix = settings?.heroStat1Suffix !== undefined ? settings.heroStat1Suffix : "+";
  const stat1Label = settings?.heroStat1Label || "Sessions Delivered";

  const stat2Value = settings?.heroStat2Value !== undefined ? settings.heroStat2Value : 98;
  const stat2Suffix = settings?.heroStat2Suffix !== undefined ? settings.heroStat2Suffix : "%";
  const stat2Label = settings?.heroStat2Label || "Client Satisfaction";

  const stat3Value = settings?.heroStat3Value !== undefined ? settings.heroStat3Value : 7;
  const stat3Suffix = settings?.heroStat3Suffix !== undefined ? settings.heroStat3Suffix : "+";
  const stat3Label = settings?.heroStat3Label || "Years Coaching";

  const stats = [
    { v: stat1Value, s: stat1Suffix, l: stat1Label },
    { v: stat2Value, s: stat2Suffix, l: stat2Label },
    { v: stat3Value, s: stat3Suffix, l: stat3Label },
  ];

  return (
    <section id="home" className="relative min-h-0 md:min-h-[100svh] flex items-start md:items-end overflow-hidden isolate">
      <motion.div
        initial={{ scale: 1.04, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 -z-10"
      >
        <img
          src={settings?.heroImage || hero}
          alt="Athlete training in a premium gym"
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover object-center"
        />
      </motion.div>

      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/90 to-ink/60 md:via-ink/80 md:to-ink/35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/95 via-ink/65 to-ink/65 md:from-ink/90 md:via-ink/45 md:to-ink/60" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_82%_24%,oklch(0.78_0.13_84/0.09),transparent_48%)] pointer-events-none" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,transparent_45%,oklch(0.04_0_0/0.85)_100%)] pointer-events-none" />

      <div className="container-px relative w-full pb-10 sm:pb-14 md:pb-28 pt-[84px] sm:pt-28 md:pt-32">
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
          }}
          className="max-w-4xl"
        >
          <motion.span
            variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.6 }}
            className="eyebrow inline-flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs tracking-[0.16em] sm:tracking-[0.28em]"
          >
            <span className="w-5 sm:w-8 h-px bg-gold shrink-0" />
            <span className="sm:whitespace-nowrap">{locationText}</span>
          </motion.span>
          <motion.h1
            variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 sm:mt-6 font-display font-black text-[clamp(2.15rem,8vw,6.5rem)] leading-[0.95] tracking-tight drop-shadow-[0_6px_30px_rgba(0,0,0,0.55)]"
          >
            {titleLine1} <span className="text-gold-gradient italic">{titleLine2}</span>
            <br />
            {titleLine3}
          </motion.h1>
          <motion.p
            variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.7 }}
            className="mt-6 text-base sm:text-lg md:text-xl text-foreground/80 max-w-2xl leading-relaxed"
          >
            {description}
          </motion.p>
          <motion.div
            variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.7 }}
            className="mt-9 flex flex-col sm:flex-row sm:items-start gap-5"
          >
            <div className="flex flex-col items-start gap-2">
              <a
                href="#inquiry"
                onClick={(e) => scrollToSection("#inquiry", e)}
                className="btn-gold btn-gold-hover"
              >
                {heroPrimaryCta} <ArrowRight className="w-4 h-4" />
              </a>
              <span className="text-xs text-muted-foreground/80 pl-2">{freeConsultationAlert}</span>
            </div>
            <a
              href="#online"
              onClick={(e) => scrollToSection("#online", e)}
              className="btn-ghost btn-ghost-hover"
            >
              {heroSecondaryCta}
            </a>
          </motion.div>

          <motion.div
            variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.7 }}
            className="mt-8 sm:mt-14 grid grid-cols-3 max-w-xl gap-3 sm:gap-10"
          >
            {stats.map((s, i) => (
              <div key={i} className="min-w-0">
                <div className="text-2xl sm:text-4xl font-display font-bold text-gold leading-none">
                  <Counter to={s.v} suffix={s.s} />
                </div>
                <div className="text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest text-foreground/80 sm:text-muted-foreground mt-1.5 leading-snug">
                  {s.l}
                </div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>

      <motion.a
        href="#about"
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2.2 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-2 text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-gold transition-colors cursor-pointer"
        aria-label="Scroll to About Coach section"
      >
        Scroll <ChevronDown className="w-4 h-4" />
      </motion.a>
    </section>
  );
}

export function TrustBar({ settings }: { settings?: SiteSettings }) {
  if (settings && (!settings.trustBarItems || settings.trustBarItems.length === 0)) {
    return null;
  }

  const items = settings?.trustBarItems && settings.trustBarItems.length > 0
    ? settings.trustBarItems
    : SITE_CONFIG.trustBar;
  return (
    <section className="border-y border-white/5 bg-surface/50 py-3.5 md:py-5 overflow-hidden">
      <div className="flex gap-6 md:gap-12 whitespace-nowrap will-change-transform animate-[scroll_38s_linear_infinite]">
        {[...items, ...items, ...items].map((t, i) => (
          <div key={i} className="flex items-center gap-2 md:gap-3 text-xs sm:text-sm text-foreground/75 shrink-0">
            <Check className="w-3.5 h-3.5 md:w-4 md:h-4 text-gold" /> {t}
          </div>
        ))}
      </div>
      <style>{`@keyframes scroll { from { transform: translateX(0) } to { transform: translateX(-33.33%) } }`}</style>
    </section>
  );
}

export function About({ settings }: { settings?: SiteSettings }) {
  const title = settings?.aboutTitle || "Ranjit Singh.";
  const subtitle = settings?.aboutSubtitle || "Built to Coach.";
  const paragraph1 = settings?.aboutParagraph1 || "I'm Ranjit Singh, Founder of Kaler Body Focus and a Personal Trainer based in New Zealand. I work with busy professionals, parents, and everyday people tired of wasting time on programs that don't deliver lasting results.";
  const paragraph2 = settings?.aboutParagraph2 || "My coaching combines evidence-based training, practical nutrition strategies, accountability, and personalized support to build stronger bodies, healthier lifestyles, and long-term confidence.";
  const tags = settings?.aboutTags && settings.aboutTags.length > 0
    ? settings.aboutTags
    : ["No shortcuts", "No crash diets", "No generic programs"];
  const statValue = settings?.aboutStatValue || "7+";
  const statLabel = settings?.aboutStatLabel || "Years transforming busy professionals & parents";
  const image = settings?.aboutImage || founder;

  return (
    <section id="about" className="py-10 md:py-28 relative">
      <div className="container-px grid lg:grid-cols-[1fr_1.2fr] gap-10 lg:gap-20 items-center">
        <Reveal className="min-w-0">
          <div className="relative">
            <div className="absolute inset-0 sm:-inset-4 bg-gradient-to-br from-gold/25 to-transparent blur-xl opacity-35 pointer-events-none" />
            <div className="relative overflow-hidden rounded-3xl gold-border group">
              <motion.img
                whileHover={{ scale: 1.04 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                src={image}
                alt="Ranjit Singh — Founder of Kaler Body Focus"
                width={1024}
                height={1024}
                loading="lazy"
                decoding="async"
                className="w-full aspect-[4/5] object-cover object-center"
              />
            </div>
            <div className="absolute -bottom-5 right-3 sm:right-6 card-surface p-4 sm:p-5 max-w-[200px] sm:max-w-[220px]">
              <div className="text-2xl font-display font-bold text-gold">{statValue}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {statLabel}
              </div>
            </div>
          </div>
        </Reveal>
        <div className="min-w-0">
          <Reveal>
            <span className="eyebrow">Meet Your Coach</span>
          </Reveal>
          <Reveal delay={0.1} className="min-w-0">
            <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl leading-[1.02]">
              {title}
              <br />
              <span className="text-gold-gradient">{subtitle}</span>
            </h2>
          </Reveal>
          <Reveal delay={0.2}>
            <div className="mt-7 space-y-5 text-foreground/75 leading-relaxed text-base sm:text-lg max-w-xl">
              <p>{paragraph1}</p>
              {paragraph2 && <p>{paragraph2}</p>}
            </div>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="mt-8 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span key={t} className="px-4 py-2 rounded-full gold-border text-sm text-gold">
                  {t}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function Personal({ settings }: { settings?: SiteSettings }) {
  const locationText = settings?.locationText || SITE_CONFIG.location;
  const title = settings?.personalTitle || "Personal Coaching.";
  const subtitle = settings?.personalSubtitle || "Personalized Results.";
  const description = settings?.personalDescription || "Train directly with Ranjit Singh in {locationText}. Every session is tailored to your body, your goals, and your life.";

  const includes = settings?.personalIncludes && settings.personalIncludes.length > 0
    ? settings.personalIncludes
    : [
        "Personalized training plans",
        "Goal-based programming",
        "Exercise technique coaching",
        "Progress tracking",
        "Accountability support",
        "Nutrition guidance",
        "Injury prevention strategies",
        "Ongoing program adjustments",
      ];
  const ideal = settings?.personalIdealFor && settings.personalIdealFor.length > 0
    ? settings.personalIdealFor
    : [
        "Beginners",
        "Busy professionals",
        "Weight loss clients",
        "Muscle building clients",
        "Strength-focused clients",
      ];

  return (
    <section id="personal" className="relative py-14 md:py-28 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <img src={settings?.personalImage || gym} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/85 to-background" />
      </div>
      <div className="container-px">
        <Reveal>
          <span className="eyebrow">1-on-1 Personal Training</span>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl max-w-3xl leading-[1.02]">
            {title} <span className="text-gold-gradient">{subtitle}</span>
          </h2>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mt-6 text-foreground/70 max-w-2xl text-lg">
            {description.replace("{locationText}", locationText)}
          </p>
        </Reveal>

        <div className="mt-10 md:mt-14 grid lg:grid-cols-[1.3fr_1fr] gap-6 md:gap-8">
          <Reveal className="min-w-0">
            <div className="card-surface p-5 sm:p-8 md:p-10">
              <h3 className="font-display text-2xl font-bold mb-7 flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-gold/15 grid place-items-center">
                  <Check className="w-4 h-4 text-gold" />
                </span>
                What's Included
              </h3>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
                {includes.map((i) => (
                  <div key={i} className="flex items-start gap-3 text-sm text-foreground/85">
                    <ChevronRight className="w-4 h-4 text-gold shrink-0 mt-0.5" /> {i}
                  </div>
                ))}
              </div>
              <a
                href="#inquiry"
                onClick={(e) => scrollToSection("#inquiry", e)}
                className="btn-gold btn-gold-hover mt-10"
              >
                {SITE_CONFIG.cta.personalPrimary} <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.15} className="min-w-0">
            <div className="card-surface p-5 sm:p-8 md:p-10 h-full">
              <h3 className="font-display text-2xl font-bold mb-7 flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-gold/15 grid place-items-center">
                  <Target className="w-4 h-4 text-gold" />
                </span>
                Ideal For
              </h3>
              <ul className="space-y-3">
                {ideal.map((i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-foreground/85 py-2 border-b border-white/5 last:border-0"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-gold" /> {i}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function Online({ settings }: { settings?: SiteSettings }) {
  const titleRaw = settings?.onlineTitle || "Professional Coaching";
  const subtitleRaw = settings?.onlineSubtitle || "Wherever You Are.";
  const description = settings?.onlineDescription || "Coaching that travels with you — built for results no matter your time zone, schedule, or equipment.";

  const rawFeatures = settings?.onlineFeatures && settings.onlineFeatures.length > 0
    ? settings.onlineFeatures
    : [
        "Customized training plans",
        "Nutrition guidance",
        "WhatsApp support",
        "Weekly check-ins",
        "Progress monitoring",
        "Video exercise guidance",
        "Goal tracking",
        "Lifestyle coaching",
      ];

  const icons = [Activity, Apple, MessageCircle, Clock, Target, Dumbbell, Trophy, Brain];
  const features = rawFeatures.map((t, idx) => ({
    i: icons[idx % icons.length] || Activity,
    t,
  }));

  const image = settings?.onlineImage || online;

  return (
    <section id="online" className="py-14 md:py-28">
      <div className="container-px grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">
        <div className="order-2 lg:order-1 min-w-0">
          <Reveal>
            <span className="eyebrow">Online Coaching</span>
          </Reveal>
          <Reveal delay={0.1} className="min-w-0">
            <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl leading-[1.02]">
              {titleRaw} <span className="text-gold-gradient">{subtitleRaw}</span>
            </h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 text-foreground/70 text-lg max-w-xl">
              {description}
            </p>
          </Reveal>
          <div className="mt-10 grid sm:grid-cols-2 gap-3">
            {features.map((f, i) => (
              <Reveal key={f.t} delay={0.05 * i}>
                <div className="flex items-center gap-3 p-4 rounded-xl border border-white/8 bg-white/[0.02] hover:border-gold/40 transition-colors">
                  <span className="w-9 h-9 rounded-lg bg-gold/15 grid place-items-center shrink-0">
                    <f.i className="w-4 h-4 text-gold" />
                  </span>
                  <span className="text-sm text-foreground/85">{f.t}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.3}>
            <Link to="/online-coaching" className="btn-gold btn-gold-hover mt-10">
              Start Online Coaching <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
        </div>
        <Reveal className="order-1 lg:order-2 min-w-0">
          <div className="relative aspect-[3/2] rounded-3xl overflow-hidden gold-border group">
            <motion.img
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              src={image}
              alt="Online coaching"
              width={1200}
              height={1500}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 card-surface p-5">
              <div className="text-xs uppercase tracking-widest text-gold">Live · Worldwide</div>
              <div className="mt-1 text-lg font-display font-semibold">
                Coaching from anywhere in the world.
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import { ServiceItem } from "@/lib/sanity";

export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const iconMap: Record<string, ElementType> = {
    Dumbbell,
    Activity,
    Target,
    Trophy,
    Shield,
    Apple,
    Heart,
    Brain,
    Star,
    Clock,
    ChevronRight,
  };
  const IconComponent = iconMap[name] || Dumbbell;
  return <IconComponent className={className} />;
}

export function Services({ items = SITE_CONFIG.services }: { items?: ServiceItem[] }) {
  return (
    <section id="services" className="py-14 md:py-28 bg-surface/30 border-y border-white/5">
      <div className="container-px">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-14">
          <div>
            <Reveal>
              <span className="eyebrow">Services</span>
            </Reveal>
            <Reveal delay={0.1} className="min-w-0">
              <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl leading-[1.02] max-w-2xl">
                Every kind of coaching, <span className="text-gold-gradient">one standard.</span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <p className="text-foreground/65 max-w-sm">
              A complete coaching system designed around your goals, your body, and your schedule.
            </p>
          </Reveal>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((s, i) => (
            <Reveal key={s.title} delay={0.04 * i}>
              <div className="group card-surface p-7 h-full hover:border-gold/40 transition-all hover:-translate-y-1 duration-300">
                <span className="w-12 h-12 rounded-xl bg-gold/15 grid place-items-center mb-5 group-hover:bg-gold group-hover:text-ink transition-colors">
                  <ServiceIcon name={s.icon} className="w-5 h-5 text-gold group-hover:text-ink transition-colors" />
                </span>
                <h3 className="font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-foreground/65 leading-relaxed">{s.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Transformations({
  items = SITE_CONFIG.transformations,
}: {
  items?: TransformationItem[];
}) {
  const [currentPage, setCurrentPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(1);
  const total = items.length;
  const GAP = 16;

  // Determine how many items are visible based on screen size
  useEffect(() => {
    const handleResize = () => {
      const nextCount = window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1;
      setVisibleCount(nextCount);
      setCurrentPage((prev) => Math.min(prev, Math.max(0, Math.ceil(total / nextCount) - 1)));
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [total]);

  const totalPages = Math.max(1, Math.ceil(total / visibleCount));

  // Auto-advance pages every 4 seconds
  useEffect(() => {
    if (paused || totalPages <= 1) return;
    const id = setInterval(() => {
      setCurrentPage((prev) => (prev + 1) % totalPages);
    }, 4000);
    return () => clearInterval(id);
  }, [paused, totalPages]);

  const prev = () => setCurrentPage((p) => (p - 1 + totalPages) % totalPages);
  const next = () => setCurrentPage((p) => (p + 1) % totalPages);

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section
      id="transformations"
      className="py-14 md:py-28 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container-px">
        <div className="text-center max-w-2xl mx-auto">
          <Reveal><span className="eyebrow">Success Stories</span></Reveal>
          <Reveal delay={0.1} className="min-w-0">
            <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl">
              Real People. <span className="text-gold-gradient">Real Results.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-5 text-foreground/65">
              Weight loss, muscle gain, strength gains and real lifestyle change — built one client at a time.
            </p>
          </Reveal>
        </div>
      </div>

      {/* Paginated track */}
      <div className="mt-10 md:mt-14 relative container-px">
        <div className="overflow-hidden">
          <motion.div
            className="flex"
            animate={{ x: `calc(-${currentPage * 100}% - ${currentPage * GAP}px)` }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            style={{ gap: GAP }}
          >
            {items.map((c, idx) => (
              <div
                key={idx}
                className="group relative rounded-2xl overflow-hidden card-surface border border-white/5 hover:border-gold/30 transition-colors duration-300 shrink-0 w-full sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)]"
                style={{
                  minHeight: 400,
                }}
              >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.78_0.13_84/0.18),transparent_60%)] pointer-events-none" />
                {c.beforeImage && c.afterImage ? (
                  <div className="absolute inset-0 grid grid-cols-2">
                    <div className="relative border-r border-white/5 h-full overflow-hidden bg-surface flex items-center justify-center">
                      <img src={c.beforeImage} alt="Before" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                      <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[10px] uppercase tracking-wider text-white font-semibold z-10 select-none">Before</div>
                    </div>
                    <div className="relative h-full overflow-hidden bg-surface flex items-center justify-center">
                      <img src={c.afterImage} alt="After" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                      <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-gold/90 backdrop-blur-sm text-[10px] uppercase tracking-wider text-black font-bold z-10 select-none">After</div>
                    </div>
                  </div>
                ) : (c.beforeImage || c.afterImage) ? (
                  <div className="absolute inset-0 overflow-hidden bg-zinc-950 flex items-center justify-center">
                    <img src={c.beforeImage || c.afterImage} alt={c.text || 'Transformation'} loading="lazy" className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-700" />
                  </div>
                ) : (
                  <div className="absolute inset-0 grid grid-cols-2">
                    <div className="relative border-r border-white/5 h-full overflow-hidden bg-surface flex items-center justify-center">
                      <span className="text-xs uppercase tracking-widest text-muted-foreground/80 font-medium">Before</span>
                      <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[10px] uppercase tracking-wider text-white font-semibold z-10 select-none">Before</div>
                    </div>
                    <div className="relative h-full overflow-hidden bg-surface flex items-center justify-center">
                      <span className="text-xs uppercase tracking-widest text-gold font-medium">After</span>
                      <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-gold/90 backdrop-blur-sm text-[10px] uppercase tracking-wider text-black font-bold z-10 select-none">After</div>
                    </div>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-ink via-ink/90 to-transparent pointer-events-none">
                  <div className="text-xs uppercase tracking-widest text-gold font-bold">{c.tag}</div>
                  <div className="mt-1 font-display text-2xl font-bold tracking-tight text-white">{c.value}</div>
                  <div className="text-xs text-foreground/80 mt-1 font-medium leading-relaxed">{c.text}</div>
                  {c.clientName && (
                    <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-gold/20 border border-gold/40 flex items-center justify-center shrink-0">
                        <span className="text-[11px] font-black text-gold leading-none">{c.clientName.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="text-[12px] font-bold text-white leading-tight">{c.clientName}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between">
          <div className="flex gap-2">
            {[...Array(totalPages)].map((_, k) => (
              <button
                key={k}
                onClick={() => { setCurrentPage(k); setPaused(true); }}
                aria-label={`Go to page ${k + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  k === currentPage ? 'w-8 bg-gold' : 'w-3 bg-white/20 hover:bg-white/40'
                }`}
              />
            ))}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => { prev(); setPaused(true); }}
              aria-label="Previous page"
              className="w-11 h-11 rounded-full border border-white/15 grid place-items-center hover:border-gold/50 hover:bg-gold/5 transition-all"
            >
              <ChevronRight className="w-5 h-5 rotate-180" />
            </button>
            <button
              onClick={() => { next(); setPaused(true); }}
              aria-label="Next page"
              className="w-11 h-11 rounded-full border border-white/15 grid place-items-center hover:border-gold/50 hover:bg-gold/5 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Testimonials({ items = SITE_CONFIG.testimonials }: { items?: TestimonialItem[] }) {
  const [i, setI] = useState(0);
  const active = items[i] || items[0];

  return (
    <section id="testimonials" className="py-14 md:py-28 bg-surface/30 border-y border-white/5">
      <div className="container-px">
        <Reveal>
          <span className="eyebrow">Client Reviews</span>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl max-w-3xl">
            What clients <span className="text-gold-gradient">actually say.</span>
          </h2>
        </Reveal>

        <div className="mt-8 md:mt-12 grid lg:grid-cols-[1.2fr_1fr] gap-6">
          <Reveal className="min-w-0">
            <div className="card-surface p-5 sm:p-8 md:p-12 relative min-h-[260px] md:min-h-[320px] h-full flex flex-col justify-between">
              <div>
                <Quote className="w-10 h-10 text-gold/30 mb-6" />
                <motion.p
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xl md:text-2xl font-display leading-relaxed"
                >
                  "{active.testimonialText}"
                </motion.p>
              </div>
              <div className="mt-8 flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="font-bold">{active.clientName}</div>
                  <div className="text-sm text-muted-foreground">{active.clientRole}</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setI((prev) => (prev - 1 + items.length) % items.length)}
                    aria-label="Previous testimonial"
                    className="w-8 h-8 rounded-full border border-white/10 grid place-items-center hover:border-gold/50 hover:bg-gold/5 transition-all"
                  >
                    <ChevronRight className="w-4 h-4 rotate-180" />
                  </button>
                  <div className="flex gap-2">
                    {items.map((_, k) => (
                      <button
                        key={k}
                        onClick={() => setI(k)}
                        aria-label={`Testimonial ${k + 1}`}
                        className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-gold" : "w-3 bg-white/20"}`}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => setI((prev) => (prev + 1) % items.length)}
                    aria-label="Next testimonial"
                    className="w-8 h-8 rounded-full border border-white/10 grid place-items-center hover:border-gold/50 hover:bg-gold/5 transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="min-w-0">
            <div className="h-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="h-full"
                >
                  {active.videoUrl ? (
                    <div className="card-surface p-6 sm:p-8 h-full flex flex-col justify-between border border-white/5">
                      <div>
                        <span className="text-xs uppercase tracking-widest text-gold font-bold block mb-4">
                          Video Testimonial
                        </span>
                        <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black shadow-2xl">
                          <video
                            src={active.videoUrl}
                            poster={active.thumbnail || undefined}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="mt-6">
                          <div className="text-xs uppercase tracking-widest text-gold font-semibold">
                            {active.transformationSummary}
                          </div>
                          <p className="mt-2 text-foreground/75 text-sm leading-relaxed">
                            Watch {active.clientName}'s journey and results in their own words.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : active.thumbnail ? (
                    <div className="card-surface p-6 sm:p-8 h-full flex flex-col justify-between border border-white/5">
                      <div>
                        <span className="text-xs uppercase tracking-widest text-gold font-bold block mb-4">
                          Client Spotlight
                        </span>
                        <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black shadow-2xl">
                          <img
                            src={active.thumbnail}
                            alt={`${active.clientName} transformation`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="mt-6">
                          <div className="text-xs uppercase tracking-widest text-gold font-semibold">
                            {active.transformationSummary}
                          </div>
                          <p className="mt-2 text-foreground/75 text-sm leading-relaxed">
                            {active.clientName} — {active.clientRole}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="card-surface p-8 h-full flex flex-col justify-center items-center text-center min-h-[260px] md:min-h-[340px] border border-gold/15 shadow-[0_20px_50px_rgba(0,0,0,0.9),_0_0_30px_rgba(212,175,55,0.02)]">
                      {/* Center Play Icon with Coming Soon overlay */}
                      <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/20 grid place-items-center mb-6 shadow-[0_0_15px_rgba(212,175,55,0.1)]">
                        <div className="w-0 h-0 border-l-[12px] border-l-gold/40 border-y-[8px] border-y-transparent ml-1" />
                      </div>

                      <span className="text-xs uppercase tracking-widest text-gold font-bold block mb-2">
                        Video Testimonial
                      </span>

                      <h4 className="font-display text-xl font-extrabold text-foreground tracking-tight">
                        Coming Soon
                      </h4>

                      <p className="mt-3 text-foreground/60 text-sm max-w-sm leading-relaxed">
                        Client video will be available soon. Continue reading the written
                        transformation story.
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}


export function Reviews({
  settings,
  googleReviews = [],
  googleRating = null,
  googleReviewCount = null,
}: {
  settings?: SiteSettings;
  googleReviews?: GoogleReview[];
  googleRating?: number | null;
  googleReviewCount?: number | null;
}) {
  const GAP = 16;

  const [syncedSummary, setSyncedSummary] = useState<{
    reviews: GoogleReview[];
    averageRating: number | null;
    totalCount: number | null;
  } | null>(null);

  useEffect(() => {
    const initialCount = Array.isArray(googleReviews) ? googleReviews.length : 0;
    if (initialCount > 13) return;

    let cancelled = false;
    fetch("/api/google-reviews")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          !cancelled &&
          data?.success &&
          Array.isArray(data.reviews) &&
          data.reviews.length > 0
        ) {
          setSyncedSummary({
            reviews: data.reviews,
            averageRating: typeof data.averageRating === "number" ? data.averageRating : null,
            totalCount: typeof data.totalCount === "number" ? data.totalCount : null,
          });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [googleReviews]);

  // Never render fabricated/mock reviews; use live Places + Sanity + verified historical baseline
  const activeReviews =
    syncedSummary?.reviews ?? (Array.isArray(googleReviews) ? googleReviews : []);
  const effectiveRating = syncedSummary?.averageRating ?? googleRating;
  const effectiveCount = syncedSummary?.totalCount ?? googleReviewCount;

  const computedAvg =
    typeof effectiveRating === "number" && effectiveRating > 0
      ? effectiveRating.toFixed(1)
      : activeReviews.length > 0
        ? (
            activeReviews.reduce((acc, item) => acc + (item.rating || 5), 0) /
            activeReviews.length
          ).toFixed(1)
        : "5.0";
  const countLabel =
    typeof effectiveCount === "number" && effectiveCount > 0
      ? `Based on ${effectiveCount} verified Google reviews`
      : activeReviews.length > 0
        ? `Based on ${activeReviews.length} verified Google reviews`
        : "Verified client feedback on Google";

  // Carousel slider state & expansion states
  const [currentPage, setCurrentPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({});
  const [selectedReviewModal, setSelectedReviewModal] = useState<GoogleReview | null>(null);

  const total = activeReviews.length;
  const totalPages = total;

  // Auto-advance reviews page every 4.5 seconds (paused if interacting or modal open)
  useEffect(() => {
    if (paused || selectedReviewModal || totalPages <= 1) return;
    const id = setInterval(() => {
      setCurrentPage((prev) => (prev + 1) % totalPages);
    }, 4500);
    return () => clearInterval(id);
  }, [paused, selectedReviewModal, totalPages]);

  const prevPage = () => setCurrentPage((p) => (p - 1 + totalPages) % totalPages);
  const nextPage = () => setCurrentPage((p) => (p + 1) % totalPages);

  return (
    <section 
      id="reviews" 
      className="py-14 md:py-28 overflow-hidden relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (!selectedReviewModal) setPaused(false);
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container-px">
        <div className="grid lg:grid-cols-[1fr_2fr] gap-8 lg:gap-10 items-start">
          <Reveal className="min-w-0">
            <div className="flex flex-col items-start">
              <span className="eyebrow">GOOGLE REVIEWS</span>
              <h2 className="mt-4 font-display font-black text-4xl md:text-5xl tracking-tight">
                Trusted on Google.
              </h2>
              
              <div className="mt-6 flex items-center gap-3">
                <div className="text-5xl font-display font-black text-white leading-none">
                  {computedAvg}
                </div>
                <div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-gold text-gold" />
                    ))}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">{countLabel}</div>
                </div>
              </div>

              <p className="mt-6 text-foreground/60 text-sm leading-relaxed max-w-xs">
                Verified client feedback from our Google Business Profile.
              </p>
              <a
                href={settings?.googleBusinessUrl || SITE_CONFIG.googleBusinessUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold btn-gold-hover mt-6 inline-flex items-center text-xs !py-2.5 !px-6 rounded-full font-bold uppercase tracking-wider"
              >
                Write or View Reviews
              </a>
            </div>
          </Reveal>
          <div className="w-full min-w-0">
            {activeReviews.length === 0 ? (
              <div className="bg-[#181818] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-2 max-w-md">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gold">
                      Google Business Profile
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-white">
                    Read Verified Client Reviews on Google
                  </h3>
                  <p className="text-xs sm:text-sm text-foreground/70 leading-relaxed">
                    Every review is verified directly on Google Maps — we never display placeholder
                    or synthetic testimonials.
                  </p>
                </div>
                <a
                  href={settings?.googleBusinessUrl || SITE_CONFIG.googleBusinessUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold btn-gold-hover shrink-0 text-xs"
                >
                  Open Google Reviews
                </a>
              </div>
            ) : (
            <div className="relative overflow-hidden sm:px-4">
              <div className="overflow-hidden">
                <motion.div
                  className="flex w-full [--translate-amount:calc(100%+16px)] sm:[--translate-amount:calc(50%+8px)] items-start"
                  animate={{ x: `calc(-${currentPage} * var(--translate-amount))` }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  style={{ gap: GAP }}
                >
                  {activeReviews.map((r, k) => {
                    const isExpanded = !!expandedCards[k];
                    const isLongText = r.text && r.text.length > 120;

                    return (
                      <div
                        key={k}
                        onClick={() => {
                          setPaused(true);
                          setSelectedReviewModal(r);
                        }}
                        className="bg-[#181818] p-5 flex flex-col justify-between shrink-0 border border-white/5 rounded-2xl hover:border-gold/30 transition-all duration-300 relative w-full min-w-full sm:w-[calc((100%-16px)/2)] sm:min-w-[calc((100%-16px)/2)] cursor-pointer group"
                        style={{
                          minHeight: 200,
                        }}
                      >
                        <div>
                          {/* Google G icon in top right */}
                          <div className="absolute top-5 right-5 opacity-80 group-hover:opacity-100 transition-opacity">
                            <svg viewBox="0 0 24 24" className="w-4 h-4">
                              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                            </svg>
                          </div>

                          <div className="flex items-center gap-2.5 mb-3.5">
                            {r.avatar ? (
                              <img src={r.avatar} alt={r.author} className="w-8 h-8 rounded-full object-cover" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-gold uppercase">
                                {r.author ? r.author[0] : "A"}
                              </div>
                            )}
                            <div>
                              <div className="text-[13.5px] font-bold text-white leading-none">{r.author}</div>
                              <div className="text-[9.5px] text-muted-foreground mt-1">{r.timeDescription || "1 month ago"}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 mb-2.5">
                            <div className="flex gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${
                                    i < (r.rating || 5)
                                      ? "fill-gold text-gold"
                                      : "text-white/20"
                                  }`}
                                />
                              ))}
                            </div>
                            {/* Blue Verified Badge */}
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#4285F4] text-white shrink-0">
                              <svg className="w-2 h-2 fill-current" viewBox="0 0 20 20">
                                <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                              </svg>
                            </span>
                          </div>

                          <p className={`text-[13px] text-foreground/80 leading-relaxed font-normal ${isExpanded ? 'line-clamp-none' : 'line-clamp-4'}`}>
                            "{r.text}"
                          </p>

                          {isLongText && (
                            <div className="mt-2.5 flex items-center justify-between">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPaused(true);
                                  setExpandedCards((prev) => ({ ...prev, [k]: !prev[k] }));
                                }}
                                className="text-[11px] text-gold font-semibold hover:underline cursor-pointer transition-colors"
                              >
                                {isExpanded ? "Read less" : "Read more"}
                              </button>
                              <span className="text-[10px] text-muted-foreground group-hover:text-white/70 transition-colors">
                                Click card for full view ↗
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              </div>

              {/* Overlapping Navigation Chevrons */}
              {totalPages > 1 && (
                <>
                  <button
                    onClick={() => { prevPage(); setPaused(true); }}
                    aria-label="Previous page"
                    className="hidden sm:grid absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 text-black shadow-md place-items-center hover:bg-white hover:scale-105 transition-all animate-fade-in"
                  >
                    <ChevronRight className="w-4 h-4 rotate-180" />
                  </button>
                  <button
                    onClick={() => { nextPage(); setPaused(true); }}
                    aria-label="Next page"
                    className="hidden sm:grid absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 text-black shadow-md place-items-center hover:bg-white hover:scale-105 transition-all animate-fade-in"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {/* Page dots at bottom */}
              {totalPages > 1 && (
                <div className="mt-6 flex justify-center gap-2">
                  {[...Array(totalPages)].map((_, k) => (
                    <button
                      key={k}
                      onClick={() => { setCurrentPage(k); setPaused(true); }}
                      aria-label={`Go to page ${k + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        k === currentPage ? 'w-8 bg-gold' : 'w-3 bg-white/20 hover:bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Review Modal Popup */}
      <AnimatePresence>
        {selectedReviewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedReviewModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-[#1c1c1c] border border-white/10 p-6 md:p-8 rounded-2xl max-w-lg w-full relative shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedReviewModal(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 p-2 text-foreground/60 hover:text-white rounded-full bg-white/5 hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                {selectedReviewModal.avatar ? (
                  <img src={selectedReviewModal.avatar} alt={selectedReviewModal.author} className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center text-sm font-bold text-gold uppercase">
                    {selectedReviewModal.author ? selectedReviewModal.author[0] : "A"}
                  </div>
                )}
                <div>
                  <div className="text-base font-bold text-white flex items-center gap-2">
                    {selectedReviewModal.author}
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#4285F4] text-white shrink-0">
                      <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 20 20">
                        <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                      </svg>
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{selectedReviewModal.timeDescription || "Verified Google Review"}</div>
                </div>
              </div>

              <div className="flex gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < (selectedReviewModal.rating || 5)
                        ? "fill-gold text-gold"
                        : "text-white/20"
                    }`}
                  />
                ))}
              </div>

              <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                <p className="text-foreground/90 text-sm leading-relaxed whitespace-pre-line font-normal">
                  "{selectedReviewModal.text}"
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="w-4 h-4">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  Verified Google Review
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedReviewModal(null)}
                  className="px-4 py-1.5 rounded-full bg-gold/10 hover:bg-gold/20 text-gold font-semibold text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function Process() {
  const steps = [
    { t: "Book Consultation", d: "A free no-pressure call to understand your goals." },
    { t: "Assessment", d: "Movement, lifestyle and nutrition baseline." },
    { t: "Custom Plan", d: "A program built exclusively around your reality." },
    { t: "Weekly Coaching", d: "Check-ins, accountability, adjustments — every week." },
    { t: "Results", d: "Measurable, sustainable, life-changing." },
  ];
  return (
    <section id="process" className="py-14 md:py-28 relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <img
          src={training}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover opacity-15"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/90 to-background" />
      </div>
      <div className="container-px">
        <Reveal>
          <span className="eyebrow">Coaching Process</span>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl max-w-3xl">
            From day one to <span className="text-gold-gradient">your best self.</span>
          </h2>
        </Reveal>

        <div className="mt-16 relative">
          <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-gold/40 to-transparent" />
          <div className="space-y-10">
            {steps.map((s, i) => (
              <Reveal key={i} delay={0.05 * i}>
                <div
                  className={`relative grid md:grid-cols-2 gap-6 md:gap-12 items-center ${i % 2 ? "md:[direction:rtl]" : ""}`}
                >
                  <div className="md:[direction:ltr] pl-16 md:pl-0">
                    <div className="card-surface p-6 md:p-8 inline-block w-full">
                      <div className="text-xs uppercase tracking-widest text-gold">
                        Step {String(i + 1).padStart(2, "0")}
                      </div>
                      <h3 className="mt-2 font-display text-2xl md:text-3xl font-bold">{s.t}</h3>
                      <p className="mt-3 text-foreground/65">{s.d}</p>
                    </div>
                  </div>
                  <div className="hidden md:block" />
                  <div className="absolute left-6 md:left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-ink border-2 border-gold grid place-items-center font-display font-bold text-gold">
                    {i + 1}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function FAQ({ items = SITE_CONFIG.faq }: { items?: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="py-14 md:py-28 bg-surface/30 border-y border-white/5">
      <div className="container-px grid lg:grid-cols-[1fr_1.4fr] gap-8 md:gap-12">
        <Reveal className="min-w-0">
          <div>
            <span className="eyebrow">FAQ</span>
            <h2 className="mt-4 font-display font-black text-4xl md:text-5xl leading-[1.05]">
              Answers, <span className="text-gold-gradient">not assumptions.</span>
            </h2>
            <p className="mt-5 text-foreground/65">
              Still wondering? Reach out directly on WhatsApp — Ranjit answers personally.
            </p>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost btn-ghost-hover mt-6 inline-flex"
            >
              <MessageCircle className="w-4 h-4" /> Message on WhatsApp
            </a>
          </div>
        </Reveal>
        <div className="space-y-3 min-w-0">
          {items.map((it, i) => (
            <Reveal key={i} delay={0.05 * i}>
              <div className="card-surface overflow-hidden">
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="w-full flex items-center justify-between gap-4 p-5 sm:p-6 text-left"
                  aria-expanded={open === i}
                >
                  <span className="font-display font-semibold text-base sm:text-lg">{it.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-gold shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`}
                  />
                </button>
                <motion.div
                  initial={false}
                  animate={{ height: open === i ? "auto" : 0, opacity: open === i ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <p className="px-5 sm:px-6 pb-6 text-foreground/70 leading-relaxed">{it.a}</p>
                </motion.div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Social() {
  return (
    <section className="py-14 md:py-28">
      <div className="container-px">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <Reveal>
              <span className="eyebrow">Instagram · @kalerbodyfocus</span>
            </Reveal>
            <Reveal delay={0.1} className="min-w-0">
              <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl">
                Follow The <span className="text-gold-gradient">Journey.</span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold btn-gold-hover"
            >
              <Instagram className="w-4 h-4" /> Follow on Instagram
            </a>
          </Reveal>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Reveal key={i} delay={0.03 * i}>
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square overflow-hidden rounded-xl card-surface block"
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,oklch(0.78_0.13_84/0.18),transparent_70%)]" />
                <div className="absolute inset-0 grid place-items-center text-muted-foreground">
                  <Instagram className="w-8 h-8 opacity-30 group-hover:opacity-80 group-hover:text-gold transition-all" />
                </div>
                <div className="absolute bottom-2 left-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                  Post 0{i + 1}
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact({ settings }: { settings?: SiteSettings }) {
  const whatsAppNumber = settings?.whatsAppNumber || SITE_CONFIG.whatsAppNumber;
  const whatsAppUrl = settings?.whatsAppNumber
    ? `https://wa.me/${whatsAppNumber}?text=${encodeURIComponent("Hi Ranjit, I'm interested in coaching.")}`
    : SITE_CONFIG.whatsAppUrl;
  const contactEmail = settings?.contactEmail || SITE_CONFIG.contactEmail;
  const locationText = settings?.locationText || SITE_CONFIG.location;

  const contactTitleRaw = settings?.contactTitle || "Let's | talk training.";
  const titleParts = contactTitleRaw.split("|");
  const contactDescription = settings?.contactDescription || "Reach out directly — Ranjit responds personally to every inquiry.";

  return (
    <section id="contact" className="py-14 md:py-28 bg-surface/30 border-y border-white/5">
      <div className="container-px grid lg:grid-cols-2 gap-8 md:gap-12">
        <Reveal className="min-w-0">
          <div>
            <span className="eyebrow">Contact</span>
            <h2 className="mt-4 font-display font-black text-4xl md:text-5xl leading-[1.05]">
              {titleParts[0]}
              {titleParts[1] && (
                <span className="text-gold-gradient">{titleParts[1]}</span>
              )}
            </h2>
            <p className="mt-5 text-foreground/65 max-w-md">
              {contactDescription}
            </p>
            <div className="mt-8 space-y-4">
              {[
                { i: Mail, l: "Email", v: contactEmail, h: `mailto:${contactEmail}`, ext: false },
                {
                  i: MessageCircle,
                  l: "WhatsApp",
                  v: "Chat with Ranjit directly",
                  h: whatsAppUrl,
                  ext: true,
                },
                {
                  i: Instagram,
                  l: "Instagram",
                  v: "@kalerbodyfocus",
                  h: SITE_CONFIG.instagramUrl,
                  ext: true,
                },
                {
                  i: Facebook,
                  l: "Facebook",
                  v: "Follow on Facebook",
                  h: SITE_CONFIG.facebookUrl,
                  ext: true,
                },
                { i: MapPin, l: "Location", v: locationText, h: "#", ext: false },
              ].map((c) => (
                <a
                  key={c.l}
                  href={c.h}
                  target={c.ext ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  onClick={(e) => c.h.startsWith("#") && e.preventDefault()}
                  aria-label={`${c.l}: ${c.v}`}
                  className="flex items-center gap-4 p-4 rounded-xl card-surface hover:border-gold/40 transition-colors"
                >
                  <span className="w-11 h-11 rounded-lg bg-gold/15 grid place-items-center shrink-0">
                    <c.i className="w-5 h-5 text-gold" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      {c.l}
                    </div>
                    <div className="font-medium truncate">{c.v}</div>
                  </div>
                </a>
              ))}
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold btn-gold-hover w-full mt-2"
              >
                <MessageCircle className="w-4 h-4" />{" "}
                {settings?.heroPrimaryCta
                  ? "Schedule Your Consultation"
                  : SITE_CONFIG.cta.contactPrimary}
              </a>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="card-surface overflow-hidden h-full min-h-[320px] md:min-h-[440px] relative">
            <iframe
              title="Christchurch map"
              src="https://www.google.com/maps?q=Christchurch%2C+New+Zealand&output=embed"
              className="w-full h-full grayscale contrast-[1.1] opacity-80"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="absolute top-4 left-4 card-surface px-4 py-2 text-xs uppercase tracking-widest text-gold pointer-events-none">
              Christchurch · NZ
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer({ settings }: { settings?: SiteSettings }) {
  const whatsAppUrl = settings?.whatsAppNumber
    ? `https://wa.me/${settings.whatsAppNumber}?text=${encodeURIComponent("Hi Ranjit, I'm interested in coaching.")}`
    : SITE_CONFIG.whatsAppUrl;
  const contactEmail = settings?.contactEmail || SITE_CONFIG.contactEmail;

  return (
    <footer className="py-10 md:py-14 border-t border-white/10">
      <div className="container-px">
        <div className="grid md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <p className="text-foreground/60 max-w-md text-sm">
              Premium personal training and online coaching for busy professionals. Built on
              evidence, accountability, and real results.
            </p>
            <div className="mt-5 flex gap-2">
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 grid place-items-center rounded-full border border-white/15 hover:border-gold hover:text-gold transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={SITE_CONFIG.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-10 h-10 grid place-items-center rounded-full border border-white/15 hover:border-gold hover:text-gold transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${contactEmail}`}
                aria-label="Email"
                className="w-10 h-10 grid place-items-center rounded-full border border-white/15 hover:border-gold hover:text-gold transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-gold mb-4">Explore</div>
            <ul className="space-y-2 text-sm text-foreground/65">
              {[
                { href: "#about", label: "About" },
                { href: "#personal", label: "1-on-1 Training" },
                { href: "#online", label: "Online Coaching" },
                { href: "#services", label: "Services" },
                { href: "#macro-calculator", label: "Macro Calculator" },
                { href: "#inquiry", label: "Apply" },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => scrollToSection(link.href, e)}
                    className="hover:text-gold"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-gold mb-4">Contact</div>
            <ul className="space-y-2 text-sm text-foreground/65">
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-gold break-all">
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <a
                  href={WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold"
                >
                  WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold"
                >
                  Facebook
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Kaler Body Focus. All rights reserved.</div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link to="/privacy-policy" className="hover:text-gold transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-gold transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link to="/refund-policy" className="hover:text-gold transition-colors">
              Refund Policy
            </Link>
            <Link to="/terms" hash="health-disclaimer" className="hover:text-gold transition-colors">
              Health Disclaimer
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
