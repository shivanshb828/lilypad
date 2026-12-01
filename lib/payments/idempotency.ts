/**
 * Deterministic idempotency keys sent to Stripe and stored on our rows.
 *
 * The same logical operation must always produce the same key so that a
 * retried cron run or a double-submitted action cannot create a second
 * PaymentIntent or Transfer. Pure; safe to import anywhere.
 */

import type { paymentKindEnum } from "@/db/schema/enums";
import type { IsoDate } from "./dates";

export type PaymentKind = (typeof paymentKindEnum.enumValues)[number];

/**
 * `${kind}:${bookingShareId}:${periodStart}` for rent, `${kind}:${bookingShareId}:none`
 * for deposits. For `stipend_funding` pass the stipend id as the scope id.
 */
export function idempotencyKeyForPayment(
  kind: PaymentKind,
  bookingShareId: string,
  periodStart: IsoDate | null,
): string {
  if (!bookingShareId) throw new RangeError("bookingShareId is required");
  return `${kind}:${bookingShareId}:${periodStart ?? "none"}`;
}

/** `payout:${paymentIntentId}` (our payment_intents.id, not the Stripe id). */
export function idempotencyKeyForPayout(paymentIntentId: string): string {
  if (!paymentIntentId) throw new RangeError("paymentIntentId is required");
  return `payout:${paymentIntentId}`;
}

/** `refund:${paymentIntentId}:${n}` where n is the 1-based refund sequence on that intent. */
export function idempotencyKeyForRefund(paymentIntentId: string, sequence: number): string {
  if (!paymentIntentId) throw new RangeError("paymentIntentId is required");
  if (!Number.isInteger(sequence) || sequence < 1)
    throw new RangeError("sequence must be a positive integer");
  return `refund:${paymentIntentId}:${sequence}`;
}

/** Stripe `transfer_group` that ties a booking's charges and transfers together. */
export function transferGroupForBooking(bookingId: string): string {
  if (!bookingId) throw new RangeError("bookingId is required");
  return `booking:${bookingId}`;
}
