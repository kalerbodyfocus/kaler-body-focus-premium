import nodemailer from "nodemailer";

export interface ConsultationData {
  fullName: string;
  email: string;
  phone: string;
  whatsapp?: string;
  age?: string;
  gender?: string;
  location?: string;
  weight?: string;
  height?: string;
  goal: string;
  goalNotes?: string;
  experience?: string;
  profession?: string;
  activity?: string;
  workoutTime?: string;
  diet?: string;
  sleep?: string;
  medical?: string;
  medications?: string;
  struggle?: string;
  previous?: string;
  motivation?: string;
  outcome?: string;
  source?: string;
  referral?: string;
  duration?: string;
  budget?: string;
  startDate?: string;
  preferredLanguage?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRecord(data: ConsultationData): ConsultationData {
  const escaped: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(data)) {
    escaped[k] = typeof v === "string" ? escapeHtml(v) : v;
  }
  return escaped as unknown as ConsultationData;
}

function generateHtmlTemplate(
  rawData: ConsultationData,
  dateStr: string,
  timestampStr: string,
): string {
  const data = escapeRecord(rawData);
  const gold = "#D4AF37";
  const bg = "#050505";
  const cardBg = "#0F0F0F";
  const border = "#1F1F1F";
  const text = "#FFFFFF";
  const mutedText = "#A0A0A0";

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Consultation Application</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          background-color: ${bg};
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          color: ${text};
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 24px 16px;
        }
        .card {
          background-color: ${cardBg};
          border: 1px solid ${border};
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
        }
        .header {
          padding: 32px 24px;
          background-color: #080808;
          border-bottom: 1px solid ${border};
          text-align: center;
        }
        .eyebrow {
          text-transform: uppercase;
          letter-spacing: 0.2em;
          font-size: 11px;
          color: ${gold};
          font-weight: 700;
          margin-bottom: 8px;
        }
        .title {
          font-size: 20px;
          font-weight: 900;
          margin: 0;
          color: ${text};
          letter-spacing: -0.02em;
        }
        .meta {
          font-size: 12px;
          color: ${mutedText};
          margin-top: 12px;
        }
        .section {
          padding: 24px;
          border-bottom: 1px solid ${border};
        }
        .section:last-of-type {
          border-bottom: none;
        }
        .section-title {
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 0.15em;
          color: ${gold};
          font-weight: 700;
          margin-top: 0;
          margin-bottom: 16px;
        }
        .grid-row {
          margin-bottom: 12px;
        }
        .grid-row:last-child {
          margin-bottom: 0;
        }
        .label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: ${mutedText};
          margin-bottom: 4px;
        }
        .value {
          font-size: 14px;
          color: ${text};
          font-weight: 500;
          line-height: 1.4;
        }
        .footer {
          padding: 24px;
          background-color: #080808;
          border-top: 1px solid ${border};
          text-align: center;
          font-size: 11px;
          color: ${mutedText};
          line-height: 1.6;
        }
        .footer-logo {
          font-weight: 900;
          color: ${text};
          letter-spacing: 0.1em;
          margin-bottom: 6px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <!-- Header -->
          <div class="header">
            <div class="eyebrow">Kaler Body Focus</div>
            <h1 class="title">NEW COACHING APPLICATION</h1>
            <div class="meta">Submission Date: ${dateStr}</div>
          </div>

          <!-- Section 1: Personal Details -->
          <div class="section">
            <h2 class="section-title">Personal Details</h2>
            <div class="grid-row">
              <div class="label">Full Name</div>
              <div class="value">${data.fullName}</div>
            </div>
            <div class="grid-row">
              <div class="label">Email</div>
              <div class="value">${data.email}</div>
            </div>
            <div class="grid-row">
              <div class="label">Phone</div>
              <div class="value">${data.phone}</div>
            </div>
            <div class="grid-row">
              <div class="label">WhatsApp</div>
              <div class="value">${data.whatsapp || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Age</div>
              <div class="value">${data.age || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Gender</div>
              <div class="value">${data.gender || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Location</div>
              <div class="value">${data.location || "Not provided"}</div>
            </div>
          </div>

          <!-- Section 2: Body Statistics -->
          <div class="section">
            <h2 class="section-title">Body Statistics</h2>
            <div class="grid-row">
              <div class="label">Weight (kg)</div>
              <div class="value">${data.weight ? `${data.weight} kg` : "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Height (cm)</div>
              <div class="value">${data.height ? `${data.height} cm` : "Not provided"}</div>
            </div>
          </div>

          <!-- Section 3: Fitness Goals -->
          <div class="section">
            <h2 class="section-title">Fitness Goals</h2>
            <div class="grid-row">
              <div class="label">Primary Goal</div>
              <div class="value">${data.goal}</div>
            </div>
            ${
              data.goalNotes
                ? `
            <div class="grid-row">
              <div class="label">Goal Context / Specifics</div>
              <div class="value">${data.goalNotes}</div>
            </div>
            `
                : ""
            }
          </div>

          <!-- Section 4: Training Background -->
          <div class="section">
            <h2 class="section-title">Training Background</h2>
            <div class="grid-row">
              <div class="label">Training Experience</div>
              <div class="value">${data.experience || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Profession</div>
              <div class="value">${data.profession || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Daily Activity Level</div>
              <div class="value">${data.activity || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Preferred Workout Time</div>
              <div class="value">${data.workoutTime || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Diet Type</div>
              <div class="value">${data.diet || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Sleep Duration</div>
              <div class="value">${data.sleep || "Not provided"}</div>
            </div>
            ${
              data.medical
                ? `
            <div class="grid-row">
              <div class="label">Medical Conditions / Injuries</div>
              <div class="value">${data.medical}</div>
            </div>
            `
                : ""
            }
            ${
              data.medications
                ? `
            <div class="grid-row">
              <div class="label">Current Medications</div>
              <div class="value">${data.medications}</div>
            </div>
            `
                : ""
            }
          </div>

          <!-- Section 5: Challenges -->
          <div class="section">
            <h2 class="section-title">Challenges</h2>
            ${
              data.struggle
                ? `
            <div class="grid-row">
              <div class="label">Biggest Fitness Struggle</div>
              <div class="value">${data.struggle}</div>
            </div>
            `
                : ""
            }
            ${
              data.previous
                ? `
            <div class="grid-row">
              <div class="label">Why Previous Attempts Failed</div>
              <div class="value">${data.previous}</div>
            </div>
            `
                : ""
            }
            ${
              data.motivation
                ? `
            <div class="grid-row">
              <div class="label">Motivation For Joining</div>
              <div class="value">${data.motivation}</div>
            </div>
            `
                : ""
            }
            ${
              data.outcome
                ? `
            <div class="grid-row">
              <div class="label">Expected Outcome</div>
              <div class="value">${data.outcome}</div>
            </div>
            `
                : ""
            }
          </div>

          <!-- Section 6: Commitment Level -->
          <div class="section">
            <h2 class="section-title">Commitment Level</h2>
            <div class="grid-row">
              <div class="label">Coaching Duration</div>
              <div class="value">${data.duration || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Budget Readiness</div>
              <div class="value">${data.budget || "Not provided"}</div>
            </div>
            <div class="grid-row">
              <div class="label">Preferred Start Date</div>
              <div class="value">${data.startDate || "Not provided"}</div>
            </div>
          </div>

          <!-- Section 7: Lead Information -->
          <div class="section">
            <h2 class="section-title">Lead Information</h2>
            ${
              data.preferredLanguage
                ? `
            <div class="grid-row">
              <div class="label">Preferred Language</div>
              <div class="value">${data.preferredLanguage}</div>
            </div>
            `
                : ""
            }
            <div class="grid-row">
              <div class="label">Lead Source</div>
              <div class="value">${data.source || "Not provided"}</div>
            </div>
            ${
              data.referral
                ? `
            <div class="grid-row">
              <div class="label">Referral Name</div>
              <div class="value">${data.referral}</div>
            </div>
            `
                : ""
            }
            <div class="grid-row">
              <div class="label">Submission Time</div>
              <div class="value">${timestampStr}</div>
            </div>
          </div>

          <!-- Footer -->
          <div class="footer">
            <div class="footer-logo">KALER BODY FOCUS</div>
            <div>Christchurch, New Zealand</div>
            <div style="margin-top: 12px; font-size: 10px; color: #666666;">
              This lead was generated through the website consultation form.
            </div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

function getCoachRecipientEmail(): string {
  const raw = (process.env.EMAIL_TO || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? raw : "kalerbodyfocus@gmail.com";
}

async function dispatchHtmlEmail(opts: {
  to: string;
  subject: string;
  htmlContent: string;
  replyTo?: string;
  logLabel: string;
  logDetails: unknown;
}): Promise<boolean> {
  const provider = (process.env.EMAIL_PROVIDER || "resend").trim();
  const fromEmail =
    (process.env.EMAIL_FROM || "onboarding@resend.dev")
      .replace(/[\u00A0\u2423]+/g, " ")
      .trim() || "onboarding@resend.dev";

  if (provider === "mock" || (provider === "resend" && !process.env.RESEND_API_KEY?.trim())) {
    if (process.env.NODE_ENV === "production" && provider !== "mock") {
      console.error("[Email Service] CRITICAL: RESEND_API_KEY is missing in production; email not delivered.");
      return false;
    }
    console.warn("==================================================");
    console.warn(`⚠️  MOCK EMAIL SENDER ACTIVATED (${opts.logLabel})`);
    console.warn(`To: ${opts.to}`);
    console.warn(`From: ${fromEmail}`);
    console.warn(`Subject: ${opts.subject}`);
    console.warn(JSON.stringify(opts.logDetails, null, 2));
    console.warn("==================================================");
    return true;
  }

  if (provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const payload: Record<string, unknown> = {
      from: fromEmail,
      to: opts.to.trim(),
      subject: opts.subject,
      html: opts.htmlContent,
    };
    const safeReplyTo = opts.replyTo?.trim();
    if (safeReplyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeReplyTo)) {
      payload.reply_to = safeReplyTo;
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Resend API error response:", errorText);
      throw new Error(`Resend email dispatch failed: ${response.statusText}`);
    }
    return true;
  }

  if (provider === "smtp") {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || "587", 10);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const secure = process.env.SMTP_SECURE === "true";

    if (!host || !user || !pass) {
      throw new Error("SMTP configuration error.");
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: fromEmail,
      to: opts.to,
      replyTo: opts.replyTo,
      subject: opts.subject,
      html: opts.htmlContent,
    });
    return true;
  }

  throw new Error(`Invalid email provider configuration: ${provider}`);
}

export async function sendConsultationEmail(data: ConsultationData): Promise<boolean> {
  const toEmail = getCoachRecipientEmail();
  const subject = `New Consultation Application – ${data.fullName.replace(/[\r\n]+/g, " ").trim()}`;

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-NZ", { dateStyle: "long" });
  const timestampStr = now.toLocaleTimeString("en-NZ", { timeStyle: "medium" });

  const htmlContent = generateHtmlTemplate(data, dateStr, timestampStr);

  return dispatchHtmlEmail({
    to: toEmail,
    subject,
    htmlContent,
    logLabel: "Consultation",
    logDetails: data,
  });
}

export interface MacroEmailPayload {
  fullName: string;
  email: string;
  whatsapp: string;
  privacyConsent: boolean;
  consentTimestampNz: string;
  siteUrl: string;
  coachingPriceDisplay?: string;
  inputs: {
    age: number;
    sex: string;
    weight: number;
    height: number;
    activity: string;
    exerciseLabel: string;
    goalLabel: string;
    adjustmentPct: number;
    proteinPerKg: number;
    fatPct: number;
  };
  results: {
    calories: number;
    tdee: number;
    protein: number;
    proteinKcal: number;
    carbs: number;
    carbsKcal: number;
    fat: number;
    fatKcal: number;
    pcts: [string, string, string];
    floorNote: string;
    breakdownRows: Array<{ label: string; sublabel?: string; value: string; valueSub?: string }>;
  };
}

export async function sendMacroCalculatorEmails(
  payload: MacroEmailPayload,
): Promise<{ visitorSent: boolean; coachSent: boolean }> {
  const cleanName = escapeHtml(payload.fullName.replace(/[\r\n]+/g, " ").trim());
  const firstName = cleanName.split(/\s+/)[0] || "Friend";
  const cleanEmail = escapeHtml(payload.email.trim());
  const cleanWa = escapeHtml(payload.whatsapp.trim());
  const waDigits = payload.whatsapp.replace(/[^\d]/g, "");
  const whatsappDisplayHtml =
    waDigits.length >= 5
      ? `<a href="https://wa.me/${waDigits}" style="color:#4ade80;">${cleanWa} (Chat on WhatsApp)</a>`
      : `<span style="color:#a8a294;">Not provided</span>`;
  const calStr = Math.round(payload.results.calories).toLocaleString("en-NZ");
  const tdeeStr = Math.round(payload.results.tdee).toLocaleString("en-NZ");
  const pStr = Math.round(payload.results.protein).toLocaleString("en-NZ");
  const cStr = Math.round(payload.results.carbs).toLocaleString("en-NZ");
  const fStr = Math.round(payload.results.fat).toLocaleString("en-NZ");
  const coachingUrl = `${payload.siteUrl.replace(/\/$/, "")}/online-coaching`;
  const priceDisplay = payload.coachingPriceDisplay || "NZ$350";

  const breakdownHtml = payload.results.breakdownRows
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #1f1f24;color:#c4beb0;font-size:13px;vertical-align:top;">
          <strong style="color:#ffffff;">${escapeHtml(r.label)}</strong>
          ${r.sublabel ? `<div style="font-size:11px;color:#8e8a80;margin-top:2px;">${escapeHtml(r.sublabel)}</div>` : ""}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #1f1f24;color:#ffffff;font-weight:700;font-size:13px;text-align:right;white-space:nowrap;vertical-align:top;">
          ${escapeHtml(r.value)}
          ${r.valueSub ? `<div style="font-size:11px;color:#8e8a80;font-weight:500;">${escapeHtml(r.valueSub)}</div>` : ""}
        </td>
      </tr>`,
    )
    .join("");

  const visitorHtml = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#050505;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f7f3ea;">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
    <div style="background:#0f0f12;border:1px solid #242429;border-radius:16px;overflow:hidden;">
      <div style="padding:28px 24px;background:#08080a;border-bottom:1px solid #242429;text-align:center;">
        <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#d4af37;font-weight:700;">KALER BODY FOCUS</div>
        <h1 style="margin:8px 0 6px;font-size:22px;color:#ffffff;">Your Daily Macro Targets, ${firstName}</h1>
        <p style="margin:0;font-size:13px;color:#c4beb0;">Goal: <strong style="color:#f2d06b;">${escapeHtml(payload.inputs.goalLabel)}</strong> • Estimated Maintenance (TDEE): <strong style="color:#ffffff;">${tdeeStr} kcal</strong></p>
      </div>
      <div style="padding:24px;">
        <div style="background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.45);border-radius:12px;padding:18px;text-align:center;margin-bottom:16px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#c4beb0;font-weight:700;">Daily Calorie Target</div>
          <div style="font-size:34px;font-weight:900;color:#f2d06b;margin-top:4px;">${calStr} <span style="font-size:14px;color:#c4beb0;font-weight:600;">kcal / day</span></div>
        </div>
        <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:18px;">
          <tr>
            <td width="32%" style="background:#0a0a0c;border:1px solid #242429;border-radius:10px;padding:12px;text-align:center;">
              <div style="font-size:20px;font-weight:800;color:#ffffff;">${pStr} g</div>
              <div style="font-size:11px;font-weight:700;color:#d4af37;text-transform:uppercase;margin-top:3px;">Protein</div>
              <div style="font-size:11px;color:#a8a294;margin-top:2px;">${payload.results.pcts[0]}</div>
            </td>
            <td width="2%"></td>
            <td width="32%" style="background:#0a0a0c;border:1px solid #242429;border-radius:10px;padding:12px;text-align:center;">
              <div style="font-size:20px;font-weight:800;color:#ffffff;">${cStr} g</div>
              <div style="font-size:11px;font-weight:700;color:#7fb069;text-transform:uppercase;margin-top:3px;">Carbs</div>
              <div style="font-size:11px;color:#a8a294;margin-top:2px;">${payload.results.pcts[1]}</div>
            </td>
            <td width="2%"></td>
            <td width="32%" style="background:#0a0a0c;border:1px solid #242429;border-radius:10px;padding:12px;text-align:center;">
              <div style="font-size:20px;font-weight:800;color:#ffffff;">${fStr} g</div>
              <div style="font-size:11px;font-weight:700;color:#e08a5a;text-transform:uppercase;margin-top:3px;">Fat</div>
              <div style="font-size:11px;color:#a8a294;margin-top:2px;">${payload.results.pcts[2]}</div>
            </td>
          </tr>
        </table>
        ${
          payload.results.floorNote
            ? `<p style="font-size:12px;color:#c4beb0;background:#141418;border:1px solid #2b2b31;border-radius:10px;padding:12px;margin:0 0 18px;">${escapeHtml(payload.results.floorNote)}</p>`
            : ""
        }
        <h2 style="font-size:14px;color:#f2d06b;text-transform:uppercase;letter-spacing:0.1em;margin:18px 0 6px;">How your numbers were calculated</h2>
        <table width="100%" cellspacing="0" cellpadding="0">${breakdownHtml}</table>
        <p style="font-size:11px;color:#8e8a80;margin:16px 0 22px;line-height:1.5;">
          These are estimates using the Mifflin-St Jeor equation, not medical advice. Adjust from your 2–3 week weight trend, waist, performance and hunger.
        </p>
        <div style="background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.45);border-radius:14px;padding:20px;text-align:center;">
          <h3 style="margin:0 0 8px;font-size:18px;color:#ffffff;font-weight:800;">Want help hitting these targets?</h3>
          <p style="margin:0 0 16px;font-size:13px;color:#e5dfd2;line-height:1.55;">
            12-Week Online Coaching <strong>${escapeHtml(priceDisplay)}</strong> — personalised Trainerize programme, nutrition guidance, weekly check-ins, WhatsApp support.
          </p>
          <a href="${escapeHtml(coachingUrl)}" style="display:inline-block;background:#d4af37;color:#111111;font-weight:800;font-size:14px;padding:13px 24px;border-radius:999px;text-decoration:none;">
            Book Free 30-Min Consultation &rarr;
          </a>
          <p style="margin:14px 0 0;font-size:12px;color:#c4beb0;">
            Or <a href="https://instagram.com/kalerbodyfocus" style="color:#f2d06b;text-decoration:underline;font-weight:700;">DM &ldquo;FAT LOSS&rdquo; on Instagram (@kalerbodyfocus)</a>
          </p>
        </div>
      </div>
      <div style="padding:18px 24px;border-top:1px solid #242429;text-align:center;font-size:11px;color:#8e8a80;">
        Kaler Body Focus · Christchurch, New Zealand &amp; Online Worldwide (English • Punjabi • Hindi)
      </div>
    </div>
  </div>
</body>
</html>`;

  let visitorSent = false;
  try {
    visitorSent = await dispatchHtmlEmail({
      to: payload.email.trim(),
      subject: "Your Free Daily Macro Targets — Kaler Body Focus",
      htmlContent: visitorHtml,
      replyTo: getCoachRecipientEmail(),
      logLabel: "Macro Visitor Copy",
      logDetails: { to: payload.email, calories: calStr, protein: pStr, carbs: cStr, fat: fStr },
    });
  } catch (err) {
    console.warn(
      "[Email] Macro visitor copy delivery failed (verify your Resend sending domain / EMAIL_FROM):",
      err,
    );
  }

  // Strict privacy guardrail: Coach Ranjit only receives lead details when privacy consent was explicitly ticked
  if (!payload.privacyConsent) {
    return { visitorSent, coachSent: false };
  }

  const coachEmail = getCoachRecipientEmail();
  const coachHtml = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#050505;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#ffffff;">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
    <div style="background:#0f0f12;border:1px solid #242429;border-radius:16px;overflow:hidden;">
      <div style="padding:24px;background:#08080a;border-bottom:1px solid #242429;">
        <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#d4af37;font-weight:700;">NEW MACRO CALCULATOR LEAD</div>
        <h1 style="margin:6px 0 4px;font-size:20px;color:#ffffff;">${cleanName} — ${calStr} kcal (${escapeHtml(payload.inputs.goalLabel)})</h1>
        <p style="margin:0;font-size:12px;color:#a8a294;">Privacy Consent: <strong style="color:#4ade80;">Confirmed ✓</strong> (${escapeHtml(payload.consentTimestampNz)})</p>
      </div>
      <div style="padding:22px 24px;font-size:13px;line-height:1.6;">
        <p style="margin:0 0 8px;"><strong>Name:</strong> ${cleanName}</p>
        <p style="margin:0 0 8px;"><strong>Email:</strong> <a href="mailto:${cleanEmail}" style="color:#d4af37;">${cleanEmail}</a></p>
        <p style="margin:0 0 16px;"><strong>WhatsApp:</strong> ${whatsappDisplayHtml}</p>
        <div style="background:#16161b;border:1px solid #2b2b31;border-radius:10px;padding:14px;margin-bottom:14px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#d4af37;font-weight:700;margin-bottom:6px;">Calculated Results</div>
          <div><strong>Calories:</strong> ${calStr} kcal/day (TDEE: ${tdeeStr} kcal)</div>
          <div><strong>Protein:</strong> ${pStr} g (${payload.results.pcts[0]}) · <strong>Carbs:</strong> ${cStr} g (${payload.results.pcts[1]}) · <strong>Fat:</strong> ${fStr} g (${payload.results.pcts[2]})</div>
        </div>
        <div style="background:#16161b;border:1px solid #2b2b31;border-radius:10px;padding:14px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#d4af37;font-weight:700;margin-bottom:6px;">Submitted Inputs</div>
          <div><strong>Age / Sex:</strong> ${payload.inputs.age} yrs · ${escapeHtml(payload.inputs.sex)}</div>
          <div><strong>Body:</strong> ${payload.inputs.weight} kg · ${payload.inputs.height} cm</div>
          <div><strong>Activity:</strong> ${escapeHtml(payload.inputs.activity)} · ${escapeHtml(payload.inputs.exerciseLabel)}</div>
          <div><strong>Goal &amp; Sliders:</strong> ${escapeHtml(payload.inputs.goalLabel)} (${payload.inputs.adjustmentPct >= 0 ? "+" : ""}${payload.inputs.adjustmentPct}%) · Protein ${payload.inputs.proteinPerKg} g/kg · Fat ${payload.inputs.fatPct}%</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  let coachSent = false;
  try {
    coachSent = await dispatchHtmlEmail({
      to: coachEmail,
      subject: `New Macro Lead – ${payload.fullName.replace(/[\r\n]+/g, " ").trim()} (${calStr} kcal)`,
      htmlContent: coachHtml,
      replyTo: payload.email.trim(),
      logLabel: "Macro Coach Lead",
      logDetails: { name: payload.fullName, email: payload.email, whatsapp: payload.whatsapp || "Not provided", calories: calStr },
    });
  } catch (err) {
    console.warn("[Email] Macro coach notification delivery failed:", err);
  }

  return { visitorSent, coachSent };
}
