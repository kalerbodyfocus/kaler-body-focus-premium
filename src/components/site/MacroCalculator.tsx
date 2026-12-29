import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { PhoneInput } from "./PhoneInput";
import { SITE_CONFIG } from "@/config/site-config";
import { formatFullPhoneNumber, validatePhoneNumber } from "@/lib/countries";
import {
  ACTIVITY_OPTIONS,
  ADJUSTMENT_CONFIG,
  calculateMacroTargets,
  EXERCISE_PILLS,
  formatKcalNumber,
  formatOneDecimal,
  PROTEIN_CONFIG,
  type ActivityLevel,
  type GoalType,
  type MacroResult,
  type Sex,
} from "@/lib/macro-calculator";

interface MacroCalculatorProps {
  id?: string;
  standalone?: boolean;
  coachingPriceDisplay?: string;
}

export function MacroCalculator({
  id = "macro-calculator",
  standalone = false,
  coachingPriceDisplay = "NZ$350",
}: MacroCalculatorProps) {
  const uid = useId().replace(/:/g, "");
  const formRef = useRef<HTMLFormElement>(null);
  const ageRef = useRef<HTMLInputElement>(null);
  const weightRef = useRef<HTMLInputElement>(null);
  const heightRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const errorBoxRef = useRef<HTMLDivElement>(null);
  const resultsTitleRef = useRef<HTMLHeadingElement>(null);

  // Calculator body & goal inputs
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [sex, setSex] = useState<Sex | "">("");
  const [activity, setActivity] = useState<ActivityLevel | "">("");
  const [exerciseIndex, setExerciseIndex] = useState<number | null>(null);
  const [goal, setGoal] = useState<GoalType | "">("");
  const [chosenAdjustment, setChosenAdjustment] = useState<Partial<Record<GoalType, number>>>({});
  const [proteinPerKg, setProteinPerKg] = useState(1.6);
  const [fatPct, setFatPct] = useState(25);

  // Lead-unlock fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [waCountry, setWaCountry] = useState("NZ");
  const [waNumber, setWaNumber] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  // UI & submission state
  const [unlocked, setUnlocked] = useState(false);
  const [result, setResult] = useState<MacroResult | null>(null);
  const [stale, setStale] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [emailNotice, setEmailNotice] = useState<{ type: "ok" | "warn"; text: string } | null>(null);
  const [resendingCopy, setResendingCopy] = useState(false);

  const proteinRange = goal ? PROTEIN_CONFIG[goal] : PROTEIN_CONFIG.fatloss;
  const activeAdjustment =
    goal !== ""
      ? chosenAdjustment[goal] !== undefined
        ? chosenAdjustment[goal]!
        : ADJUSTMENT_CONFIG[goal].start
      : null;

  const scrollPref = (): ScrollBehavior =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

  function handleGoalSelect(nextGoal: GoalType) {
    setGoal(nextGoal);
    const range = PROTEIN_CONFIG[nextGoal];
    setProteinPerKg((prev) => (prev >= range.min && prev <= range.max ? prev : range.start));
  }

  function validateBodyAndCompute(live: boolean): { ok: true; res: MacroResult } | { ok: false } {
    const parsedAge = parseFloat(age);
    const parsedWeight = parseFloat(weight);
    const parsedHeight = parseFloat(height);

    const fail = (
      msg: string,
      field: string | null,
      focusEl?: HTMLElement | null,
    ): { ok: false } => {
      setInvalidField(field);
      setErrorMsg(msg);
      if (unlocked) setStale(true);
      if (!live) {
        if (focusEl) focusEl.focus();
        errorBoxRef.current?.scrollIntoView({ behavior: scrollPref(), block: "center" });
      }
      return { ok: false };
    };

    if (Number.isNaN(parsedAge) || parsedAge !== Math.round(parsedAge)) {
      return fail(
        "Please enter your age in whole years so we can work out your numbers.",
        "age",
        ageRef.current,
      );
    }
    if (parsedAge < 18) {
      return fail(
        "This calculator is for adults aged 18 and over. If you’re under 18, please talk to a parent or your doctor before changing how you eat — they’ll help you do it safely.",
        "age",
        ageRef.current,
      );
    }
    if (parsedAge > 80) {
      return fail(
        "This calculator is designed for ages 18–80. Please check with your doctor or a dietitian for advice that’s right for you.",
        "age",
        ageRef.current,
      );
    }
    if (Number.isNaN(parsedWeight) || parsedWeight < 35 || parsedWeight > 300) {
      return fail(
        "Please enter your current weight in kg (for example, 78 — not pounds). If that looks right and still won’t work, please check with your doctor first.",
        "weight",
        weightRef.current,
      );
    }
    if (Number.isNaN(parsedHeight) || parsedHeight < 120 || parsedHeight > 230) {
      return fail(
        parsedHeight > 0 && parsedHeight < 3
          ? "Please enter your height in centimetres (for example, 172 — not 1.72 metres)."
          : "Please enter your height in cm (for example, 172).",
        "height",
        heightRef.current,
      );
    }
    if (!sex) {
      return fail(
        "Please choose Male or Female — the BMR equation uses a different constant for each.",
        "sex",
      );
    }
    if (!activity) {
      return fail(
        "Please choose your daily activity level, not counting planned exercise.",
        "activity",
      );
    }
    if (exerciseIndex === null) {
      return fail("Please choose how often you exercise each week.", "exercise");
    }
    if (!goal) {
      return fail("Please choose your goal: fat loss, maintenance, or muscle gain.", "goal");
    }
    if (activeAdjustment === null) {
      return fail("Please choose a calorie adjustment for your goal.", "adjustment");
    }

    const computed = calculateMacroTargets({
      age: parsedAge,
      weight: parsedWeight,
      height: parsedHeight,
      sex,
      activity,
      exerciseIndex,
      goal,
      adjustmentPct: activeAdjustment,
      proteinPerKg,
      fatPct,
    });

    if (!computed.ok) {
      return fail(computed.message, computed.field || null);
    }

    setInvalidField(null);
    setErrorMsg("");
    setStale(false);
    setResult(computed.result);
    return { ok: true, res: computed.result };
  }

  // Live recalculation after initial unlock (no extra emails fired while dragging sliders)
  useEffect(() => {
    if (!unlocked) return;
    validateBodyAndCompute(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [age, weight, height, sex, activity, exerciseIndex, goal, activeAdjustment, proteinPerKg, fatPct]);

  async function dispatchLeadEmail(isResend = false) {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const trimmedWa = waNumber.trim();
    const fullWa = trimmedWa ? formatFullPhoneNumber(trimmedWa, waCountry) : "";

    const res = await fetch("/api/macro-lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        _hp: honeypot,
        fullName: cleanName,
        email: cleanEmail,
        whatsapp: fullWa,
        privacyConsent: true,
        age: Math.round(parseFloat(age)),
        weight: parseFloat(weight),
        height: parseFloat(height),
        sex,
        activity,
        exerciseIndex,
        goal,
        adjustmentPct: activeAdjustment,
        proteinPerKg: Math.round(proteinPerKg * 10) / 10,
        fatPct,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      visitorSent?: boolean;
      error?: string;
    };

    if (!res.ok || !data.success || data.visitorSent === false) {
      setEmailNotice({
        type: "warn",
        text:
          data.error ||
          "Targets unlocked on screen, though your automatic email copy could not be sent right now.",
      });
      return;
    }

    setEmailNotice({
      type: "ok",
      text: isResend
        ? `Updated macro copy emailed to ${cleanEmail}.`
        : `Unlocked! A copy of your targets was emailed to ${cleanEmail}.`,
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const bodyCheck = validateBodyAndCompute(false);
    if (!bodyCheck.ok) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    if (!cleanName) {
      setInvalidField("fullName");
      setErrorMsg("Please enter your full name to unlock and receive your targets.");
      nameRef.current?.focus();
      errorBoxRef.current?.scrollIntoView({ behavior: scrollPref(), block: "center" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setInvalidField("email");
      setErrorMsg("Please enter a valid email address so we can send your macro copy.");
      emailRef.current?.focus();
      errorBoxRef.current?.scrollIntoView({ behavior: scrollPref(), block: "center" });
      return;
    }
    if (waNumber.trim() && !validatePhoneNumber(waNumber, waCountry)) {
      setInvalidField("whatsapp");
      setErrorMsg("Please enter a valid WhatsApp number or leave it blank.");
      errorBoxRef.current?.scrollIntoView({ behavior: scrollPref(), block: "center" });
      return;
    }
    if (!privacyConsent) {
      setInvalidField("consent");
      setErrorMsg(
        "Please tick the privacy consent box so we can unlock and email your macro targets.",
      );
      consentRef.current?.focus();
      errorBoxRef.current?.scrollIntoView({ behavior: scrollPref(), block: "center" });
      return;
    }

    setInvalidField(null);
    setErrorMsg("");
    setSubmitting(true);

    try {
      await dispatchLeadEmail(false);
      setUnlocked(true);
      window.setTimeout(() => {
        resultsTitleRef.current?.scrollIntoView({ behavior: scrollPref(), block: "start" });
      }, 60);
    } catch {
      setUnlocked(true);
      setEmailNotice({
        type: "warn",
        text: "Your macro targets are unlocked below (network error sending your email copy).",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendCopy() {
    if (resendingCopy || !privacyConsent || stale) return;
    setResendingCopy(true);
    try {
      await dispatchLeadEmail(true);
    } catch {
      setEmailNotice({
        type: "warn",
        text: "Could not send updated email copy right now. Please try again.",
      });
    } finally {
      setResendingCopy(false);
    }
  }

  const proteinTrackPct =
    proteinRange.max > proteinRange.min
      ? ((proteinPerKg - proteinRange.min) / (proteinRange.max - proteinRange.min)) * 100
      : 0;
  const fatTrackPct = ((fatPct - 20) / 15) * 100;

  return (
    <section
      id={id}
      className={
        standalone
          ? "py-8 md:py-12"
          : "py-14 md:py-24 border-y border-white/[0.06] bg-surface/20 scroll-mt-20"
      }
    >
      <div className="container-px max-w-6xl mx-auto">
        {/* Header */}
        <header className="max-w-3xl">
          <p className="eyebrow inline-flex items-center gap-2.5">
            <span className="w-6 h-px bg-gold inline-block" /> Kaler Body Focus
          </p>
          {standalone ? (
            <h1 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl leading-[1.03] tracking-tight">
              Free Roti Plate <span className="text-gold-gradient">Macro Calculator</span>
            </h1>
          ) : (
            <h2 className="mt-4 font-display font-black text-4xl sm:text-5xl md:text-6xl leading-[1.03] tracking-tight">
              Free Roti Plate <span className="text-gold-gradient">Macro Calculator</span>
            </h2>
          )}
          <p className="mt-4 text-sm sm:text-base md:text-lg text-foreground/75 max-w-2xl leading-relaxed">
            An evidence-based estimate of your daily calories, protein, carbohydrates and fat —
            personalised to your body, daily activity, training and goal.
          </p>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Coaching languages">
            {["English", "Punjabi", "Hindi"].map((lang, i) => (
              <span
                key={lang}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-foreground/90"
              >
                {i === 0 ? "Coaching in " : ""}
                <strong className="text-gold-soft">{lang}</strong>
              </span>
            ))}
          </div>
        </header>

        {/* Main 2-Column Grid */}
        <div className="mt-8 md:mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] items-start">
          {/* ================= FORM ================= */}
          <section className="card-surface p-5 sm:p-7" aria-labelledby={`${uid}-form-title`}>
            <h2 id={`${uid}-form-title`} className="font-display font-black text-xl sm:text-2xl">
              Your details
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-foreground/65 mb-5">
              Answer honestly — these numbers set your estimated daily targets.
            </p>

            <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
              {errorMsg && (
                <div
                  ref={errorBoxRef}
                  role="alert"
                  className="rounded-xl border border-[#ff8a7a]/55 bg-[#ff8a7a]/10 px-4 py-3 text-sm font-semibold text-[#ffd9d2]"
                >
                  {errorMsg}
                </div>
              )}

              {/* Age, Weight, Height */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor={`${uid}-age`} className="block text-sm font-bold mb-1.5">
                    Age <small className="text-muted-foreground font-medium">(years)</small>
                  </label>
                  <input
                    ref={ageRef}
                    id={`${uid}-age`}
                    type="number"
                    inputMode="numeric"
                    min={18}
                    max={80}
                    step={1}
                    placeholder="32"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    aria-invalid={invalidField === "age"}
                    className={`w-full min-h-[52px] rounded-xl border bg-[#0e0e10] px-3.5 py-2.5 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-gold ${
                      invalidField === "age" ? "border-[#ff8a7a]" : "border-white/15"
                    }`}
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-weight`} className="block text-sm font-bold mb-1.5">
                    Current weight <small className="text-muted-foreground font-medium">(kg)</small>
                  </label>
                  <input
                    ref={weightRef}
                    id={`${uid}-weight`}
                    type="number"
                    inputMode="decimal"
                    min={35}
                    max={300}
                    step={0.1}
                    placeholder="78"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    aria-invalid={invalidField === "weight"}
                    className={`w-full min-h-[52px] rounded-xl border bg-[#0e0e10] px-3.5 py-2.5 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-gold ${
                      invalidField === "weight" ? "border-[#ff8a7a]" : "border-white/15"
                    }`}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor={`${uid}-height`} className="block text-sm font-bold mb-1.5">
                    Height <small className="text-muted-foreground font-medium">(cm)</small>
                  </label>
                  <input
                    ref={heightRef}
                    id={`${uid}-height`}
                    type="number"
                    inputMode="decimal"
                    min={120}
                    max={230}
                    step={0.1}
                    placeholder="172"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    aria-invalid={invalidField === "height"}
                    className={`w-full min-h-[52px] rounded-xl border bg-[#0e0e10] px-3.5 py-2.5 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-gold ${
                      invalidField === "height" ? "border-[#ff8a7a]" : "border-white/15"
                    }`}
                  />
                </div>
              </div>

              {/* Sex */}
              <fieldset>
                <legend className="text-sm font-bold mb-2">
                  Sex{" "}
                  <small className="text-muted-foreground font-medium">
                    (used by the BMR equation)
                  </small>
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { value: "male", label: "Male" },
                      { value: "female", label: "Female" },
                    ] as const
                  ).map((opt) => {
                    const active = sex === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-2.5 min-h-[48px] px-3.5 py-2.5 rounded-xl border cursor-pointer font-bold text-sm transition-colors ${
                          active
                            ? "border-gold bg-gold/15 text-foreground"
                            : "border-white/15 bg-[#0e0e10] text-foreground/75 hover:border-white/30"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`${uid}-sex`}
                          value={opt.value}
                          checked={active}
                          onChange={() => setSex(opt.value)}
                          className="accent-[#d4af37] w-4 h-4"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Daily activity level */}
              <fieldset>
                <legend className="text-sm font-bold mb-1">Daily activity level</legend>
                <p className="text-xs text-muted-foreground leading-relaxed mb-2.5">
                  Your normal day <strong className="text-foreground">outside planned exercise</strong>{" "}
                  — job, steps and general movement only. Do not count training here; it is added
                  separately below so it is not counted twice. If unsure, choose the lower option:
                  people commonly overestimate daily activity.
                </p>
                <div className="flex flex-col gap-2">
                  {ACTIVITY_OPTIONS.map((opt) => {
                    const active = activity === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-3 min-h-[48px] px-3.5 py-2.5 rounded-xl border cursor-pointer text-sm transition-colors ${
                          active
                            ? "border-gold bg-gold/15 text-foreground"
                            : "border-white/15 bg-[#0e0e10] text-foreground/80 hover:border-white/30"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`${uid}-activity`}
                          value={opt.value}
                          checked={active}
                          onChange={() => setActivity(opt.value)}
                          className="accent-[#d4af37] w-4 h-4 shrink-0"
                        />
                        <span className="font-bold">
                          {opt.label}{" "}
                          <small className="font-medium text-muted-foreground">{opt.note}</small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Exercise frequency */}
              <fieldset>
                <legend className="text-sm font-bold mb-1">Exercise frequency</legend>
                <p className="text-xs text-muted-foreground leading-relaxed mb-2.5">
                  Planned training sessions per week, separate from daily activity above. The
                  estimate assumes a typical session of about 45–60 minutes at
                  moderate-to-vigorous effort; much longer endurance sessions will use more, and
                  very light sessions less.
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXERCISE_PILLS.map((opt) => {
                    const active = exerciseIndex === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex-1 min-w-[96px] flex items-center gap-2 min-h-[46px] px-3 py-2 rounded-xl border cursor-pointer font-bold text-sm transition-colors ${
                          active
                            ? "border-gold bg-gold/15 text-foreground"
                            : "border-white/15 bg-[#0e0e10] text-foreground/75 hover:border-white/30"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`${uid}-exercise`}
                          value={opt.value}
                          checked={active}
                          onChange={() => setExerciseIndex(opt.value)}
                          className="accent-[#d4af37] w-4 h-4 shrink-0"
                        />
                        <span>
                          {opt.main}{" "}
                          {opt.sub && (
                            <small className="font-medium text-muted-foreground text-xs">
                              {opt.sub}
                            </small>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Your goal */}
              <fieldset>
                <legend className="text-sm font-bold mb-2">Your goal</legend>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { value: "fatloss", label: "Fat loss" },
                      { value: "maintain", label: "Maintenance" },
                      { value: "muscle", label: "Muscle gain" },
                    ] as const
                  ).map((opt) => {
                    const active = goal === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex-1 min-w-[115px] flex items-center gap-2 min-h-[48px] px-3.5 py-2 rounded-xl border cursor-pointer font-bold text-sm transition-colors ${
                          active
                            ? "border-gold bg-gold/15 text-foreground"
                            : "border-white/15 bg-[#0e0e10] text-foreground/75 hover:border-white/30"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`${uid}-goal`}
                          value={opt.value}
                          checked={active}
                          onChange={() => handleGoalSelect(opt.value)}
                          className="accent-[#d4af37] w-4 h-4 shrink-0"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Calorie adjustment */}
              <fieldset>
                <legend className="text-sm font-bold mb-2">
                  {goal ? ADJUSTMENT_CONFIG[goal].legend : "Calorie adjustment"}
                </legend>
                {!goal ? (
                  <p className="text-xs sm:text-sm text-muted-foreground border border-dashed border-white/15 rounded-xl px-4 py-3">
                    Choose your goal first — then pick how gentle or aggressive your calorie target
                    should be.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {ADJUSTMENT_CONFIG[goal].options.map((opt) => {
                      const active = activeAdjustment === opt.pct;
                      return (
                        <label
                          key={opt.pct}
                          className={`flex-1 min-w-[130px] flex items-center gap-2 min-h-[48px] px-3.5 py-2 rounded-xl border cursor-pointer font-bold text-sm transition-colors ${
                            active
                              ? "border-gold bg-gold/15 text-foreground"
                              : "border-white/15 bg-[#0e0e10] text-foreground/75 hover:border-white/30"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`${uid}-adjustment`}
                            value={opt.pct}
                            checked={active}
                            onChange={() =>
                              setChosenAdjustment((prev) => ({ ...prev, [goal]: opt.pct }))
                            }
                            className="accent-[#d4af37] w-4 h-4 shrink-0"
                          />
                          <span>
                            {opt.label}{" "}
                            <small className="font-medium text-muted-foreground text-xs">
                              {opt.note}
                            </small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>

              {/* Protein slider */}
              <fieldset>
                <div className="flex items-baseline justify-between gap-3 mb-1">
                  <label htmlFor={`${uid}-protein`} className="text-sm font-bold">
                    Protein target
                  </label>
                  <output
                    htmlFor={`${uid}-protein`}
                    className="font-display font-extrabold text-gold-soft text-sm whitespace-nowrap"
                  >
                    {formatOneDecimal(proteinPerKg)} g/kg
                  </output>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                  {goal ? PROTEIN_CONFIG[goal].label : "Choose your goal to set the protein range."}{" "}
                  The starting point is the lower end — move up within the range if you are leaner,
                  training hard, or hungrier in a deficit; stay lower if you carry more body fat or
                  are just starting out. If your BMI is above 30, protein is worked out from a capped
                  calculation weight so the target is not inflated by fat mass.
                </p>
                <input
                  id={`${uid}-protein`}
                  type="range"
                  min={proteinRange.min}
                  max={proteinRange.max}
                  step={0.1}
                  value={proteinPerKg}
                  onChange={(e) => setProteinPerKg(parseFloat(e.target.value))}
                  aria-valuetext={`${formatOneDecimal(proteinPerKg)} grams per kilogram`}
                  className="w-full h-3 rounded-full appearance-none cursor-pointer accent-[#d4af37]"
                  style={{
                    background: `linear-gradient(90deg, #d4af37 ${proteinTrackPct}%, #2b2b31 ${proteinTrackPct}%)`,
                  }}
                />
                <div className="flex justify-between text-[11px] font-bold text-muted-foreground mt-1">
                  <span>{formatOneDecimal(proteinRange.min)} g/kg</span>
                  <span>{formatOneDecimal(proteinRange.max)} g/kg</span>
                </div>
              </fieldset>

              {/* Fat slider */}
              <fieldset>
                <div className="flex items-baseline justify-between gap-3 mb-1">
                  <label htmlFor={`${uid}-fat`} className="text-sm font-bold">
                    Fat target
                  </label>
                  <output
                    htmlFor={`${uid}-fat`}
                    className="font-display font-extrabold text-gold-soft text-sm whitespace-nowrap"
                  >
                    {fatPct}% of calories
                  </output>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                  Set as a share of your daily calories (20–35%), then converted to grams. Choose
                  the level you can stick to — carbohydrates take up the remaining calories either
                  way.
                </p>
                <input
                  id={`${uid}-fat`}
                  type="range"
                  min={20}
                  max={35}
                  step={1}
                  value={fatPct}
                  onChange={(e) => setFatPct(parseInt(e.target.value, 10))}
                  aria-valuetext={`${fatPct} percent of calories`}
                  className="w-full h-3 rounded-full appearance-none cursor-pointer accent-[#d4af37]"
                  style={{
                    background: `linear-gradient(90deg, #d4af37 ${fatTrackPct}%, #2b2b31 ${fatTrackPct}%)`,
                  }}
                />
                <div className="flex justify-between text-[11px] font-bold text-muted-foreground mt-1">
                  <span>20%</span>
                  <span>35%</span>
                </div>
              </fieldset>

              {/* Lead Unlock Box */}
              <div className="rounded-2xl border border-gold/30 bg-[#0d0d10] p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold">
                  <Lock className="w-3.5 h-3.5" /> Unlock &amp; Receive Your Copy
                </div>
                <p className="text-xs text-foreground/70 -mt-2">
                  Enter your details below to unlock your calorie &amp; macro breakdown on screen
                  and automatically receive a copy in your inbox.
                </p>

                {/* Honeypot */}
                <input
                  type="text"
                  name="_hp"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="sr-only"
                  aria-hidden="true"
                />

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${uid}-name`} className="block text-xs font-bold mb-1.5">
                      Full Name <span className="text-gold">*</span>
                    </label>
                    <input
                      ref={nameRef}
                      id={`${uid}-name`}
                      type="text"
                      required
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      aria-invalid={invalidField === "fullName"}
                      className={`w-full min-h-[46px] rounded-xl border bg-[#0e0e10] px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold ${
                        invalidField === "fullName" ? "border-[#ff8a7a]" : "border-white/15"
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${uid}-email`} className="block text-xs font-bold mb-1.5">
                      Email Address <span className="text-gold">*</span>
                    </label>
                    <input
                      ref={emailRef}
                      id={`${uid}-email`}
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={invalidField === "email"}
                      className={`w-full min-h-[46px] rounded-xl border bg-[#0e0e10] px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold ${
                        invalidField === "email" ? "border-[#ff8a7a]" : "border-white/15"
                      }`}
                    />
                  </div>
                </div>

                <PhoneInput
                  label="WhatsApp Number (Optional)"
                  required={false}
                  countryCode={waCountry}
                  phoneNumber={waNumber}
                  placeholder="Optional — WhatsApp number"
                  onChange={(cc, num) => {
                    setWaCountry(cc);
                    setWaNumber(num);
                  }}
                  error={invalidField === "whatsapp" ? errorMsg : undefined}
                />

                <label
                  className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer text-xs leading-relaxed transition-colors ${
                    privacyConsent
                      ? "border-gold/40 bg-gold/5 text-foreground/90"
                      : invalidField === "consent"
                        ? "border-[#ff8a7a] bg-[#ff8a7a]/10 text-foreground"
                        : "border-white/10 bg-white/[0.02] text-foreground/75"
                  }`}
                >
                  <input
                    ref={consentRef}
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#d4af37] shrink-0"
                  />
                  <span>
                    I agree to the{" "}
                    <Link
                      to="/privacy-policy"
                      className="text-gold underline hover:text-gold-soft"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Privacy Policy
                    </Link>{" "}
                    and consent to Kaler Body Focus emailing me a copy of my macro targets and
                    sharing my results with Coach Ranjit for coaching follow-up via email or
                    WhatsApp.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-gold btn-gold-hover w-full !min-h-[58px] text-base font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Calculating &amp; Sending Copy...
                  </>
                ) : (
                  <>
                    {unlocked ? "Recalculate & Update Targets" : "Unlock & Calculate My Macros"}{" "}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-xs text-muted-foreground text-center">
                Free • Instant on-screen targets + automatic email copy • Takes under a minute
              </p>
            </form>
          </section>

          {/* ================= RESULTS ================= */}
          <div className="lg:sticky lg:top-24 space-y-5">
            <section className="card-surface p-5 sm:p-7" aria-labelledby={`${uid}-results-title`}>
              <h2
                ref={resultsTitleRef}
                id={`${uid}-results-title`}
                className="font-display font-black text-xl sm:text-2xl scroll-mt-24"
              >
                Your daily targets
              </h2>

              {!unlocked || !result ? (
                <div className="text-center py-6 px-2">
                  <div className="flex justify-center gap-3.5 flex-wrap" aria-hidden="true">
                    {[
                      { code: "P", label: "Protein", color: "text-[#d4af37]" },
                      { code: "C", label: "Carbs", color: "text-[#7fb069]" },
                      { code: "F", label: "Fat", color: "text-[#e08a5a]" },
                    ].map((d) => (
                      <span
                        key={d.code}
                        className="w-[74px] h-[74px] rounded-full border-2 border-white/15 bg-[#0e0e10] flex flex-col items-center justify-center font-bold text-xs"
                      >
                        <i className={`not-italic font-display text-xl leading-none ${d.color}`}>
                          {d.code}
                        </i>
                        <span className="mt-1 text-foreground/80">{d.label}</span>
                      </span>
                    ))}
                  </div>
                  <p className="mt-5 text-sm text-foreground/70 max-w-sm mx-auto leading-relaxed">
                    Fill in your details and tap{" "}
                    <strong className="text-foreground">“Unlock &amp; Calculate My Macros”</strong>{" "}
                    — your estimated daily calories, protein, carbohydrates and fat will appear
                    here, with the percentage of calories from each.
                  </p>
                </div>
              ) : (
                <div className={`mt-4 transition-opacity ${stale ? "opacity-55" : "opacity-100"}`}>
                  {stale && (
                    <p className="mb-3 rounded-xl border border-[#ff8a7a]/55 bg-[#ff8a7a]/10 px-3.5 py-2.5 text-xs font-bold text-[#ffd9d2]">
                      Your details have changed and the targets below are out of date. Fix the
                      highlighted detail, then calculate again.
                    </p>
                  )}

                  {emailNotice && (
                    <div
                      className={`mb-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                        emailNotice.type === "ok"
                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                          : "border-amber-500/35 bg-amber-500/10 text-amber-200"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{emailNotice.text}</span>
                    </div>
                  )}

                  <span className="inline-block rounded-full border border-gold/50 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-gold-soft mb-2.5">
                    Estimated targets
                  </span>

                  <p className="text-sm text-foreground/75 mb-4">
                    For <strong className="text-gold-soft">{result.goalLabel}</strong>, aim for about
                    this each day. Your estimated maintenance (TDEE) is{" "}
                    <strong className="text-gold-soft">{formatKcalNumber(result.tdee)} kcal</strong>.
                  </p>

                  {/* Daily Calorie Box */}
                  <div className="rounded-2xl border border-gold/50 bg-gold/10 py-4 px-4 text-center mb-3">
                    <div className="font-display font-black text-4xl sm:text-[2.6rem] leading-none text-gold-soft">
                      {formatKcalNumber(result.calories)}{" "}
                      <small className="text-base font-bold text-foreground/70">kcal / day</small>
                    </div>
                    <div className="mt-1.5 text-[11px] font-extrabold uppercase tracking-widest text-foreground/70">
                      Daily calorie target
                    </div>
                  </div>

                  {/* P / C / F Grid */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      {
                        label: "Protein",
                        mobileLabel: "Protein",
                        grams: result.protein,
                        pct: result.pcts[0],
                        kcal: result.proteinKcal,
                        cls: "text-[#d4af37]",
                      },
                      {
                        label: "Carbohydrates",
                        mobileLabel: "Carbs",
                        grams: result.carbs,
                        pct: result.pcts[1],
                        kcal: result.carbsKcal,
                        cls: "text-[#7fb069]",
                      },
                      {
                        label: "Fat",
                        mobileLabel: "Fat",
                        grams: result.fat,
                        pct: result.pcts[2],
                        kcal: result.fatKcal,
                        cls: "text-[#e08a5a]",
                      },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-white/10 bg-[#0e0e10] p-3 text-center min-w-0"
                      >
                        <div className="font-display font-black text-xl sm:text-2xl leading-none">
                          {formatKcalNumber(m.grams)}
                          <small className="text-xs font-bold text-muted-foreground"> g</small>
                        </div>
                        <div
                          className={`mt-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide ${m.cls}`}
                        >
                          <span className="sm:hidden">{m.mobileLabel}</span>
                          <span className="hidden sm:inline">{m.label}</span>
                        </div>
                        <div className="mt-1 text-xs font-bold text-foreground/80">
                          {m.pct} <span className="hidden sm:inline">of kcal</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatKcalNumber(m.kcal)} kcal
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Proportional Split Bar */}
                  <div
                    className="flex h-3.5 rounded-full overflow-hidden my-4 bg-[#0e0e10] border border-white/10"
                    aria-hidden="true"
                  >
                    <i
                      className="block h-full bg-[#d4af37]"
                      style={{ width: `${result.proteinPctNum}%` }}
                    />
                    <i
                      className="block h-full bg-[#7fb069]"
                      style={{ width: `${result.carbsPctNum}%` }}
                    />
                    <i
                      className="block h-full bg-[#e08a5a]"
                      style={{ width: `${result.fatPctNum}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-foreground/75">
                    <span>
                      <i className="inline-block w-2.5 h-2.5 rounded-sm bg-[#d4af37] mr-1.5 align-middle" />
                      Protein {result.pcts[0]}
                    </span>
                    <span>
                      <i className="inline-block w-2.5 h-2.5 rounded-sm bg-[#7fb069] mr-1.5 align-middle" />
                      Carbs {result.pcts[1]}
                    </span>
                    <span>
                      <i className="inline-block w-2.5 h-2.5 rounded-sm bg-[#e08a5a] mr-1.5 align-middle" />
                      Fat {result.pcts[2]}
                    </span>
                  </div>

                  {!stale && (
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={handleResendCopy}
                        disabled={resendingCopy}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline cursor-pointer disabled:opacity-60"
                      >
                        {resendingCopy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Mail className="w-3.5 h-3.5" />
                        )}
                        Email updated copy to {email.trim()}
                      </button>
                    </div>
                  )}

                  {/* Coaching CTA placed directly under macro results */}
                  <div
                    className="mt-5 rounded-2xl border border-gold/55 p-5 text-center"
                    style={{
                      background:
                        "linear-gradient(160deg, rgba(212,175,55,0.16), rgba(212,175,55,0.04) 60%), #151518",
                    }}
                  >
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-gold mb-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Online Coaching
                    </div>
                    <h3 className="font-display font-black text-lg sm:text-xl leading-snug text-foreground">
                      Want help hitting these targets?
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-foreground/80 leading-relaxed max-w-md mx-auto">
                      12-Week Online Coaching {coachingPriceDisplay} — personalised Trainerize
                      programme, nutrition guidance, weekly check-ins, WhatsApp support.
                    </p>
                    <Link to="/online-coaching" className="btn-gold btn-gold-hover w-full mt-4">
                      Book Free 30-Min Consultation <ArrowRight className="w-4 h-4" />
                    </Link>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Or{" "}
                      <a
                        href={SITE_CONFIG.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-gold hover:underline"
                      >
                        DM “FAT LOSS” on Instagram
                      </a>
                    </p>
                  </div>

                  {result.floorNote && (
                    <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-foreground/75 leading-relaxed">
                      {result.floorNote}
                    </p>
                  )}

                  <h3 className="font-display font-bold text-base mt-6 mb-2">
                    How your numbers were calculated
                  </h3>
                  <ul className="divide-y divide-white/10 text-xs sm:text-sm">
                    {result.breakdownRows.map((row) => (
                      <li
                        key={row.label}
                        className="py-2.5 flex justify-between items-baseline gap-4"
                      >
                        <span className="text-foreground/75 min-w-0">
                          <span className="font-semibold text-foreground/95">{row.label}</span>
                          {row.sublabel && (
                            <small className="block text-[11px] text-muted-foreground font-medium mt-0.5">
                              {row.sublabel}
                            </small>
                          )}
                        </span>
                        <span className="font-extrabold text-right whitespace-nowrap shrink-0">
                          {row.value}
                          {row.valueSub && (
                            <small className="block text-[11px] text-muted-foreground font-medium">
                              {row.valueSub}
                            </small>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
                    These are estimates, not exact measurements — real energy needs vary with body
                    composition, movement, sleep and training intensity, and self-reported activity
                    is often overestimated. Use them as a starting point, then adjust from your
                    weight trend, waist, performance and hunger over 2–3 weeks rather than from a
                    single day. Not suitable if you are pregnant, breastfeeding, under 18, or have a
                    history of disordered eating or a medical condition; please check with your
                    doctor or dietitian first.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Compact homepage teaser card linking visitors straight to the dedicated `/macro-calculator` page
 * without lengthening the homepage or competing with the consultation inquiry form.
 */
export function MacroCalculatorBanner() {
  return (
    <section
      id="macro-calculator"
      className="py-12 md:py-20 border-y border-white/[0.06] bg-surface/20 scroll-mt-20"
    >
      <div className="container-px">
        <div
          className="relative rounded-3xl border border-white/[0.08] p-6 sm:p-10 lg:p-12 overflow-hidden shadow-[0_28px_70px_-20px_rgba(0,0,0,0.9)]"
          style={{
            background:
              "radial-gradient(600px 320px at 90% 10%, rgba(212,175,55,0.12), transparent 65%), linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0)), #0B0B0E",
          }}
        >
          {/* Specular champagne-gold top hairline */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/60 to-transparent absolute top-0 inset-x-0" />

          <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-12 items-center">
            {/* Left: Editorial Copy + Primary CTA */}
            <div className="min-w-0">
              <span className="eyebrow inline-flex items-center gap-2.5">
                <span className="w-6 h-px bg-gold inline-block" />
                Free Nutrition Tool
              </span>

              <h2 className="mt-4 font-display font-black text-3xl sm:text-4xl lg:text-5xl leading-[1.05] tracking-tight">
                Free Roti Plate{" "}
                <span className="text-gold-gradient block sm:inline">Macro Calculator</span>
              </h2>

              <p className="mt-4 text-sm sm:text-base text-foreground/75 leading-relaxed max-w-xl">
                Stop guessing your daily intake. Get an evidence-based estimate of your daily
                calories, protein, carbs, and fat in under 60 seconds — tailored to your body,
                training schedule, and goal, with a copy emailed straight to your inbox.
              </p>

              <div className="mt-5 grid sm:grid-cols-3 gap-2.5 text-xs text-foreground/85">
                {[
                  "Daily Calories & TDEE",
                  "Custom Protein & Fat",
                  "Free Email Breakdown",
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                  >
                    <Check className="w-3.5 h-3.5 text-gold shrink-0" />
                    <span className="font-medium truncate">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-4">
                <Link
                  to="/macro-calculator"
                  className="btn-gold btn-gold-hover whitespace-nowrap"
                >
                  Calculate My Free Macros <ArrowRight className="w-4 h-4" />
                </Link>
                <span className="text-xs text-muted-foreground">
                  Takes under 60 seconds · English, Punjabi &amp; Hindi
                </span>
              </div>
            </div>

            {/* Right: Sleek Sample Macro Target Preview Widget */}
            <Link
              to="/macro-calculator"
              aria-label="Open Free Roti Plate Macro Calculator"
              className="group block rounded-2xl border border-gold/25 bg-[#070709]/95 p-5 sm:p-6 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] hover:border-gold/55 transition-all duration-300 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-gold font-bold">
                  <Sparkles className="w-3 h-3" /> Sample Daily Targets
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Fat Loss · Evidence-Based
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-gold/30 bg-gold/[0.07] px-4 py-3.5 flex items-baseline justify-between gap-3">
                <span className="text-[11px] uppercase tracking-wider font-bold text-foreground/75">
                  Daily Calorie Target
                </span>
                <span className="font-display font-black text-2xl sm:text-3xl text-gold-soft">
                  2,150 <small className="text-xs font-semibold text-foreground/65">kcal</small>
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {[
                  { label: "Protein", grams: "156 g", pct: "29.0%", color: "text-[#d4af37]" },
                  { label: "Carbs", grams: "229 g", pct: "42.6%", color: "text-[#7fb069]" },
                  { label: "Fat", grams: "68 g", pct: "28.4%", color: "text-[#e08a5a]" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-center"
                  >
                    <div className="font-display font-black text-base sm:text-lg text-white">
                      {item.grams}
                    </div>
                    <div className={`text-[10px] font-extrabold uppercase tracking-wider mt-0.5 ${item.color}`}>
                      {item.label}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{item.pct}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex h-2.5 rounded-full overflow-hidden bg-white/[0.04] border border-white/[0.06]">
                <span className="h-full bg-[#d4af37]" style={{ width: "29%" }} />
                <span className="h-full bg-[#7fb069]" style={{ width: "42.6%" }} />
                <span className="h-full bg-[#e08a5a]" style={{ width: "28.4%" }} />
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-muted-foreground group-hover:text-gold-soft transition-colors">
                <span>Mifflin-St Jeor + 2-Part TDEE</span>
                <span className="inline-flex items-center gap-1 font-semibold text-gold">
                  Open Calculator <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
