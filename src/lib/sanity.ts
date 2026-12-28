import { createClient } from "@sanity/client";
import { SITE_CONFIG } from "@/config/site-config";
import { type CoachingPricing, resolveLiveCoachingPricing } from "./stripe-pricing";
import { VERIFIED_GOOGLE_REVIEWS } from "./verified-google-reviews";

// Read environment variables
const projectId = import.meta.env.VITE_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID;
const dataset = import.meta.env.VITE_SANITY_DATASET || process.env.SANITY_DATASET || "production";

// Create client
export const client = projectId
  ? createClient({
      projectId,
      dataset,
      apiVersion: "2024-03-11",
      useCdn: false, // Set to false to bypass CDN cache and get live content immediately on publish
    })
  : null;

// FAQ interface
export interface FaqItem {
  q: string;
  a: string;
}

// Testimonial interface
export interface TestimonialItem {
  id: string;
  clientName: string;
  clientRole: string;
  transformationSummary: string;
  testimonialText: string;
  videoUrl?: string;
  thumbnail?: string;
}

// Transformation interface
export interface TransformationItem {
  clientName?: string;
  tag: string;
  value: string;
  text: string;
  beforeImage?: string;
  afterImage?: string;
}

// Service interface
export interface ServiceItem {
  icon: string;
  title: string;
  description: string;
}

// Google Review interface
export interface GoogleReview {
  author: string;
  avatar?: string;
  rating: number;
  timeDescription: string;
  text: string;
}

export interface GoogleReviewsSummary {
  reviews: GoogleReview[];
  averageRating: number | null;
  totalCount: number | null;
}

// Site Settings interface
export interface SiteSettings {
  whatsAppNumber?: string;
  contactEmail?: string;
  locationText?: string;
  googleBusinessUrl?: string;
  googleReviewsWidgetId?: string;
  googleReviewsWidgetUrl?: string;
  heroPrimaryCta?: string;
  heroSecondaryCta?: string;
  freeConsultationAlert?: string;
  formShowAge?: boolean;
  formShowBodyStats?: boolean;
  formShowWhatsApp?: boolean;

  // Form question labels (editable from Sanity)
  formMotivationQuestion?: string;
  formOutcomeQuestion?: string;
  formStruggleQuestion?: string;
  formPreviousQuestion?: string;
  formGoalQuestion?: string;
  formSourceQuestion?: string;

  // New Copywriting Fields
  heroImage?: string;
  heroTitleLine1?: string;
  heroTitleLine2?: string;
  heroTitleLine3?: string;
  heroDescription?: string;
  heroStat1Value?: number;
  heroStat1Suffix?: string;
  heroStat1Label?: string;
  heroStat2Value?: number;
  heroStat2Suffix?: string;
  heroStat2Label?: string;
  heroStat3Value?: number;
  heroStat3Suffix?: string;
  heroStat3Label?: string;

  trustBarItems?: string[];

  aboutTitle?: string;
  aboutSubtitle?: string;
  aboutParagraph1?: string;
  aboutParagraph2?: string;
  aboutTags?: string[];
  aboutStatValue?: string;
  aboutStatLabel?: string;
  aboutImage?: string;

  personalTitle?: string;
  personalSubtitle?: string;
  personalDescription?: string;
  personalIncludes?: string[];
  personalIdealFor?: string[];
  personalImage?: string;

  onlineTitle?: string;
  onlineSubtitle?: string;
  onlineDescription?: string;
  onlineFeatures?: string[];
  onlineImage?: string;

  // Online Coaching Funnel (/online-coaching & /enroll)
  onlineLandingImage?: string;
  onlineLandingEyebrow?: string;
  onlineLandingHeadline1?: string;
  onlineLandingHeadlineAccent?: string;
  onlineLandingHeadline2?: string;
  onlineLandingSubtitle?: string;
  onlineLandingHeroCta?: string;
  onlineLandingHeroStatTag?: string;
  onlineLandingHeroStatName?: string;
  onlineLandingHeroStatValue?: string;
  onlineLandingBadge1?: string;
  onlineLandingBadge2?: string;
  onlineLandingBadge3?: string;
  onlineOfferBadge?: string;
  onlineOfferTitle?: string;
  onlineOfferDurationLabel?: string;
  onlineOfferDescription?: string;
  onlineOfferHighlights?: string[];
  enrollHighlights?: string[];
  onlineLandingInclusionsTitle?: string;
  onlineLandingPortalTitle?: string;
  onlineLandingPortalDescription?: string;

