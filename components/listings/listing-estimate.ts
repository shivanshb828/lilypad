/**
 * What a tenant pays at booking for one listing. Pure; shared by the listing
 * page panel and the checkout breakdown so the numbers never disagree.
 */
import { computeCharge } from "@/lib/payments/fees";
import { getCompany } from "@/lib/demo/data";
import type { DemoSession } from "@/lib/demo/store";
import type { MoneyLine } from "@/components/ui/money-breakdown";

export const PLATFORM_FEE_BPS = 600;

export type BookingEstimate = {
  rentCents: number;
  depositCents: number;
  platformFeeCents: number;
  stipendAvailableCents: number;
  stipendAppliedCents: number;
  /** Rent + fee - stipend; what the card is charged for the first month. */
  rentChargedCents: number;
  /** rentCharged + deposit. */
  dueTodayCents: number;
};

/** Stipend the signed-in intern can apply, from their employer's default. Zero when not intern-verified. */
export function stipendForSession(session: DemoSession | null | undefined): number {
  if (!session?.isInternVerified || !session.companySlug) return 0;
  return getCompany(session.companySlug)?.employerAccount.defaultStipendCents ?? 0;
}

export function estimateBooking(
  listing: { priceCents: number; depositCents: number },
  stipendAvailableCents: number,
): BookingEstimate {
  const charge = computeCharge({
    baseCents: listing.priceCents,
    feeBps: PLATFORM_FEE_BPS,
    stipendAvailableCents,
  });
  return {
    rentCents: listing.priceCents,
    depositCents: listing.depositCents,
    platformFeeCents: charge.platformFeeCents,
    stipendAvailableCents,
    stipendAppliedCents: charge.stipendAppliedCents,
    rentChargedCents: charge.chargedAmountCents,
    dueTodayCents: charge.chargedAmountCents + listing.depositCents,
  };
}

export function estimateLines(e: BookingEstimate): MoneyLine[] {
  const lines: MoneyLine[] = [
    { label: "First month's rent", cents: e.rentCents },
    { label: "Deposit", cents: e.depositCents, note: "refundable" },
    { label: "Lilypad fee", cents: e.platformFeeCents, note: "6% of rent" },
  ];
  if (e.stipendAppliedCents > 0) {
    lines.push({ label: "Employer stipend applied", cents: -e.stipendAppliedCents });
  }
  return lines;
}
