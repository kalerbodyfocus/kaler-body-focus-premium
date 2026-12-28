import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import {
  ConsultationSlotPicker,
  detectVisitorTimeZone,
  EASE_LUXURY,
  formatFullSlot,
  NZ_TZ,
  type BookingSlot,
} from "./ConsultationSlotPicker";
import { PhoneInput } from "./PhoneInput";
import { validatePhoneNumber, formatFullPhoneNumber } from "@/lib/countries";
import { trackFormStart, trackCompletedBooking } from "@/lib/analytics";

const GOALS = [
  "Lose fat",
  "Build muscle",
  "Get stronger",
  "A bit of everything",
] as const;

const OBSTACLES = [
  "Time",
  "Food",
  "Consistency",
  "No clear plan",
] as const;

const LANGUAGES = ["English", "Punjabi", "Hindi"] as const;

const bookingPreFormSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  whatsappCountryCode: z.string().trim().min(2).max(4),
  whatsappNumber: z.string().trim().min(4, "WhatsApp number is required").max(25),
  age: z.string().trim().min(1, "Age is required").max(5),
  weight: z.string().trim().min(1, "Weight is required").max(15),
  height: z.string().trim().min(1, "Height is required").max(15),
  goal: z.string().min(1, "Please select your main goal"),
  obstacle: z.string().min(1, "Please select your biggest obstacle"),
  preferredLanguage: z.string().min(1, "Please choose your preferred language"),
  _hp: z.string().max(0).optional(),
});

type FormState = z.infer<typeof bookingPreFormSchema>;

interface BookingResult {
  uid: string;
  startTime: string;
  meetingUrl?: string;
  rescheduleUrl?: string;
}

