import type { DemoBooking, DemoBookingStatus } from "@/lib/demo/store";
import type { MoneyLine } from "@/components/ui/money-breakdown";
import { buildRentSchedule, type RentPeriod } from "@/lib/payments/schedule";
import { RENT_CHARGE_LEAD_DAYS } from "./dashboard";
import { releaseDate } from "./payouts";

export const BOOKING_STATUS_LABEL: Record<DemoBookingStatus, string> = {
  requested: "Requested",
  accepted: "Accepted, awaiting payment",
  confirmed: "Paid and held",
  active: "Moved in",
  completed: "Completed",
  cancelled: "Cancelled",
};

export type TimelineStep = { label: string; state: "done" | "current" | "todo" };

/**
 * The three-step payment protection timeline the tenant sees on a booking.
 * requested/accepted: nothing paid yet. confirmed: paid, held. active or
 * later: released.
 */
export function protectionTimeline(booking: DemoBooking): TimelineStep[] {
  const release = `Released to host on ${releaseDate(booking.checkIn)}`;
  switch (booking.status) {
    case "requested":
    case "accepted":
      return [
        { label: "Paid", state: "current" },
        { label: "Held by Lilypad", state: "todo" },
        { label: release, state: "todo" },
      ];
    case "confirmed":
      return [
        { label: "Paid", state: "done" },
        { label: "Held by Lilypad", state: "current" },
        { label: release, state: "todo" },
      ];
    case "active":
    case "completed":
      return [
        { label: "Paid", state: "done" },
        { label: "Held by Lilypad", state: "done" },
        {
          label: booking.moveInConfirmedAt
            ? `Released to host on ${booking.moveInConfirmedAt.slice(0, 10)}`
            : release,
          state: "done",
        },
      ];
    case "cancelled":
      return [
        { label: "Paid", state: "todo" },
        { label: "Held by Lilypad", state: "todo" },
        { label: release, state: "todo" },
      ];
  }
}

/** What the tenant paid (or will pay) at confirmation. */
export function bookingMoneyLines(booking: DemoBooking): { lines: MoneyLine[]; total: number } {
  const lines: MoneyLine[] = [
    { label: "Deposit", cents: booking.depositCents, note: "refundable" },
    { label: "First month", cents: booking.monthlyRentCents },
    { label: "Lilypad fee", cents: booking.platformFeeCents, note: "6% of rent" },
  ];
  if (booking.stipendAppliedCents > 0) {
    lines.push({ label: "Employer stipend", cents: -booking.stipendAppliedCents, muted: true });
  }
  const total =
    booking.chargedCents ||
    booking.depositCents +
      booking.monthlyRentCents +
      booking.platformFeeCents -
      booking.stipendAppliedCents;
  return { lines, total };
}

export type RentRow = RentPeriod & { status: "Paid" | "Scheduled" };

/** Rent rows for the tenant's schedule table: first month paid at confirmation, the rest scheduled. */
export function tenantRentRows(booking: DemoBooking): RentRow[] {
  return buildRentSchedule({
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    monthlyCents: booking.monthlyRentCents,
    chargeLeadDays: RENT_CHARGE_LEAD_DAYS,
  }).map((p) => ({ ...p, status: p.kind === "first_month" ? "Paid" : "Scheduled" }));
}
