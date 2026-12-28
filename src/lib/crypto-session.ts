import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const CHECKOUT_BIND_COOKIE = "kbf_checkout_bind";
export const WELCOME_ACCESS_COOKIE = "kbf_welcome_access";

const STRIPE_SESSION_ID_REGEX = /^cs_(live|test)_[A-Za-z0-9]{10,120}$/;

export function getStripeApiKey(): string | undefined {
  return process.env.STRIPE_RESTRICTED_KEY?.trim() || process.env.STRIPE_SECRET_KEY?.trim() || undefined;
}

export function getEnrollmentSecret(): string | undefined {
  const secret = process.env.ENROLL_SESSION_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : undefined;
}

export function isValidStripeSessionId(sessionId: string | undefined | null): sessionId is string {
  if (!sessionId || typeof sessionId !== "string") return false;
  return STRIPE_SESSION_ID_REGEX.test(sessionId.trim());
}

function deriveAes256Key(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

export function computeHmacHex(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value, "utf8").digest("hex");
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Generates a 256-bit random hex nonce for browser session binding.
 */
export function generateRandomNonce(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Encrypts JSON cookie data with AES-256-GCM authenticated encryption.
 */
export function encryptSessionCookie(payload: unknown, secret: string): string {
  const key = deriveAes256Key(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    "v1",
    iv.toString("base64url"),
    authTag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

/**
 * Decrypts and verifies an AES-256-GCM session cookie. Returns null on any tampering or corruption.
 */
export function decryptSessionCookie<T>(token: string | undefined, secret: string): T | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return null;

  try {
    const [, ivB64, tagB64, cipherB64] = parts;
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(tagB64, "base64url");
    const ciphertext = Buffer.from(cipherB64, "base64url");

    if (iv.length !== 12 || authTag.length !== 16) return null;

    const key = deriveAes256Key(secret);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    return JSON.parse(decrypted) as T;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(rawVal);
    } catch {
      cookies[name] = rawVal;
    }
  }
  return cookies;
}

export function serializeHttpOnlyCookie(
  name: string,
  value: string,
  maxAgeSeconds: number,
): string {
  const isProd = process.env.NODE_ENV === "production";
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

/**
 * Verifies Stripe's `Stripe-Signature` header (`t=...,v1=...`) with replay window tolerance.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300,
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  let timestampStr = "";
  const signatures: string[] = [];

  for (const segment of signatureHeader.split(",")) {
    const [rawKey, rawVal] = segment.split("=");
    const key = rawKey?.trim();
    const val = rawVal?.trim();
    if (key === "t" && val) timestampStr = val;
    if (key === "v1" && val) signatures.push(val);
  }

  const timestamp = Number(timestampStr);
  if (!Number.isFinite(timestamp) || signatures.length === 0) return false;

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const signedPayload = `${timestampStr}.${rawBody}`;
  const expectedHex = createHmac("sha256", webhookSecret).update(signedPayload, "utf8").digest("hex");

  return signatures.some((sig) =>
    /^[a-f0-9]{64}$/i.test(sig) && timingSafeEqualStrings(sig.toLowerCase(), expectedHex),
  );
}

const CAL_UID_REGEX = /^[A-Za-z0-9_-]{6,64}$/;

export function isValidBookingUid(uid: string | undefined | null): uid is string {
  if (!uid || typeof uid !== "string") return false;
  return CAL_UID_REGEX.test(uid.trim());
}

function getRescheduleSigningSecret(): string | undefined {
  const candidate =
    process.env.ENROLL_SESSION_SECRET?.trim() ||
    process.env.CAL_WEBHOOK_SECRET?.trim() ||
    process.env.CAL_API_KEY?.trim();
  return candidate && candidate.length >= 16 ? candidate : undefined;
}

export function signRescheduleUid(uid: string): string | null {
  const secret = getRescheduleSigningSecret();
  if (!secret || !isValidBookingUid(uid)) return null;
  return computeHmacHex(`reschedule:${uid.trim()}`, secret).slice(0, 32);
}

export function verifyRescheduleSignature(
  uid: string | undefined | null,
  sig: string | undefined | null,
): boolean {
  if (!isValidBookingUid(uid) || !sig || !/^[a-f0-9]{32}$/i.test(sig.trim())) {
    return false;
  }
  const expected = signRescheduleUid(uid.trim());
  if (!expected) return false;
  return timingSafeEqualStrings(sig.trim().toLowerCase(), expected);
}

/**
 * Resolves the public origin dynamically from proxy headers / Request / SITE_URL.
 */
export function resolveRequestOrigin(requestOrUrl?: Request | string): string {
  if (requestOrUrl && typeof requestOrUrl !== "string") {
    const fwdHost = requestOrUrl.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = fwdHost || requestOrUrl.headers.get("host")?.trim();
    const rawProto = requestOrUrl.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (host) {
      const proto =
        rawProto || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
      return `${proto}://${host}`;
    }
    try {
      const parsed = new URL(requestOrUrl.url);
      if (parsed.origin && parsed.origin !== "null") return parsed.origin;
    } catch {
      // fall through
    }
  } else if (typeof requestOrUrl === "string") {
    try {
      const parsed = new URL(requestOrUrl);
      if (parsed.origin && parsed.origin !== "null") return parsed.origin;
    } catch {
      // fall through
    }
  }

  return (
    process.env.SITE_URL?.trim().replace(/\/+$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : "https://kalerbodyfocus.com")
  );
}

/**
 * Generates an HMAC-signed on-site `/reschedule` link matching the dynamic origin.
 */
export function buildBrandedRescheduleUrl(
  uid: string,
  requestOrUrl?: Request | string,
): string {
  const origin = resolveRequestOrigin(requestOrUrl);
  const sig = signRescheduleUid(uid);
  if (!sig) {
    return `https://cal.com/reschedule/${encodeURIComponent(uid)}`;
  }
  return `${origin}/reschedule?uid=${encodeURIComponent(uid)}&sig=${sig}`;
}
