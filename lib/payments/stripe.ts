import "server-only";

import Stripe from "stripe";
import { getServerEnv } from "@/lib/env";

/**
 * Pinned Stripe API version. Must match the version bundled with the installed
 * `stripe` package (`node_modules/stripe/esm/apiVersion.js`); the constructor
 * type only accepts that literal, so a package bump fails typecheck here first.
 */
export const STRIPE_API_VERSION = "2026-11-18.endive" satisfies Stripe.LatestApiVersion;

let client: Stripe | undefined;

/**
 * Lazily constructed Stripe client (test mode only: the env schema rejects
 * anything but `sk_test_` keys). Never import from a client component.
 */
export function getStripe(): Stripe {
  if (client) return client;
  const { STRIPE_SECRET_KEY } = getServerEnv();
  client = new Stripe(STRIPE_SECRET_KEY, {
    apiVersion: STRIPE_API_VERSION,
    typescript: true,
    appInfo: { name: "Lilypad", url: "https://lilypad.test" },
  });
  return client;
}

export class StripeSignatureError extends Error {
  override readonly name = "StripeSignatureError";
}

/**
 * Verifies a webhook payload against every configured endpoint secret
 * (platform endpoint first, then the Connect endpoint) and returns the typed
 * event. Throws StripeSignatureError when no secret matches or none is set.
 */
export function constructWebhookEvent(rawBody: string, signatureHeader: string): Stripe.Event {
  const env = getServerEnv();
  const secrets = [env.STRIPE_WEBHOOK_SECRET, env.STRIPE_CONNECT_WEBHOOK_SECRET].filter(
    (s): s is string => typeof s === "string" && s.length > 0,
  );
  if (secrets.length === 0) {
    throw new StripeSignatureError("No STRIPE_WEBHOOK_SECRET configured");
  }
  const stripe = getStripe();
  let lastError: unknown;
  for (const secret of secrets) {
    try {
      return stripe.webhooks.constructEvent(rawBody, signatureHeader, secret);
    } catch (error) {
      lastError = error;
    }
  }
  const message = lastError instanceof Error ? lastError.message : "Invalid Stripe signature";
  throw new StripeSignatureError(message);
}

export {
  idempotencyKeyForPayment,
  idempotencyKeyForPayout,
  idempotencyKeyForRefund,
  transferGroupForBooking,
  type PaymentKind,
} from "./idempotency";
export type { Stripe };