  contactTitle?: string;
  contactDescription?: string;
}

// Combined dynamic page data interface
export interface PageContent {
  faqs: FaqItem[];
  testimonials: TestimonialItem[];
  transformations: TransformationItem[];
  services: ServiceItem[];
  settings: SiteSettings;
  googleReviews: GoogleReview[];
  googleRating: number | null;
  googleReviewCount: number | null;
  coachingPricing: CoachingPricing;
}

// 1. Fetch FAQs
export async function getFaqs(): Promise<FaqItem[]> {
  if (!client) return SITE_CONFIG.faq;
  try {
    const rawFaqs = await client.fetch<Array<{ question: string; answer: string }>>(
      `*[_type == "faq"] | order(order asc)`,
    );
    if (!rawFaqs || rawFaqs.length === 0) return SITE_CONFIG.faq;
    return rawFaqs.map((item) => ({
      q: item.question,
      a: item.answer,
    }));
  } catch (error) {
    console.warn("Failed to fetch FAQs from Sanity, falling back to static config:", error);
    return SITE_CONFIG.faq;
  }
}

// 2. Fetch Testimonials
export async function getTestimonials(): Promise<TestimonialItem[]> {
  if (!client) return SITE_CONFIG.testimonials;
  try {
    interface RawTestimonial {
      _id: string;
      clientName: string;
      clientRole: string;
      transformationSummary: string;
      testimonialText: string;
      videoUrl?: string;
      thumbnail?: string;
    }
    const rawTestimonials = await client.fetch<RawTestimonial[]>(
      `*[_type == "testimonial"] | order(order asc) {
        _id,
        clientName,
        clientRole,
        transformationSummary,
        testimonialText,
        "videoUrl": coalesce(videoFile.asset->url, videoUrl),
        "thumbnail": thumbnail.asset->url
      }`,
    );
    if (!rawTestimonials || rawTestimonials.length === 0) return SITE_CONFIG.testimonials;
    return rawTestimonials.map((item) => ({
      id: item._id,
      clientName: item.clientName,
      clientRole: item.clientRole,
      transformationSummary: item.transformationSummary,
      testimonialText: item.testimonialText,
      videoUrl: item.videoUrl || "",
      thumbnail: item.thumbnail || "",
    }));
  } catch (error) {
    console.warn("Failed to fetch Testimonials from Sanity, falling back to static config:", error);
    return SITE_CONFIG.testimonials;
  }
}

// 3. Fetch Transformations
export async function getTransformations(): Promise<TransformationItem[]> {
  if (!client) return SITE_CONFIG.transformations;
  try {
    const rawTransformations = await client.fetch<TransformationItem[]>(
      `*[_type == "transformation"] | order(order asc) {
        clientName,
        tag,
        value,
        text,
        "beforeImage": beforeImage.asset->url,
        "afterImage": afterImage.asset->url
      }`,
    );
    if (!rawTransformations || rawTransformations.length === 0) return SITE_CONFIG.transformations;
    return rawTransformations;
  } catch (error) {
    console.warn("Failed to fetch Transformations from Sanity, falling back to static:", error);
    return SITE_CONFIG.transformations;
  }
}

// 4. Fetch Services
export async function getServices(): Promise<ServiceItem[]> {
  if (!client) return SITE_CONFIG.services;
  try {
    const rawServices = await client.fetch<ServiceItem[]>(
      `*[_type == "service"] | order(order asc) { icon, title, description }`,
    );
    if (!rawServices || rawServices.length === 0) return SITE_CONFIG.services;
    return rawServices;
  } catch (error) {
    console.warn("Failed to fetch Services from Sanity, falling back to static config:", error);
    return SITE_CONFIG.services;
  }
}

