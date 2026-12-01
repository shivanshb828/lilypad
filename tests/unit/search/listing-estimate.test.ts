import { describe, expect, it } from "vitest";
import {
  estimateBooking,
  estimateLines,
  stipendForSession,
} from "@/components/listings/listing-estimate";
import type { DemoSession } from "@/lib/demo/store";

const listing = { priceCents: 185000, depositCents: 100000 };

const intern: DemoSession = {
  userId: "arjun_mehta",
  email: "arjun.mehta@gatech.edu",
  fullName: "Arjun Mehta",
  role: "tenant",
  isEduVerified: true,
  isInternVerified: true,
  companySlug: "tidewater-analytics",
  universitySlug: "georgia-tech",
};

describe("estimateBooking", () => {
  it("adds a 6% fee on rent only and never on the deposit", () => {
    const e = estimateBooking(listing, 0);
    expect(e.platformFeeCents).toBe(11100);
    expect(e.rentChargedCents).toBe(196100);
    expect(e.dueTodayCents).toBe(296100);
    expect(e.stipendAppliedCents).toBe(0);
  });

  it("applies the stipend to rent plus fee, capped at that gross", () => {
    const e = estimateBooking(listing, 150000);
    expect(e.stipendAppliedCents).toBe(150000);
    expect(e.rentChargedCents).toBe(46100);
    expect(e.dueTodayCents).toBe(146100);

    const big = estimateBooking(listing, 999999);
    expect(big.stipendAppliedCents).toBe(196100);
    expect(big.rentChargedCents).toBe(0);
    expect(big.dueTodayCents).toBe(100000);
  });

  it("lists a stipend line only when one applies", () => {
    expect(estimateLines(estimateBooking(listing, 0)).map((l) => l.label)).toEqual([
      "First month's rent",
      "Deposit",
      "Lilypad fee",
    ]);
    const withStipend = estimateLines(estimateBooking(listing, 50000));
    expect(withStipend.at(-1)).toEqual({ label: "Employer stipend applied", cents: -50000 });
  });
});

describe("stipendForSession", () => {
  it("uses the employer default for verified interns and zero otherwise", () => {
    expect(stipendForSession(intern)).toBe(150000);
    expect(stipendForSession({ ...intern, isInternVerified: false })).toBe(0);
    expect(stipendForSession({ ...intern, companySlug: null })).toBe(0);
    expect(stipendForSession(null)).toBe(0);
  });
});
