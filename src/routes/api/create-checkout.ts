import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  CHECKOUT_BIND_COOKIE,
  computeHmacHex,
  encryptSessionCookie,
  generateRandomNonce,
  getEnrollmentSecret,
  getStripeApiKey,
  resolveRequestOrigin,
  serializeHttpOnlyCookie,
} from "../../lib/crypto-session";
import { checkRateLimit, getClientIp, jsonResponse, parseJsonBody } from "../../lib/request-security";
import { resolveLiveCoachingPricing } from "../../lib/stripe-pricing";

const checkoutSchema = z
  .object({
    email: z.string().trim().email().max(254).optional().or(z.literal("")),
  })
  .optional();

export const Route = createFileRoute("/api/create-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        const { allowed, retryAfterSecs } = checkRateLimit("create-checkout", ip, 12, 60 * 60 * 1000);
        if (!allowed) {
          return jsonResponse(
            { success: false, error: "Too many checkout attempts. Please try again shortly." },
            429,
            { "Retry-After": String(retryAfterSecs) },
          );
        }

        const parsedBody = await parseJsonBody(request);
        if (!parsedBody.ok) return parsedBody.response;

        try {
          const parsed = checkoutSchema.parse(parsedBody.data);
          const customerEmail = parsed?.email?.trim() || undefined;

          const stripeKey = getStripeApiKey();
          const configuredPriceOrProduct = process.env.STRIPE_COACHING_PRICE_ID?.trim();
          const enrollSecret = getEnrollmentSecret();
          const fallbackLink = process.env.VITE_STRIPE_COACHING_LINK?.trim();

          if (!stripeKey || !configuredPriceOrProduct || !enrollSecret) {
            if (fallbackLink && /^https:\/\/buy\.stripe\.com\//i.test(fallbackLink)) {
              return jsonResponse({
                success: true,
                mode: "payment_link",
                url: fallbackLink,
              });
            }

            return jsonResponse(
              {
                success: false,
                error:
                  "Stripe Checkout is not configured yet on the server (missing STRIPE_RESTRICTED_KEY, STRIPE_COACHING_PRICE_ID, or ENROLL_SESSION_SECRET).",
              },
              503,
            );
          }

          const { priceId } = await resolveLiveCoachingPricing();
          if (!priceId) {
            return jsonResponse(
              {
                success: false,
                error: "Unable to resolve an active Stripe price for this product.",
              },
              502,
            );
          }

          const nonce = generateRandomNonce();
          const bindingHash = computeHmacHex(nonce, enrollSecret);
          const origin = resolveRequestOrigin(request);

          const formParams = new URLSearchParams();
          formParams.set("mode", "payment");
          formParams.set("line_items[0][price]", priceId);
          formParams.set("line_items[0][quantity]", "1");
          formParams.set("client_reference_id", bindingHash);
          formParams.set("success_url", `${origin}/welcome?session_id={CHECKOUT_SESSION_ID}`);
          formParams.set("cancel_url", `${origin}/enroll?cancelled=1`);
          formParams.set("customer_creation", "always");
          formParams.set("phone_number_collection[enabled]", "true");
          formParams.set("billing_address_collection", "auto");
          formParams.set("metadata[program]", "12-Week Online Coaching Founding Offer");
          if (customerEmail) {
            formParams.set("customer_email", customerEmail);
          }

          const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${stripeKey}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: formParams.toString(),
          });

          const stripeJson = (await stripeRes.json()) as {
            url?: string;
            error?: { message?: string };
          };

          if (!stripeRes.ok || !stripeJson.url) {
            console.error(
              "[API /create-checkout] Stripe error:",
              stripeRes.status,
              stripeJson.error?.message,
            );
            return jsonResponse(
              { success: false, error: "Unable to initialize Stripe Checkout. Please try again." },
              502,
            );
          }

          const bindCookieValue = encryptSessionCookie(
            { nonce, createdAt: Date.now() },
            enrollSecret,
          );

          return jsonResponse(
            {
              success: true,
              mode: "checkout_session",
              url: stripeJson.url,
            },
            200,
            {
              "Set-Cookie": serializeHttpOnlyCookie(CHECKOUT_BIND_COOKIE, bindCookieValue, 3600),
              "Cache-Control": "no-store",
            },
          );
        } catch (error) {
          if (error instanceof z.ZodError) {
            return jsonResponse(
              { success: false, error: "Please enter a valid email address." },
              400,
            );
          }
          console.error("[API /create-checkout] Unexpected error:", error);
          return jsonResponse(
            { success: false, error: "Unable to start secure checkout." },
            500,
          );
        }
      },
    },
  },
});