// 5. Fetch Site Settings
export async function getSiteSettings(): Promise<SiteSettings> {
  const defaults: SiteSettings = {
    whatsAppNumber: SITE_CONFIG.whatsAppNumber,
    contactEmail: SITE_CONFIG.contactEmail,
    locationText: SITE_CONFIG.location,
    googleBusinessUrl: SITE_CONFIG.googleBusinessUrl,
    heroPrimaryCta: SITE_CONFIG.cta.heroPrimary,
    heroSecondaryCta: SITE_CONFIG.cta.heroSecondary,
    freeConsultationAlert: SITE_CONFIG.cta.heroSupport,
    formShowAge: true,
    formShowBodyStats: true,
    formShowWhatsApp: true,

    formMotivationQuestion: "Why Did You Decide to Start Your Fitness Journey Now?",
    formOutcomeQuestion: "What Are Your Expected Outcomes from This Coaching Program?",
    formStruggleQuestion: "What Is Your Biggest Fitness Struggle?",
    formPreviousQuestion: "Why Have Your Previous Attempts Failed?",
    formGoalQuestion: "What Is Your Primary Goal?",
    formSourceQuestion: "How Did You Hear About Us?",

    heroImage: undefined,
    heroTitleLine1: SITE_CONFIG.hero.titleLine1,
    heroTitleLine2: SITE_CONFIG.hero.titleLine2,
    heroTitleLine3: SITE_CONFIG.hero.titleLine3,
    heroDescription: SITE_CONFIG.hero.description,
    heroStat1Value: SITE_CONFIG.hero.stat1.value,
    heroStat1Suffix: SITE_CONFIG.hero.stat1.suffix,
    heroStat1Label: SITE_CONFIG.hero.stat1.label,
    heroStat2Value: SITE_CONFIG.hero.stat2.value,
    heroStat2Suffix: SITE_CONFIG.hero.stat2.suffix,
    heroStat2Label: SITE_CONFIG.hero.stat2.label,
    heroStat3Value: SITE_CONFIG.hero.stat3.value,
    heroStat3Suffix: SITE_CONFIG.hero.stat3.suffix,
    heroStat3Label: SITE_CONFIG.hero.stat3.label,

    trustBarItems: SITE_CONFIG.trustBar,

    aboutTitle: SITE_CONFIG.about.title,
    aboutSubtitle: SITE_CONFIG.about.subtitle,
    aboutParagraph1: SITE_CONFIG.about.paragraph1,
    aboutParagraph2: SITE_CONFIG.about.paragraph2,
    aboutTags: SITE_CONFIG.about.tags,
    aboutStatValue: SITE_CONFIG.about.statValue,
    aboutStatLabel: SITE_CONFIG.about.statLabel,

    personalTitle: SITE_CONFIG.personal.title,
    personalSubtitle: SITE_CONFIG.personal.subtitle,
    personalDescription: SITE_CONFIG.personal.description,
    personalIncludes: SITE_CONFIG.personal.includes,
    personalIdealFor: SITE_CONFIG.personal.idealFor,
    personalImage: undefined,

    onlineTitle: SITE_CONFIG.online.title,
    onlineSubtitle: SITE_CONFIG.online.subtitle,
    onlineDescription: SITE_CONFIG.online.description,
    onlineFeatures: SITE_CONFIG.online.features,

    onlineLandingEyebrow: "12-Week Online Coaching · NZ & Worldwide",
    onlineLandingHeadline1: "Lose fat.",
    onlineLandingHeadlineAccent: "Get stronger.",
    onlineLandingHeadline2: "Without living in the gym.",
    onlineLandingSubtitle:
      "Personalised training & practical nutrition for busy people in New Zealand and overseas — coached in English, Punjabi & Hindi.",
    onlineLandingHeroCta: "Book My Free Online Consultation",
    onlineLandingHeroStatTag: "Featured Client Result",
    onlineLandingHeroStatName: "Jobanpreet Singh",
    onlineLandingHeroStatValue: "-16kg in 6 months",
    onlineLandingBadge1: "REPs Registered",
    onlineLandingBadge2: "6+ years coaching",
    onlineLandingBadge3: "500+ sessions delivered",
    onlineOfferBadge: "Founding Offer · First 5 Clients",
    onlineOfferTitle: "12-Week Online Coaching",
    onlineOfferDurationLabel: "in full",
    onlineOfferDescription:
      "Special founding rate for my first 5 founding online clients, then the price increases.",
    onlineOfferHighlights: [
      "Full 12 weeks structured coaching",
      "English, Punjabi & Hindi support",
      "Start with a free 30-min video call",
    ],
    enrollHighlights: [
      "12 weeks structured training built around your lifestyle & equipment",
      "Practical nutrition targets tailored for sustainable fat loss & strength",
      "ABC Trainerize Pro app login delivered automatically to your inbox",
      "Weekly progress check-ins, form reviews & 1-on-1 adjustments",
      "Direct WhatsApp coaching support in English, Punjabi & Hindi",
    ],
    onlineLandingInclusionsTitle: "Everything you need to stay consistent and get results.",
    onlineLandingPortalTitle: "ABC Trainerize Client Access",
    onlineLandingPortalDescription:
      "Already an enrolled coaching client? Sign in below to access your custom training plan, nutrition targets, and weekly check-ins.",

    contactTitle: SITE_CONFIG.contact.title,
    contactDescription: SITE_CONFIG.contact.description,
  };

  if (!client) return defaults;
  try {
    const settings = await client.fetch<SiteSettings>(
      `*[_type == "siteSettings"][0] {
        whatsAppNumber,
        contactEmail,
        locationText,
        googleBusinessUrl,
        googleReviewsWidgetId,
        googleReviewsWidgetUrl,
        heroPrimaryCta,
        heroSecondaryCta,
        freeConsultationAlert,
        formShowAge,
        formShowBodyStats,
        formShowWhatsApp,
        formMotivationQuestion,
        formOutcomeQuestion,
        formStruggleQuestion,
        formPreviousQuestion,
        formGoalQuestion,
        formSourceQuestion,

        heroTitleLine1,
        heroTitleLine2,
        heroTitleLine3,
        heroDescription,
        "heroImage": heroImage.asset->url,
        heroStat1Value,
        heroStat1Suffix,
        heroStat1Label,
        heroStat2Value,
        heroStat2Suffix,
        heroStat2Label,
        heroStat3Value,
        heroStat3Suffix,
        heroStat3Label,

        trustBarItems,

        aboutTitle,
        aboutSubtitle,
        aboutParagraph1,
        aboutParagraph2,
        aboutTags,
        aboutStatValue,
        aboutStatLabel,
        "aboutImage": aboutImage.asset->url,

        personalTitle,
        personalSubtitle,
        personalDescription,
        personalIncludes,
        personalIdealFor,
        "personalImage": personalImage.asset->url,

        onlineTitle,
        onlineSubtitle,
        onlineDescription,
        onlineFeatures,
        "onlineImage": onlineImage.asset->url,

        "onlineLandingImage": onlineLandingImage.asset->url,
        onlineLandingEyebrow,
        onlineLandingHeadline1,
        onlineLandingHeadlineAccent,
        onlineLandingHeadline2,
        onlineLandingSubtitle,
        onlineLandingHeroCta,
        onlineLandingHeroStatTag,
        onlineLandingHeroStatName,
        onlineLandingHeroStatValue,
        onlineLandingBadge1,
        onlineLandingBadge2,
        onlineLandingBadge3,
        onlineOfferBadge,
        onlineOfferTitle,
        onlineOfferDurationLabel,
        onlineOfferDescription,
        onlineOfferHighlights,
        enrollHighlights,
        onlineLandingInclusionsTitle,
        onlineLandingPortalTitle,
        onlineLandingPortalDescription,

        contactTitle,
        contactDescription
      }`,
    );
    if (!settings) return defaults;

    // Return merge of non-empty attributes
    return {
      whatsAppNumber: settings.whatsAppNumber || defaults.whatsAppNumber,
      contactEmail: settings.contactEmail || defaults.contactEmail,
      locationText: settings.locationText || defaults.locationText,
      googleBusinessUrl: settings.googleBusinessUrl || defaults.googleBusinessUrl,
      googleReviewsWidgetId: settings.googleReviewsWidgetId || defaults.googleReviewsWidgetId,
      googleReviewsWidgetUrl: settings.googleReviewsWidgetUrl || defaults.googleReviewsWidgetUrl,
      heroPrimaryCta: settings.heroPrimaryCta || defaults.heroPrimaryCta,
      heroSecondaryCta: settings.heroSecondaryCta || defaults.heroSecondaryCta,
      freeConsultationAlert: settings.freeConsultationAlert || defaults.freeConsultationAlert,
      formShowAge: settings.formShowAge !== undefined ? settings.formShowAge : defaults.formShowAge,
      formShowBodyStats: settings.formShowBodyStats !== undefined ? settings.formShowBodyStats : defaults.formShowBodyStats,
      formShowWhatsApp: settings.formShowWhatsApp !== undefined ? settings.formShowWhatsApp : defaults.formShowWhatsApp,

      formMotivationQuestion: settings.formMotivationQuestion || defaults.formMotivationQuestion,
      formOutcomeQuestion: settings.formOutcomeQuestion || defaults.formOutcomeQuestion,
      formStruggleQuestion: settings.formStruggleQuestion || defaults.formStruggleQuestion,
      formPreviousQuestion: settings.formPreviousQuestion || defaults.formPreviousQuestion,
      formGoalQuestion: settings.formGoalQuestion || defaults.formGoalQuestion,
      formSourceQuestion: settings.formSourceQuestion || defaults.formSourceQuestion,

      heroTitleLine1: settings.heroTitleLine1 || defaults.heroTitleLine1,
      heroTitleLine2: settings.heroTitleLine2 || defaults.heroTitleLine2,
      heroTitleLine3: settings.heroTitleLine3 || defaults.heroTitleLine3,
      heroDescription: settings.heroDescription || defaults.heroDescription,
      heroImage: settings.heroImage || defaults.heroImage,
      heroStat1Value: settings.heroStat1Value !== undefined ? settings.heroStat1Value : defaults.heroStat1Value,
      heroStat1Suffix: settings.heroStat1Suffix || defaults.heroStat1Suffix,
      heroStat1Label: settings.heroStat1Label || defaults.heroStat1Label,
      heroStat2Value: settings.heroStat2Value !== undefined ? settings.heroStat2Value : defaults.heroStat2Value,
      heroStat2Suffix: settings.heroStat2Suffix || defaults.heroStat2Suffix,
      heroStat2Label: settings.heroStat2Label || defaults.heroStat2Label,
      heroStat3Value: settings.heroStat3Value !== undefined ? settings.heroStat3Value : defaults.heroStat3Value,
      heroStat3Suffix: settings.heroStat3Suffix || defaults.heroStat3Suffix,
      heroStat3Label: settings.heroStat3Label || defaults.heroStat3Label,

      trustBarItems: settings.trustBarItems,

      aboutTitle: settings.aboutTitle || defaults.aboutTitle,
      aboutSubtitle: settings.aboutSubtitle || defaults.aboutSubtitle,
      aboutParagraph1: settings.aboutParagraph1 || defaults.aboutParagraph1,
      aboutParagraph2: settings.aboutParagraph2 || defaults.aboutParagraph2,
      aboutTags: settings.aboutTags && settings.aboutTags.length > 0 ? settings.aboutTags : defaults.aboutTags,
      aboutStatValue: settings.aboutStatValue || defaults.aboutStatValue,
      aboutStatLabel: settings.aboutStatLabel || defaults.aboutStatLabel,
      aboutImage: settings.aboutImage || defaults.aboutImage,

      personalTitle: settings.personalTitle || defaults.personalTitle,
      personalSubtitle: settings.personalSubtitle || defaults.personalSubtitle,
      personalDescription: settings.personalDescription || defaults.personalDescription,
      personalIncludes: settings.personalIncludes && settings.personalIncludes.length > 0 ? settings.personalIncludes : defaults.personalIncludes,
      personalIdealFor: settings.personalIdealFor && settings.personalIdealFor.length > 0 ? settings.personalIdealFor : defaults.personalIdealFor,
      personalImage: settings.personalImage || defaults.personalImage,

      onlineTitle: settings.onlineTitle || defaults.onlineTitle,
      onlineSubtitle: settings.onlineSubtitle || defaults.onlineSubtitle,
      onlineDescription: settings.onlineDescription || defaults.onlineDescription,
      onlineFeatures: settings.onlineFeatures && settings.onlineFeatures.length > 0 ? settings.onlineFeatures : defaults.onlineFeatures,
      onlineImage: settings.onlineImage || defaults.onlineImage,

      onlineLandingImage: settings.onlineLandingImage || undefined,
      onlineLandingEyebrow: settings.onlineLandingEyebrow || defaults.onlineLandingEyebrow,
      onlineLandingHeadline1: settings.onlineLandingHeadline1 || defaults.onlineLandingHeadline1,
      onlineLandingHeadlineAccent: settings.onlineLandingHeadlineAccent || defaults.onlineLandingHeadlineAccent,
      onlineLandingHeadline2: settings.onlineLandingHeadline2 || defaults.onlineLandingHeadline2,
      onlineLandingSubtitle: settings.onlineLandingSubtitle || defaults.onlineLandingSubtitle,
      onlineLandingHeroCta: settings.onlineLandingHeroCta || defaults.onlineLandingHeroCta,
      onlineLandingHeroStatTag: settings.onlineLandingHeroStatTag || defaults.onlineLandingHeroStatTag,
      onlineLandingHeroStatName: settings.onlineLandingHeroStatName || defaults.onlineLandingHeroStatName,
      onlineLandingHeroStatValue: settings.onlineLandingHeroStatValue || defaults.onlineLandingHeroStatValue,
      onlineLandingBadge1: settings.onlineLandingBadge1 || defaults.onlineLandingBadge1,
      onlineLandingBadge2: settings.onlineLandingBadge2 || defaults.onlineLandingBadge2,
      onlineLandingBadge3: settings.onlineLandingBadge3 || defaults.onlineLandingBadge3,
      onlineOfferBadge: settings.onlineOfferBadge || defaults.onlineOfferBadge,
      onlineOfferTitle: settings.onlineOfferTitle || defaults.onlineOfferTitle,
      onlineOfferDurationLabel: settings.onlineOfferDurationLabel || defaults.onlineOfferDurationLabel,
      onlineOfferDescription: settings.onlineOfferDescription || defaults.onlineOfferDescription,
      onlineOfferHighlights:
        settings.onlineOfferHighlights && settings.onlineOfferHighlights.length > 0
          ? settings.onlineOfferHighlights
          : defaults.onlineOfferHighlights,
      enrollHighlights:
        settings.enrollHighlights && settings.enrollHighlights.length > 0
          ? settings.enrollHighlights
          : defaults.enrollHighlights,
      onlineLandingInclusionsTitle: settings.onlineLandingInclusionsTitle || defaults.onlineLandingInclusionsTitle,
      onlineLandingPortalTitle: settings.onlineLandingPortalTitle || defaults.onlineLandingPortalTitle,
      onlineLandingPortalDescription: settings.onlineLandingPortalDescription || defaults.onlineLandingPortalDescription,

      contactTitle: settings.contactTitle || defaults.contactTitle,
      contactDescription: settings.contactDescription || defaults.contactDescription,
    };
  } catch (error) {
    console.warn("Failed to fetch Site Settings from Sanity, falling back to defaults:", error);
    return defaults;
  }
}