export function OnlineCoachingBooking({
  coachingPriceDisplay = "NZ$350",
}: {
  coachingPriceDisplay?: string;
}) {
  const [step, setStep] = useState<"slots" | "form" | "confirmed">("slots");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [rawSlots, setRawSlots] = useState<BookingSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const detectedTimeZone = useMemo(() => detectVisitorTimeZone(), []);
  const [selectedTimeZone, setSelectedTimeZone] = useState<string>(detectedTimeZone);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmedData, setConfirmedData] = useState<{
    nzLabel: string;
    localLabel: string;
    booking: BookingResult | null;
  } | null>(null);

  const formStartedRef = useRef(false);

  const activeTimeZone = selectedTimeZone || detectedTimeZone || NZ_TZ;
  const isViewingNz = activeTimeZone === NZ_TZ;

  const [form, setForm] = useState<FormState>({
    fullName: "",
    email: "",
    whatsappCountryCode: "NZ",
    whatsappNumber: "",
    age: "",
    weight: "",
    height: "",
    goal: "",
    obstacle: "",
    preferredLanguage: "English",
    _hp: "",
  });

  const handleFirstInteraction = () => {
    if (!formStartedRef.current) {
      formStartedRef.current = true;
      trackFormStart("online_coaching");
    }
  };

  const fetchSlots = async () => {
    setSlotsLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/booking-slots", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Unable to load open times right now.");
      }
      const map = (json.slotsByDate || {}) as Record<string, BookingSlot[]>;
      const flat: BookingSlot[] = Object.values(map).flat();
      setRawSlots(flat);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load available slots.");
    } finally {
      setSlotsLoading(false);
    }
  };

  useEffect(() => {
    if (step === "slots") {
      fetchSlots();
    }
  }, [step]);

  const handleContinueFromSlots = () => {
    if (!selectedSlot) return;
    setErrorMsg("");
    setStep("form");
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setFieldErrors({});

    if (!selectedSlot) {
      setStep("slots");
      return;
    }

    const parsed = bookingPreFormSchema.safeParse(form);
    const nextErrors: Record<string, string> = {};

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    if (
      form.whatsappNumber.trim() &&
      !validatePhoneNumber(form.whatsappNumber, form.whatsappCountryCode)
    ) {
      nextErrors.whatsappNumber = "Please enter a valid WhatsApp number for this country.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setBookingLoading(true);
    const formattedWhatsApp = formatFullPhoneNumber(
      form.whatsappNumber,
      form.whatsappCountryCode,
    );

    try {
      const res = await fetch("/api/book-consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _hp: form._hp || "",
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          whatsapp: formattedWhatsApp,
          age: form.age.trim(),
          weight: form.weight.trim(),
          height: form.height.trim(),
          goal: form.goal,
          obstacle: form.obstacle,
          preferredLanguage: form.preferredLanguage,
          slotStart: selectedSlot.start,
          visitorTimeZone: activeTimeZone,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        if (res.status === 409) {
          setSelectedSlot(null);
          setStep("slots");
        }
        throw new Error(data.error || "Unable to complete booking. Please try another slot.");
      }

      trackCompletedBooking({
        goal: form.goal,
        language: form.preferredLanguage,
      });

      setConfirmedData({
        nzLabel: data.nzSlotLabel || formatFullSlot(selectedSlot.start, NZ_TZ),
        localLabel: data.localSlotLabel || formatFullSlot(selectedSlot.start, activeTimeZone),
        booking: data.booking || null,
      });
      setStep("confirmed");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not confirm your slot. Please try again.",
      );
    } finally {
      setBookingLoading(false);
    }
  };

  const stripeUrl =
    (import.meta.env.VITE_STRIPE_COACHING_LINK as string | undefined)?.trim() || "";

  return (
    <section id="book-consultation" className="py-14 md:py-24 scroll-mt-20">
      <div className="container-px max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-8 md:mb-10">
          <span className="eyebrow">2-Step Consultation Booking</span>
          <h2 className="mt-3 font-display font-black text-3xl sm:text-5xl leading-tight">
            Reserve Your Free <span className="text-gold-gradient">30-Min Strategy Call</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-foreground/70">
            1-on-1 Google Meet with Coach Ranjit in English, Punjabi, or Hindi.
          </p>
        </div>

        {/* Sleek Stepped Indicator */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mb-6 text-xs font-medium">
          {[
            { key: "slots", num: "01", label: "Select Date & Time" },
            { key: "form", num: "02", label: "Your Details" },
            { key: "confirmed", num: "03", label: "Confirmed" },
          ].map((item, idx) => {
            const stepOrder = { slots: 0, form: 1, confirmed: 2 };
            const active = stepOrder[step] === idx;
            const passed = stepOrder[step] > idx;
            return (
              <div key={item.key} className="flex items-center gap-3 sm:gap-4">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors ${
                    active
                      ? "border-white/25 bg-white/[0.06] text-foreground"
                      : passed
                        ? "border-gold/30 bg-gold/10 text-gold"
                        : "border-white/[0.06] text-muted-foreground"
                  }`}
                >
                  <span className="font-mono text-[11px] text-gold">
                    {passed ? <Check className="w-3.5 h-3.5" /> : item.num}
                  </span>
                  <span>{item.label}</span>
                </div>
                {idx < 2 && <span className="w-4 sm:w-8 h-px bg-white/10" />}
              </div>
            );
          })}
        </div>

        {/* Obsidian Glass Container */}
        <div className="relative rounded-2xl bg-[#0B0B0E]/95 border border-white/[0.09] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/45 to-transparent" />

          <AnimatePresence mode="wait">
            {step === "slots" && (
              <motion.div
                key="step-slots"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.35, ease: EASE_LUXURY }}
              >
                <ConsultationSlotPicker
                  rawSlots={rawSlots}
                  slotsLoading={slotsLoading}
                  selectedSlot={selectedSlot}
                  onSelectSlot={(slot) => {
                    setErrorMsg("");
                    setSelectedSlot(slot);
                  }}
                  activeTimeZone={activeTimeZone}
                  detectedTimeZone={detectedTimeZone}
                  onChangeTimeZone={setSelectedTimeZone}
                  submitting={false}
                  errorMsg={errorMsg}
                  onConfirm={handleContinueFromSlots}
                  confirmPrefix="Continue with"
                />
              </motion.div>
            )}

            {step === "form" && (
              <motion.form
                key="step-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.35, ease: EASE_LUXURY }}
                onSubmit={handleSubmitBooking}
                noValidate
                className="p-5 sm:p-8 md:p-10 space-y-6"
              >
                {selectedSlot && (
                  <div className="rounded-xl bg-white/[0.03] border border-gold/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <Calendar className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                      <div className="min-w-0 text-xs sm:text-sm">
                        <div className="text-[10px] uppercase tracking-widest text-gold font-semibold">
                          Selected Consultation Time
                        </div>
                        <div className="font-semibold text-white mt-0.5">
                          {formatFullSlot(selectedSlot.start, activeTimeZone)}
                        </div>
                        {!isViewingNz && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            Coach NZ Time: {formatFullSlot(selectedSlot.start, NZ_TZ)}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg("");
                        setStep("slots");
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:underline shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Change Time
                    </button>
                  </div>
                )}

                {/* Honeypot */}
                <input
                  type="text"
                  value={form._hp}
                  onChange={(e) => setForm({ ...form, _hp: e.target.value })}
                  aria-hidden="true"
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                />

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                      Full Name <span className="text-gold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Harman Singh"
                      value={form.fullName}
                      onFocus={handleFirstInteraction}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="mt-2 w-full bg-white/[0.03] border border-white/[0.09] rounded-xl px-4 h-12 text-sm focus:border-gold/70 focus:bg-white/[0.05] focus:outline-none transition-all"
                    />
                    {fieldErrors.fullName && (
                      <span className="text-[11px] text-red-400 mt-1 block">
                        {fieldErrors.fullName}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                      Email Address <span className="text-gold">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="For Google Meet invite & reschedule link"
                      value={form.email}
                      onFocus={handleFirstInteraction}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-2 w-full bg-white/[0.03] border border-white/[0.09] rounded-xl px-4 h-12 text-sm focus:border-gold/70 focus:bg-white/[0.05] focus:outline-none transition-all"
                    />
                    {fieldErrors.email && (
                      <span className="text-[11px] text-red-400 mt-1 block">
                        {fieldErrors.email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 items-start">
                  <div className="min-w-0">
                    <PhoneInput
                      label="WhatsApp Number"
                      required
                      countryCode={form.whatsappCountryCode}
                      phoneNumber={form.whatsappNumber}
                      onChange={(cc, num) => {
                        handleFirstInteraction();
                        setForm({
                          ...form,
                          whatsappCountryCode: cc,
                          whatsappNumber: num,
                        });
                      }}
                      placeholder="22 074 9673"
                      error={fieldErrors.whatsappNumber}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 min-w-0">
                    <div className="min-w-0">
                      <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                        Age <span className="text-gold">*</span>
                      </label>
                      <input
                        type="number"
                        min={16}
                        max={90}
                        placeholder="29"
                        value={form.age}
                        onFocus={handleFirstInteraction}
                        onChange={(e) => setForm({ ...form, age: e.target.value })}
                        className="mt-2 w-full bg-white/[0.03] border border-white/[0.09] rounded-xl px-3 h-12 text-sm focus:border-gold/70 focus:bg-white/[0.05] focus:outline-none transition-all"
                      />
                      {fieldErrors.age && (
                        <span className="text-[11px] text-red-400 mt-1 block">Required</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                        Weight (kg) <span className="text-gold">*</span>
                      </label>
                      <input
                        type="number"
                        min={30}
                        max={300}
                        step="0.5"
                        placeholder="84"
                        value={form.weight}
                        onFocus={handleFirstInteraction}
                        onChange={(e) => setForm({ ...form, weight: e.target.value })}
                        className="mt-2 w-full bg-white/[0.03] border border-white/[0.09] rounded-xl px-3 h-12 text-sm focus:border-gold/70 focus:bg-white/[0.05] focus:outline-none transition-all"
                      />
                      {fieldErrors.weight && (
                        <span className="text-[11px] text-red-400 mt-1 block">Required</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                        Height (cm) <span className="text-gold">*</span>
                      </label>
                      <input
                        type="number"
                        min={100}
                        max={240}
                        placeholder="175"
                        value={form.height}
                        onFocus={handleFirstInteraction}
                        onChange={(e) => setForm({ ...form, height: e.target.value })}
                        className="mt-2 w-full bg-white/[0.03] border border-white/[0.09] rounded-xl px-3 h-12 text-sm focus:border-gold/70 focus:bg-white/[0.05] focus:outline-none transition-all"
                      />
                      {fieldErrors.height && (
                        <span className="text-[11px] text-red-400 mt-1 block">Required</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Main Goal */}
                <div>
                  <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                    Main Goal <span className="text-gold">*</span>
                  </label>
                  <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {GOALS.map((g) => {
                      const active = form.goal === g;
                      return (
                        <motion.button
                          key={g}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => {
                            handleFirstInteraction();
                            setForm({ ...form, goal: g });
                          }}
                          className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all text-center cursor-pointer ${
                            active
                              ? "border-gold/60 bg-gold/12 text-gold shadow-[0_0_20px_-6px_rgba(212,175,55,0.45)]"
                              : "border-white/[0.08] bg-white/[0.02] text-foreground/80 hover:border-white/20"
                          }`}
                        >
                          {g}
                        </motion.button>
                      );
                    })}
                  </div>
                  {fieldErrors.goal && (
                    <span className="text-[11px] text-red-400 mt-1 block">{fieldErrors.goal}</span>
                  )}
                </div>

                {/* Biggest Obstacle */}
                <div>
                  <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                    Biggest Obstacle <span className="text-gold">*</span>
                  </label>
                  <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {OBSTACLES.map((o) => {
                      const active = form.obstacle === o;
                      return (
                        <motion.button
                          key={o}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => {
                            handleFirstInteraction();
                            setForm({ ...form, obstacle: o });
                          }}
                          className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all text-center cursor-pointer ${
                            active
                              ? "border-gold/60 bg-gold/12 text-gold shadow-[0_0_20px_-6px_rgba(212,175,55,0.45)]"
                              : "border-white/[0.08] bg-white/[0.02] text-foreground/80 hover:border-white/20"
                          }`}
                        >
                          {o}
                        </motion.button>
                      );
                    })}
                  </div>
                  {fieldErrors.obstacle && (
                    <span className="text-[11px] text-red-400 mt-1 block">
                      {fieldErrors.obstacle}
                    </span>
                  )}
                </div>

                {/* Preferred Language */}
                <div>
                  <label className="text-[11px] uppercase tracking-widest text-muted-foreground block">
                    Preferred Language <span className="text-gold">*</span>
                  </label>
                  <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                    {LANGUAGES.map((lang) => {
                      const active = form.preferredLanguage === lang;
                      return (
                        <motion.button
                          key={lang}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => {
                            handleFirstInteraction();
                            setForm({ ...form, preferredLanguage: lang });
                          }}
                          className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all text-center cursor-pointer ${
                            active
                              ? "border-gold/60 bg-gold/12 text-gold shadow-[0_0_20px_-6px_rgba(212,175,55,0.45)]"
                              : "border-white/[0.08] bg-white/[0.02] text-foreground/80 hover:border-white/20"
                          }`}
                        >
                          {lang}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs sm:text-sm">
                    {errorMsg}
                  </div>
                )}

                <div className="pt-2 space-y-3">
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.985 }}
                    disabled={bookingLoading}
                    className="btn-gold btn-gold-hover w-full cursor-pointer"
                  >
                    {bookingLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Confirming Your Booking...
                      </>
                    ) : (
                      <>
                        Confirm Booking &amp; Send Meet Link <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.form>
            )}

            {step === "confirmed" && confirmedData && (
              <motion.div
                key="step-confirmed"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: EASE_LUXURY }}
                className="p-6 sm:p-10 text-center space-y-6"
              >
                <div className="w-16 h-16 rounded-full border border-gold/40 bg-gold/10 grid place-items-center mx-auto shadow-[0_0_30px_-5px_rgba(212,175,55,0.4)]">
                  <Check className="w-8 h-8 text-gold" />
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-gold font-bold">
                    <Sparkles className="w-3.5 h-3.5" /> Booking Confirmed
                  </span>
                  <h3 className="mt-2 font-display text-2xl sm:text-3xl font-black text-gold-gradient">
                    You&apos;re Booked In, {form.fullName.split(" ")[0]}!
                  </h3>
                  <p className="mt-2 text-sm text-foreground/75 max-w-md mx-auto">
                    Your Google Calendar invite, Google Meet link, and reschedule option have been
                    sent to <strong className="text-foreground">{form.email}</strong>.
                  </p>
                </div>

                <div className="max-w-lg mx-auto rounded-2xl bg-white/[0.03] border border-white/[0.08] p-5 text-left space-y-3 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-white">{confirmedData.nzLabel}</div>
                      {!isViewingNz && (
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Your Local Time: {confirmedData.localLabel}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Video className="w-4 h-4 text-gold shrink-0" />
                    <span>
                      {confirmedData.booking?.meetingUrl ? (
                        <a
                          href={confirmedData.booking.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gold hover:underline font-medium inline-flex items-center gap-1"
                        >
                          Join Google Meet Link <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        "Google Meet link attached in your calendar invite"
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-gold shrink-0" />
                    <span className="text-foreground/80">
                      Email &amp; WhatsApp reminders scheduled automatically
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {stripeUrl && (
                    <a
                      href={stripeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold btn-gold-hover text-sm"
                    >
                      Pay {coachingPriceDisplay} Now <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {confirmedData.booking?.rescheduleUrl && (
                    <a
                      href={confirmedData.booking.rescheduleUrl}
                      className="btn-ghost btn-ghost-hover text-xs"
                    >
                      Reschedule Time <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-gold" /> Zero-pressure 30-min call
          </span>
          <span>15-min buffer after every session</span>
          <span>Reschedule anytime with 4+ hrs notice</span>
        </div>
      </div>
    </section>
  );
}
