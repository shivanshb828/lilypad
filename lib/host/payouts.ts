import type { DemoBooking } from "@/lib/demo/store";
import { addDays } from "@/lib/payments/dates";
import { buildRentSchedule } from "@/lib/payments/schedule";
import { RELEASE_HOURS, RENT_CHARGE_LEAD_DAYS } from "./dashboard";

export type PayoutLineStatus = "awaiting_payment" | "held" | "scheduled" | "paid";

export type PayoutLine = {
  bookingId: string;
  listingSlug: string;
  kind: "deposit" | "first_month" | "recurring_rent";
  label: string;
  periodStart: string;
  periodEnd: string;
  amountCents: number;
  /** ISO timestamp when the money reaches the host. */
  releaseAt: string;
  status: PayoutLineStatus;
};

/** ISO timestamp 48 hours after midnight UTC on check-in day. */
export function releaseTimestamp(checkIn: string, hours = RELEASE_HOURS): string {
  const t = Date.parse(`${checkIn}T00:00:00Z`) + hours * 3_600_000;
  return new Date(t).toISOString();
}

/**
 * Host-side ledger for one booking. Deposit and first month are held from
 * payment until 48 hours after check-in (or the tenant's confirmation);
 * later months are charged 3 days before each period and released on the
 * period start. `now` is injected so the result is deterministic.
 */
export function payoutLinesForBooking(booking: DemoBooking, now: Date): PayoutLine[] {
  const paid = ["confirmed", "active", "completed"].includes(booking.status);
  const awaiting = booking.status === "accepted";
  if (!paid && !awaiting) return [];

  const schedule = buildRentSchedule({
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    monthlyCents: booking.monthlyRentCents,
    chargeLeadDays: RENT_CHARGE_LEAD_DAYS,
  });
  const first = schedule[0];
  if (!first) return [];

  const firstRelease = booking.moveInConfirmedAt ?? releaseTimestamp(booking.checkIn);
  const released = paid && Date.parse(firstRelease) <= now.getTime();
  const heldStatus: PayoutLineStatus = awaiting ? "awaiting_payment" : released ? "paid" : "held";

  const lines: PayoutLine[] = [
    {
      bookingId: booking.id,
      listingSlug: booking.listingSlug,
      kind: "deposit",
      label: "Deposit",
      periodStart: booking.checkIn,
      periodEnd: booking.checkOut,
      amountCents: booking.depositCents,
      releaseAt: firstRelease,
      status: heldStatus,
    },
    {
      bookingId: booking.id,
      listingSlug: booking.listingSlug,
      kind: "first_month",
      label: first.prorated ? "First month (prorated)" : "First month",
      periodStart: first.periodStart,
      periodEnd: first.periodEnd,
      amountCents: first.amountCents,
      releaseAt: firstRelease,
      status: heldStatus,
    },
  ];

  for (const p of schedule.slice(1)) {
    const releaseAt = `${p.periodStart}T00:00:00.000Z`;
    const isPast = paid && Date.parse(releaseAt) <= now.getTime();
    lines.push({
      bookingId: booking.id,
      listingSlug: booking.listingSlug,
      kind: "recurring_rent",
      label: p.prorated ? "Rent (prorated)" : "Rent",
      periodStart: p.periodStart,
      periodEnd: p.periodEnd,
      amountCents: p.amountCents,
      releaseAt,
      status: awaiting ? "awaiting_payment" : isPast ? "paid" : "scheduled",
    });
  }
  return lines;
}

export type PayoutTotals = { heldCents: number; scheduledCents: number; paidCents: number };

export function payoutTotals(lines: PayoutLine[]): PayoutTotals {
  return lines.reduce<PayoutTotals>(
    (acc, l) => {
      if (l.status === "held") acc.heldCents += l.amountCents;
      else if (l.status === "scheduled") acc.scheduledCents += l.amountCents;
      else if (l.status === "paid") acc.paidCents += l.amountCents;
      return acc;
    },
    { heldCents: 0, scheduledCents: 0, paidCents: 0 },
  );
}

/** Date the first release happens, formatted for the tenant timeline: checkIn + 48h as ISO date. */
export function releaseDate(checkIn: string): string {
  return addDays(checkIn, 2);
}
