export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "very";
export type GoalType = "fatloss" | "maintain" | "muscle";

export interface MacroInput {
  age: number;
  weight: number;
  height: number;
  sex: Sex;
  activity: ActivityLevel;
  exerciseIndex: number; // 0..4
  goal: GoalType;
  adjustmentPct: number;
  proteinPerKg: number;
  fatPct: number;
}

export interface MacroBreakdownRow {
  label: string;
  sublabel?: string;
  value: string;
  valueSub?: string;
}

export interface MacroResult {
  bmr: number;
  bmi: number;
  capWeight: number;
  calcWeight: number;
  capped: boolean;
  dailyLifeFactor: number;
  dailyLifeKcal: number;
  sessionsPerWeek: number;
  sessionLabel: string;
  exerciseKcalPerDay: number;
  tdee: number;
  effectiveMultiplier: number;
  adjustmentPct: number;
  guardrail: number;
  unclampedTarget: number;
  guardrailApplied: boolean;
  calories: number;
  actualAdjustmentKcal: number;
  actualAdjustmentPct: number;
  proteinPerKg: number;
  protein: number;
  proteinKcal: number;
  fatPct: number;
  fat: number;
  fatKcal: number;
  carbs: number;
  carbsKcal: number;
  proteinPctNum: number;
  carbsPctNum: number;
  fatPctNum: number;
  pcts: [string, string, string];
  goalLabel: string;
  floorNote: string;
  breakdownRows: MacroBreakdownRow[];
}

export const DAILY_LIFE_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.25,
  light: 1.35,
  moderate: 1.5,
  very: 1.65,
};

export const ACTIVITY_OPTIONS: Array<{ value: ActivityLevel; label: string; note: string }> = [
  { value: "sedentary", label: "Mostly sitting", note: "desk job, few steps outside exercise" },
  { value: "light", label: "Lightly active", note: "on your feet some of the day" },
  { value: "moderate", label: "Active", note: "on your feet most of the day" },
  { value: "very", label: "Very physical", note: "manual labour, heavy daily work" },
];

export const SESSIONS_PER_WEEK = [0, 1.5, 3.5, 5.5, 7] as const;

export const SESSION_LABELS = [
  "no planned exercise",
  "1–2 sessions/week",
  "3–4 sessions/week",
  "5–6 sessions/week",
  "7+ sessions/week",
] as const;

export const EXERCISE_PILLS: Array<{ value: number; main: string; sub?: string }> = [
  { value: 0, main: "None" },
  { value: 1, main: "1–2", sub: "/ week" },
  { value: 2, main: "3–4", sub: "/ week" },
  { value: 3, main: "5–6", sub: "/ week" },
  { value: 4, main: "7+", sub: "/ week" },
];

export const SESSION_NET_KCAL_PER_KG = 3.5;

export const PROTEIN_CONFIG: Record<
  GoalType,
  { min: number; max: number; start: number; label: string }
> = {
  fatloss: { min: 1.6, max: 2.2, start: 1.6, label: "Fat loss range: 1.6–2.2 g/kg." },
  maintain: { min: 1.6, max: 2.0, start: 1.6, label: "Maintenance range: 1.6–2.0 g/kg." },
  muscle: { min: 1.6, max: 2.2, start: 1.6, label: "Muscle gain range: 1.6–2.2 g/kg." },
};

export const ADJUSTMENT_CONFIG: Record<
  GoalType,
  {
    legend: string;
    options: Array<{ pct: number; label: string; note: string }>;
    start: number;
  }
> = {
  fatloss: {
    legend: "Calorie deficit",
    options: [
      { pct: -10, label: "Gentle", note: "10% below maintenance" },
      { pct: -15, label: "Moderate", note: "15% below maintenance" },
      { pct: -20, label: "Faster", note: "20% below maintenance" },
    ],
    start: -15,
  },
  maintain: {
    legend: "Calorie adjustment",
    options: [{ pct: 0, label: "Maintenance", note: "eat at estimated TDEE" }],
    start: 0,
  },
  muscle: {
    legend: "Calorie surplus",
    options: [
      { pct: 5, label: "Lean", note: "5% above maintenance" },
      { pct: 10, label: "Moderate", note: "10% above maintenance" },
      { pct: 15, label: "Faster", note: "15% above maintenance" },
    ],
    start: 10,
  },
};

export function formatKcalNumber(n: number): string {
  return Math.round(n).toLocaleString("en-NZ");
}

export function formatOneDecimal(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1);
}

/**
 * Percentages rounded to 1 decimal that always sum to exactly 100.0.
 */
