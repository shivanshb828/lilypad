/**
 * Fee math. Pure, integer-cents only, no floating point in the result path.
 *
 * Rules (see docs/payments.md, "Fee math"):
 * - Platform fee = base * PLATFORM_FEE_BPS / 10_000, charged to the tenant on
 *   top of the base. The host always receives the full base.
 * - Stripe processing fees come out of the platform fee, never the host's share.
 * - Rounding: round half up to the nearest cent.
 * - Multi-payer shares must sum exactly to the total; remainder cents go to
 *   index 0 (the pond lead).
 */

import { daysBetween, type IsoDate } from "./dates";

export const BPS_DENOMINATOR = 10_000;

function assertNonNegativeInt(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer, got ${value}`);
  }
}

/**
 * Integer division rounded half up. Both arguments must be non-negative
 * integers and `denominator` must be > 0. Uses only integer arithmetic so
 * results are exact for any safe-integer input.
 */
export function divideRoundHalfUp(numerator: number, denominator: number): number {
  assertNonNegativeInt(numerator, "numerator");
  assertNonNegativeInt(denominator, "denominator");
  if (denominator === 0) throw new RangeError("denominator must be > 0");
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/** Platform fee in cents for a base amount, at `feeBps` basis points (600 = 6%). */
export function calculatePlatformFee(baseCents: number, feeBps: number): number {
  assertNonNegativeInt(baseCents, "baseCents");
  assertNonNegativeInt(feeBps, "feeBps");
  return divideRoundHalfUp(baseCents * feeBps, BPS_DENOMINATOR);
}

export interface ComputeChargeInput {
  /** Rent or deposit owed before fees or stipends. */
  baseCents: number;
  /** Platform fee in basis points, snapshotted on the booking. */
  feeBps: number;
  /** Employer stipend balance available to apply to this charge. Defaults to 0. */
  stipendAvailableCents?: number;
}

export interface ChargeBreakdown {
  baseCents: number;
  platformFeeCents: number;
  /** Stipend applied against base + fee. Never more than the stipend balance or the gross. */
  stipendAppliedCents: number;
  /** What the tenant's card is charged: base + fee - stipend. Zero means no PaymentIntent is needed. */
  chargedAmountCents: number;
  /** Transferred to the host on release. Always the full base. */
  hostAmountCents: number;
}

/**
 * Breaks a single charge into its parts. The stipend covers the gross amount
 * (base + platform fee) first, so an employer stipend large enough to cover
 * the whole month means the tenant is charged nothing and the platform fee is
 * paid out of the stipend.
 */
export function computeCharge({
  baseCents,
  feeBps,
  stipendAvailableCents = 0,
}: ComputeChargeInput): ChargeBreakdown {
  assertNonNegativeInt(baseCents, "baseCents");
  assertNonNegativeInt(stipendAvailableCents, "stipendAvailableCents");
  const platformFeeCents = calculatePlatformFee(baseCents, feeBps);
  const grossCents = baseCents + platformFeeCents;
  const stipendAppliedCents = Math.min(stipendAvailableCents, grossCents);
  return {
    baseCents,
    platformFeeCents,
    stipendAppliedCents,
    chargedAmountCents: grossCents - stipendAppliedCents,
    hostAmountCents: baseCents,
  };
}

/**
 * Even split of `totalCents` across `memberCount` payers. The shares always
 * sum to `totalCents`; any remainder cents go to index 0 (the pond lead).
 */
export function splitShares(totalCents: number, memberCount: number): number[] {
  assertNonNegativeInt(totalCents, "totalCents");
  if (!Number.isSafeInteger(memberCount) || memberCount < 1) {
    throw new RangeError(`memberCount must be a positive integer, got ${memberCount}`);
  }
  const each = Math.floor(totalCents / memberCount);
  const remainder = totalCents - each * memberCount;
  const shares = new Array<number>(memberCount).fill(each);
  shares[0] = each + remainder;
  return shares;
}

export interface ProrateRefundInput {
  /** Full amount paid for the period. */
  monthlyCents: number;
  /** Inclusive period start. */
  periodStart: IsoDate;
  /** Exclusive period end. */
  periodEnd: IsoDate;
  /** First day the tenant is not occupying. Refund covers [refundFrom, periodEnd). */
  refundFrom: IsoDate;
}

export interface ProratedRefund {
  daysInPeriod: number;
  /** Days refunded, clamped to [0, daysInPeriod]. */
  refundDays: number;
  /** monthlyCents * refundDays / daysInPeriod, rounded half up. */
  refundCents: number;
  /** monthlyCents - refundCents. */
  retainedCents: number;
}

/**
 * Prorates a refund by unused days. `refundFrom` before the period start
 * refunds everything; on or after the period end refunds nothing.
 */
export function prorateRefund({
  monthlyCents,
  periodStart,
  periodEnd,
  refundFrom,
}: ProrateRefundInput): ProratedRefund {
  assertNonNegativeInt(monthlyCents, "monthlyCents");
  const daysInPeriod = daysBetween(periodStart, periodEnd);
  if (daysInPeriod <= 0) {
    throw new RangeError(`periodEnd (${periodEnd}) must be after periodStart (${periodStart})`);
  }
  const rawRefundDays = daysBetween(refundFrom, periodEnd);
  const refundDays = Math.min(daysInPeriod, Math.max(0, rawRefundDays));
  const refundCents = divideRoundHalfUp(monthlyCents * refundDays, daysInPeriod);
  return { daysInPeriod, refundDays, refundCents, retainedCents: monthlyCents - refundCents };
}