// 6. Hybrid Google Reviews (Sanity historical archive + live Google Places API v1 with 24h Places cache)
const REVIEWS_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let cachedPlacesData: {
  liveReviews: GoogleReview[];
  averageRating: number | null;
  totalCount: number | null;
} | null = null;
let placesCacheExpiry = 0;

function makeReviewDedupeKey(r: Pick<GoogleReview, "author" | "text">): string {
  const cleanAuthor = r.author.trim().toLowerCase().replace(/\s+/g, " ");
  const cleanText = r.text.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 120);
  return `${cleanAuthor}::${cleanText}`;
}

function makeSanityReviewDocId(r: GoogleReview): string {
  const key = makeReviewDedupeKey(r);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `greview-${(hash >>> 0).toString(36)}`;
}

interface SanityReviewsState {
  reviews: GoogleReview[];
  meta: {
    averageRating?: number | null;
    totalCount?: number | null;
    lastSyncedAt?: string | null;
  } | null;
}

function getSanityWriteClient() {
  const writeToken = process.env.SANITY_API_TOKEN?.trim();
  if (!writeToken || !projectId) return null;
  return createClient({
    projectId,
    dataset,
    apiVersion: "2024-03-11",
    token: writeToken,
    useCdn: false,
  });
}

async function getSanityArchivedState(): Promise<SanityReviewsState> {
  if (!client) return { reviews: [], meta: null };
  try {
    const data = await client.fetch<SanityReviewsState>(
      `{
        "reviews": *[_type == "googleReview"] | order(order asc, _createdAt desc) [0...100] {
          author,
          "avatar": coalesce(avatarUrl, avatar.asset->url),
          rating,
          timeDescription,
          text
        },
        "meta": *[_id == "googleReviewsMeta"][0] {
          averageRating,
          totalCount,
          lastSyncedAt
        }
      }`,
    );
    const rows = Array.isArray(data?.reviews)
      ? data.reviews.filter((r) => Boolean(r?.author && r?.text))
      : [];
    return { reviews: rows, meta: data?.meta || null };
  } catch (error) {
    console.warn("Failed to fetch archived Google reviews from Sanity:", error);
    return { reviews: [], meta: null };
  }
}