export function displayPercents(parts: [number, number, number]): [string, string, string] {
  const raw = parts.map((p) => p * 10);
  const floors = raw.map((p) => Math.floor(p));
  const remainder = 1000 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((p, i) => ({ i, frac: p - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder && k < order.length; k++) {
    floors[order[k].i] += 1;
  }
  return [
    `${(floors[0] / 10).toFixed(1)}%`,
    `${(floors[1] / 10).toFixed(1)}%`,
    `${(floors[2] / 10).toFixed(1)}%`,
  ];
}

export function calculateMacroTargets(
  input: MacroInput,
): { ok: true; result: MacroResult } | { ok: false; field?: "age" | "weight" | "height" | "protein"; message: string } {
  const { age, weight, height, sex, activity, exerciseIndex, goal, adjustmentPct, proteinPerKg, fatPct } =
    input;

  if (!Number.isFinite(age) || age !== Math.round(age)) {
    return {
      ok: false,
      field: "age",
      message: "Please enter your age in whole years so we can work out your numbers.",
    };
  }
  if (age < 18) {
    return {
      ok: false,
      field: "age",
      message:
        "This calculator is for adults aged 18 and over. If you’re under 18, please talk to a parent or your doctor before changing how you eat — they’ll help you do it safely.",
    };
  }
  if (age > 80) {
    return {
      ok: false,
      field: "age",
      message:
        "This calculator is designed for ages 18–80. Please check with your doctor or a dietitian for advice that’s right for you.",
    };
  }
  if (!Number.isFinite(weight) || weight < 35 || weight > 300) {
    return {
      ok: false,
      field: "weight",
      message:
        "Please enter your current weight in kg (for example, 78 — not pounds). If that looks right and still won’t work, please check with your doctor first.",
    };
  }
  if (!Number.isFinite(height) || height < 120 || height > 230) {
    return {
      ok: false,
      field: "height",
      message:
        height > 0 && height < 3
          ? "Please enter your height in centimetres (for example, 172 — not 1.72 metres)."
          : "Please enter your height in cm (for example, 172).",
    };
  }

  // 1. BMR (Mifflin-St Jeor), using actual body weight
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161);

  // Calculation weight (protein only), capped at BMI 30
  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);
  const capWeight = 30 * heightM * heightM;
  const calcWeight = Math.min(weight, capWeight);
  const capped = weight > capWeight;

  // 2. TDEE in two separate parts so planned exercise is counted once
  const dailyLifeFactor = DAILY_LIFE_FACTORS[activity];
  const dailyLifeKcal = bmr * dailyLifeFactor;
  const safeExerciseIndex = Math.max(0, Math.min(4, Math.round(exerciseIndex)));
  const sessionsPerWeek = SESSIONS_PER_WEEK[safeExerciseIndex];
  const sessionLabel = SESSION_LABELS[safeExerciseIndex];
  const exerciseKcalPerDay = (sessionsPerWeek * SESSION_NET_KCAL_PER_KG * weight) / 7;
  const tdee = dailyLifeKcal + exerciseKcalPerDay;
  const effectiveMultiplier = tdee / bmr;

  // 3. Goal adjustment as a percentage of TDEE + deficit guardrail
  const guardrail = sex === "male" ? 1500 : 1200;
  const unclampedTarget = tdee * (1 + adjustmentPct / 100);
  const guardrailApplied = adjustmentPct < 0 && unclampedTarget < guardrail;
  const calories = guardrailApplied ? guardrail : unclampedTarget;
  const actualAdjustmentKcal = calories - tdee;
  const actualAdjustmentPct = (actualAdjustmentKcal / tdee) * 100;

  // 4. Protein from calculation weight (capped at BMI 30)
  const protein = proteinPerKg * calcWeight;
  // 5. Fat as a percentage of calories
  const fat = (calories * (fatPct / 100)) / 9;
  // 6. Carbohydrates from remaining calories
  const proteinKcal = protein * 4;
  const fatKcal = fat * 9;
  const carbsKcal = calories - proteinKcal - fatKcal;

  if (carbsKcal <= 0) {
    return {
      ok: false,
      field: "protein",
      message:
        "Your selected protein and fat targets use up all of your calorie target, leaving nothing for carbohydrates. Lower the protein or fat slider, or choose a gentler calorie adjustment.",
    };
  }

  const carbs = carbsKcal / 4;
  const proteinPctNum = (proteinKcal / calories) * 100;
  const carbsPctNum = (carbsKcal / calories) * 100;
  const fatPctNum = (fatKcal / calories) * 100;
  const pcts = displayPercents([proteinPctNum, carbsPctNum, fatPctNum]);

  const goalLabel =
    goal === "fatloss" ? "fat loss" : goal === "muscle" ? "muscle gain" : "maintenance";

  const floorNote = guardrailApplied
    ? `Your selected adjustment would give ${formatKcalNumber(unclampedTarget)} kcal a day. This calculator will not set a fat-loss target below ${formatKcalNumber(guardrail)} kcal a day without professional supervision, so the target has been held there and your actual deficit is smaller than selected. ${formatKcalNumber(guardrail)} kcal is a calculator guardrail, not a universally safe minimum — it may still be too low for you, especially if you are larger, very active, or have any medical condition. If progress stalls or you feel unwell, talk to a coach, doctor or dietitian instead of cutting further.`
    : "";

  const adjustmentText =
    actualAdjustmentKcal === 0
      ? "No adjustment"
      : `${actualAdjustmentKcal > 0 ? "+" : "−"}${formatKcalNumber(Math.abs(actualAdjustmentKcal))} kcal (${actualAdjustmentPct > 0 ? "+" : "−"}${formatOneDecimal(Math.abs(actualAdjustmentPct))}%)`;

  const breakdownRows: MacroBreakdownRow[] = [
    {
      label: "BMR",
      sublabel: "Mifflin-St Jeor estimate, actual body weight",
      value: `${formatKcalNumber(bmr)} kcal`,
    },
    {
      label: "Daily-life energy",
      sublabel: `BMR × ${dailyLifeFactor.toFixed(2)} — movement & work outside planned exercise, incl. digestion`,
      value: `${formatKcalNumber(dailyLifeKcal)} kcal`,
    },
    {
      label: "Exercise energy",
      sublabel: `${sessionLabel} × ${SESSION_NET_KCAL_PER_KG} kcal/kg × ${formatOneDecimal(weight)} kg body weight ÷ 7 days, net of resting`,
      value: `${exerciseKcalPerDay > 0 ? "+" : ""}${formatKcalNumber(exerciseKcalPerDay)} kcal/day`,
    },
    {
      label: "TDEE",
      sublabel: `estimated maintenance calories (effective × ${effectiveMultiplier.toFixed(2)} BMR)`,
      value: `${formatKcalNumber(tdee)} kcal`,
    },
    {
      label: "Goal adjustment",
      sublabel: guardrailApplied
        ? `selected ${adjustmentPct}% would give ${formatKcalNumber(unclampedTarget)} kcal; held at the ${formatKcalNumber(guardrail)} kcal calculator guardrail`
        : undefined,
      value: adjustmentText,
    },
    {
      label: "Daily calorie target",
      value: `${formatKcalNumber(calories)} kcal`,
    },
  ];

  if (capped) {
    breakdownRows.push({
      label: "Calculation weight",
      sublabel: `your BMI is ${formatOneDecimal(bmi)}, so protein uses the BMI-30 weight for your height instead of ${formatOneDecimal(weight)} kg, to avoid inflating targets with fat mass`,
      value: `${formatOneDecimal(calcWeight)} kg`,
    });
  }

  breakdownRows.push(
    {
      label: "Protein",
      sublabel: `${formatOneDecimal(proteinPerKg)} g/kg × ${formatOneDecimal(calcWeight)} kg${capped ? " calculation weight" : " body weight"}`,
      value: `${formatKcalNumber(protein)} g`,
      valueSub: `${formatKcalNumber(proteinKcal)} kcal · ${pcts[0]}`,
    },
    {
      label: "Fat",
      sublabel: `${fatPct}% of ${formatKcalNumber(calories)} kcal ÷ 9`,
      value: `${formatKcalNumber(fat)} g`,
      valueSub: `${formatKcalNumber(fatKcal)} kcal · ${pcts[2]}`,
    },
    {
      label: "Carbohydrates",
      sublabel: "remaining calories ÷ 4",
      value: `${formatKcalNumber(carbs)} g`,
      valueSub: `${formatKcalNumber(carbsKcal)} kcal · ${pcts[1]}`,
    },
  );

  return {
    ok: true,
    result: {
      bmr,
      bmi,
      capWeight,
      calcWeight,
      capped,
      dailyLifeFactor,
      dailyLifeKcal,
      sessionsPerWeek,
      sessionLabel,
      exerciseKcalPerDay,
      tdee,
      effectiveMultiplier,
      adjustmentPct,
      guardrail,
      unclampedTarget,
      guardrailApplied,
      calories,
      actualAdjustmentKcal,
      actualAdjustmentPct,
      proteinPerKg,
      protein,
      proteinKcal,
      fatPct,
      fat,
      fatKcal,
      carbs,
      carbsKcal,
      proteinPctNum,
      carbsPctNum,
      fatPctNum,
      pcts,
      goalLabel,
      floorNote,
      breakdownRows,
    },
  };
}
