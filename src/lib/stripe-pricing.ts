export interface CoachingPricing {
  priceId: string | null;
  unitAmount: number;
  currency: string;
  displayPrice: string;
}

const PRICING_CACHE_TTL_MS = 3 * 60 * 1000;
let cachedPricing: CoachingPricing | null = null;
let pricingCacheExpiry = 0;

export function formatCoachingPrice(unitAmountCents: number, currency = "NZD"): string {
  const safeCents = Number.isFinite(unitAmountCents) && unitAmountCents > 0 ? unitAmountCents : 35000;
  const upper = (currency || "NZD").toUpperCase();
  const amount = safeCents / 100;
  const formattedNumber =
    safeCents % 100 === 0
      ? Math.round(amount).toLocaleString("en-NZ")
      : amount.toLocaleString("en-NZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (upper === "NZD") {
    return `NZ$${formattedNumber}`;
  }
  try {
    return new Intl.NumberFormat("en-NZ", {
      style: "currency",
      currency: upper,
      minimumFractionDigits: safeCents % 100 === 0 ? 0 : 2,
      maximumFractionDigits: safeCents % 100 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${upper} ${formattedNumber}`;
  }
}

export function getFallbackCoachingPricing(): CoachingPricing {
  const rawCents =
    typeof process !== "undefined" ? Number(process.env.STRIPE_COACHING_AMOUNT_CENTS || 35000) : 35000;
  const unitAmount = Number.isFinite(rawCents) && rawCents > 0 ? rawCents : 35000;
  return {
    priceId: null,
    unitAmount,
    currency: "NZD",
    displayPrice: formatCoachingPrice(unitAmount, "NZD"),
  };
}

/**
 * Resolves the active Stripe price (`price_...` or `prod_...` default price) once every 3 minutes
 * so changing the coaching price inside Stripe Dashboard updates checkout, pages, and webhooks automatically.
 */
export async function resolveLiveCoachingPricing(): Promise<CoachingPricing> {
  const fallback = getFallbackCoachingPricing();
  if (typeof window !== "undefined") {
    return fallback;
  }

  const now = Date.now();
  if (cachedPricing && now < pricingCacheExpiry) {
    return cachedPricing;
  }

  const configuredId = process.env.STRIPE_COACHING_PRICE_ID?.trim();
  const stripeKey =
    process.env.STRIPE_RESTRICTED_KEY?.trim() ||
    process.env.STRIPE_SECRET_KEY?.trim() ||
    undefined;

  if (!configuredId || !stripeKey) {
    return fallback;
  }

  try {
    let priceId: string | null = null;
    let unitAmount: number | null = null;
    let currency = "NZD";

    if (configuredId.startsWith("price_")) {
      const res = await fetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(configuredId)}`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          id?: string;
          unit_amount?: number | null;
          currency?: string | null;
        };
        if (json.id?.startsWith("price_")) priceId = json.id;
        if (typeof json.unit_amount === "number" && json.unit_amount > 0) unitAmount = json.unit_amount;
        if (json.currency) currency = json.currency.toUpperCase();
      }
    } else if (configuredId.startsWith("prod_")) {
      const prodRes = await fetch(
        `https://api.stripe.com/v1/products/${encodeURIComponent(configuredId)}?expand[]=default_price`,
        { headers: { Authorization: `Bearer ${stripeKey}` } },
      );

      if (prodRes.ok) {
        const prodJson = (await prodRes.json()) as {
          default_price?:
            | string
            | { id?: string; unit_amount?: number | null; currency?: string | null }
            | null;
        };
        const dp = prodJson.default_price;
        if (dp && typeof dp === "object") {
          if (dp.id?.startsWith("price_")) priceId = dp.id;
          if (typeof dp.unit_amount === "number" && dp.unit_amount > 0) unitAmount = dp.unit_amount;
          if (dp.currency) currency = dp.currency.toUpperCase();
        } else if (typeof dp === "string" && dp.startsWith("price_")) {
          priceId = dp;
        }
      }

      if (!priceId || !unitAmount) {
        const pricesRes = await fetch(
          `https://api.stripe.com/v1/prices?product=${encodeURIComponent(configuredId)}&active=true&limit=1`,
          { headers: { Authorization: `Bearer ${stripeKey}` } },
        );
        if (pricesRes.ok) {
          const pricesJson = (await pricesRes.json()) as {
            data?: Array<{ id?: string; unit_amount?: number | null; currency?: string | null }>;
          };
          const active = pricesJson.data?.[0];
          if (active?.id?.startsWith("price_")) priceId = active.id;
          if (typeof active?.unit_amount === "number" && active.unit_amount > 0) {
            unitAmount = active.unit_amount;
          }
          if (active?.currency) currency = active.currency.toUpperCase();
        }
      }
    }

    if (priceId) {
      const resolvedAmount = unitAmount ?? fallback.unitAmount;
      const result: CoachingPricing = {
        priceId,
        unitAmount: resolvedAmount,
        currency,
        displayPrice: formatCoachingPrice(resolvedAmount, currency),
      };
      cachedPricing = result;
      pricingCacheExpiry = now + PRICING_CACHE_TTL_MS;
      return result;
    }
  } catch (error) {
    console.warn("Could not resolve live Stripe coaching pricing, using fallback:", error);
  }

  return fallback;
}