async function saveGoogleReviewsSyncState(
  liveReviews: GoogleReview[],
  existingKeys: Set<string>,
  averageRating: number | null,
  totalCount: number | null,
): Promise<void> {
  const writeClient = getSanityWriteClient();
  if (!writeClient) return;

  try {
    const missing = liveReviews.filter((r) => r.text.trim() && !existingKeys.has(makeReviewDedupeKey(r)));
    for (const review of missing) {
      await writeClient.createIfNotExists({
        _id: makeSanityReviewDocId(review),
        _type: "googleReview",
        author: review.author,
        avatarUrl: review.avatar || "",
        rating: review.rating || 5,
        timeDescription: review.timeDescription || "Verified on Google",
        text: review.text,
      });
    }

    await writeClient.createOrReplace({
      _id: "googleReviewsMeta",
      _type: "googleReviewMeta",
      averageRating,
      totalCount,
      lastSyncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn("Could not save Google review sync state to Sanity:", error);
  }
}

export async function getGoogleReviewsSummary(): Promise<GoogleReviewsSummary> {
  const now = Date.now();
  const { reviews: archivedReviews, meta } = await getSanityArchivedState();

  const lastSyncedMs = meta?.lastSyncedAt ? Date.parse(meta.lastSyncedAt) : NaN;
  const isSanityCacheFresh =
    Number.isFinite(lastSyncedMs) &&
    now - lastSyncedMs < REVIEWS_CACHE_TTL_MS &&
    archivedReviews.length > 0;

  let liveReviews: GoogleReview[] = [];
  let averageRating: number | null =
    typeof meta?.averageRating === "number" ? meta.averageRating : null;
  let totalCount: number | null =
    typeof meta?.totalCount === "number" ? meta.totalCount : null;

  if (isSanityCacheFresh) {
    return {
      reviews: archivedReviews.slice(0, 100),
      averageRating,
      totalCount,
    };
  }

  if (cachedPlacesData && now < placesCacheExpiry) {
    ({ liveReviews, averageRating, totalCount } = cachedPlacesData);
  } else {
    const apiKey = (
      process.env.GOOGLE_PLACES_API_KEY ||
      import.meta.env.VITE_GOOGLE_PLACES_API_KEY ||
      ""
    ).trim();
    const placeId = (
      process.env.GOOGLE_PLACE_ID ||
      import.meta.env.VITE_GOOGLE_PLACE_ID ||
      ""
    ).trim();

    if (apiKey && placeId) {
      try {
        const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
        const res = await fetch(url, {
          headers: {
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask": "reviews,rating,userRatingCount",
          },
        });

        if (!res.ok) {
          throw new Error(`Google Places API returned status ${res.status}`);
        }

        const data = (await res.json()) as {
          rating?: number;
          userRatingCount?: number;
          reviews?: Array<{
            authorAttribution?: { displayName?: string; photoUri?: string };
            rating?: number;
            relativePublishTimeDescription?: string;
            text?: { text?: string };
          }>;
        };

        if (typeof data.rating === "number") averageRating = data.rating;
        if (typeof data.userRatingCount === "number") totalCount = data.userRatingCount;

        if (Array.isArray(data.reviews)) {
          liveReviews = data.reviews
            .map((r) => ({
              author: r.authorAttribution?.displayName || "Google Reviewer",
              avatar: r.authorAttribution?.photoUri || "",
              rating: r.rating || 5,
              timeDescription: r.relativePublishTimeDescription || "Verified on Google",
              text: r.text?.text || "",
            }))
            .filter((r) => r.text.trim().length > 0);
        }

        cachedPlacesData = { liveReviews, averageRating, totalCount };
        placesCacheExpiry = now + REVIEWS_CACHE_TTL_MS;

        const archivedKeys = new Set(archivedReviews.map(makeReviewDedupeKey));
        await saveGoogleReviewsSyncState(liveReviews, archivedKeys, averageRating, totalCount);
      } catch (error) {
        console.error("Failed to fetch Google reviews from Places API:", error);
      }
    }
  }

  // Merge live Places API reviews first + archived Sanity historical reviews without duplicates
  const seen = new Set<string>();
  const merged: GoogleReview[] = [];
  for (const r of liveReviews) {
    const key = makeReviewDedupeKey(r);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(r);
    }
  }

  for (const r of archivedReviews) {
    const key = makeReviewDedupeKey(r);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(r);
    }
  }

  // Always include verified historical Google reviews baseline so client-side navigation or unseeded dev never renders empty
  for (const r of VERIFIED_GOOGLE_REVIEWS) {
    const key = makeReviewDedupeKey(r);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(r);
    }
  }

  const finalList = merged.slice(0, 100);
  const resolvedAvg =
    averageRating ??
    (finalList.length > 0
      ? Number(
          (
            finalList.reduce((acc, item) => acc + (item.rating || 5), 0) /
            finalList.length
          ).toFixed(1),
        )
      : null);

  return {
    reviews: finalList,
    averageRating: resolvedAvg,
    totalCount: totalCount ?? (finalList.length > 0 ? finalList.length : null),
  };
}

