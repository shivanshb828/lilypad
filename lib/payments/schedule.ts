/**
 * Rent schedule builder. Pure and deterministic: the same inputs always yield
 * the same periods, so cron can recompute the schedule instead of storing it.
 *
 * Periods are anchored to the check-in day of month. A check-in on the 31st
 * clamps to the last day of shorter months (Jan 31 -> Feb 28 -> Mar 31).
 * The final period is prorated by days against the natural month length.
 */

import {
  addDays,
  addMonthsClamped,
  daysBetween,
  isBefore,
  minIsoDate,
  type IsoDate,
} from "./dates";
import { divideRoundHalfUp } from "./fees";

export type RentPeriodKind = "first_month" | "recurring_rent";

export interface RentPeriod {
  /** 0-based position in the schedule. */
  index: number;
  kind: RentPeriodKind;
  /** Inclusive. */
  periodStart: IsoDate;
  /** Exclusive. Equals checkOut for the last period. */
  periodEnd: IsoDate;
  /** Days in [periodStart, periodEnd). */
  days: number;
  /** True when the period is shorter than a natural month and was prorated. */
  prorated: boolean;
  /** Full monthly rent, or the prorated amount for a short last period. */
  amountCents: number;
  /**
   * Date the off-session charge is attempted: periodStart - chargeLeadDays.
   * Null for first_month, which is paid at booking confirmation together with
   * the deposit.
   */
  scheduledFor: IsoDate | null;
}

export interface BuildRentScheduleInput {
  checkIn: IsoDate;
  checkOut: IsoDate;
  monthlyCents: number;
  /** Days before each period start that recurring rent is charged. */
  chargeLeadDays: number;
}

export function buildRentSchedule({
  checkIn,
  checkOut,
  monthlyCents,
  chargeLeadDays,
}: BuildRentScheduleInput): RentPeriod[] {
  if (!isBefore(checkIn, checkOut)) {
    throw new RangeError(`checkOut (${checkOut}) must be after checkIn (${checkIn})`);
  }
  if (!Number.isSafeInteger(monthlyCents) || monthlyCents < 0) {
    throw new RangeError(`monthlyCents must be a non-negative integer, got ${monthlyCents}`);
  }
  if (!Number.isSafeInteger(chargeLeadDays) || chargeLeadDays < 0) {
    throw new RangeError(`chargeLeadDays must be a non-negative integer, got ${chargeLeadDays}`);
  }

  const periods: RentPeriod[] = [];
  for (let index = 0; ; index++) {
    const periodStart = addMonthsClamped(checkIn, index);
    if (!isBefore(periodStart, checkOut)) break;
    const naturalEnd = addMonthsClamped(checkIn, index + 1);
    const periodEnd = minIsoDate(naturalEnd, checkOut);
    const days = daysBetween(periodStart, periodEnd);
    const naturalDays = daysBetween(periodStart, naturalEnd);
    const prorated = days < naturalDays;
    const kind: RentPeriodKind = index === 0 ? "first_month" : "recurring_rent";
    periods.push({
      index,
      kind,
      periodStart,
      periodEnd,
      days,
      prorated,
      amountCents: prorated ? divideRoundHalfUp(monthlyCents * days, naturalDays) : monthlyCents,
      scheduledFor: kind === "first_month" ? null : addDays(periodStart, -chargeLeadDays),
    });
  }
  return periods;
}

/** Sum of every period's amount; what the tenant owes for the whole stay before fees. */
export function totalRentCents(schedule: readonly RentPeriod[]): number {
  return schedule.reduce((sum, p) => sum + p.amountCents, 0);
}