export async function getGoogleReviews(): Promise<GoogleReview[]> {
  const summary = await getGoogleReviewsSummary();
  return summary.reviews;
}

// 7. Consolidated fetching function
export async function getSanityContent(): Promise<PageContent> {
  const [faqs, testimonials, transformations, services, settings, reviewSummary, coachingPricing] =
    await Promise.all([
      getFaqs(),
      getTestimonials(),
      getTransformations(),
      getServices(),
      getSiteSettings(),
      getGoogleReviewsSummary(),
      resolveLiveCoachingPricing(),
    ]);

  return {
    faqs,
    testimonials,
    transformations,
    services,
    settings,
    googleReviews: reviewSummary.reviews,
    googleRating: reviewSummary.averageRating,
    googleReviewCount: reviewSummary.totalCount,
    coachingPricing,
  };
}

export interface MacroLeadArchiveRecord {
  fullName: string;
  email: string;
  whatsapp: string;
  privacyConsent: boolean;
  consentTimestamp: string;
  goal: string;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  tdee: number;
  inputsSummary: string;
}

export async function saveMacroLeadToSanity(
  lead: MacroLeadArchiveRecord,
): Promise<{ ok: boolean; skipped?: boolean }> {
  const writeClient = getSanityWriteClient();
  if (!writeClient) {
    return { ok: false, skipped: true };
  }
  try {
    await writeClient.create({
      _type: "macroLead",
      ...lead,
    });
    return { ok: true };
  } catch (err) {
    console.warn("Failed to archive macro lead to Sanity:", err);
    return { ok: false };
  }
}

export async function listMacroLeadsFromSanity(): Promise<MacroLeadArchiveRecord[]> {
  const readClient = getSanityWriteClient() || client;
  if (!readClient) return [];
  try {
    const docs = await readClient.fetch<MacroLeadArchiveRecord[]>(
      `*[_type == "macroLead"] | order(consentTimestamp desc, _createdAt desc) [0...5000] {
        fullName,
        email,
        whatsapp,
        privacyConsent,
        consentTimestamp,
        goal,
        targetCalories,
        proteinGrams,
        carbsGrams,
        fatGrams,
        tdee,
        inputsSummary
      }`,
    );
    return Array.isArray(docs) ? docs : [];
  } catch (err) {
    console.warn("Failed to list macro leads from Sanity:", err);
    return [];
  }
}
