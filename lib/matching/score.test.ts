import { describe, expect, it } from "vitest";
import {
  COMPONENT_ORDER,
  WEIGHTS,
  commuteMemberRaw,
  companyPairRaw,
  describeCompatibility,
  scalePairRaw,
  scoreGroup,
  scorePair,
  sleepPairRaw,
  smokingPairRaw,
  totalScore,
} from "./score";
import { ana, ben, candidate, chloe, listing, workedExampleListing } from "./test-fixtures";

describe("weights", () => {
  it("sum to 100 and lifestyle sums to 35", () => {
    expect(COMPONENT_ORDER.reduce((acc, k) => acc + WEIGHTS[k], 0)).toBe(100);
    expect(WEIGHTS.sleep + WEIGHTS.cleanliness + WEIGHTS.guests + WEIGHTS.smoking).toBe(35);
  });
});

describe("pair terms", () => {
  it("sleep: same 1, flexible 0.75, early vs late 0", () => {
    expect(sleepPairRaw("early", "early")).toBe(1);
    expect(sleepPairRaw("early", "flexible")).toBe(0.75);
    expect(sleepPairRaw("flexible", "late")).toBe(0.75);
    expect(sleepPairRaw("early", "late")).toBe(0);
  });

  it("1-5 scales: 1 - |a-b|/4", () => {
    expect(scalePairRaw(3, 3)).toBe(1);
    expect(scalePairRaw(4, 3)).toBe(0.75);
    expect(scalePairRaw(1, 5)).toBe(0);
  });

  it("smoking: never=1, outside_only=2, ok=3 over a range of 2", () => {
    expect(smokingPairRaw("never", "never")).toBe(1);
    expect(smokingPairRaw("never", "outside_only")).toBe(0.5);
    expect(smokingPairRaw("outside_only", "ok")).toBe(0.5);
    expect(smokingPairRaw("never", "ok")).toBe(0);
  });

  it("company: same company 1, same office city 0.5, else 0; null companies never match", () => {
    expect(companyPairRaw(ana, ben)).toBe(1);
    expect(companyPairRaw(ana, chloe)).toBe(0.5);
    const noCompany = candidate({ userId: "n", companyId: null, officeCityId: null });
    const noCompany2 = candidate({ userId: "n2", companyId: null, officeCityId: null });
    expect(companyPairRaw(noCompany, noCompany2)).toBe(0);
    expect(
      companyPairRaw(
        noCompany,
        candidate({ userId: "o", companyId: null, officeCityId: "city-sf" }),
      ),
    ).toBe(0);
  });

  it("commute: 1 at half the max, 0.5 at the max, 0 at 1.5x the max", () => {
    expect(commuteMemberRaw(20, 40)).toBe(1);
    expect(commuteMemberRaw(10, 40)).toBe(1);
    expect(commuteMemberRaw(40, 40)).toBe(0.5);
    expect(commuteMemberRaw(60, 40)).toBe(0);
    expect(commuteMemberRaw(90, 40)).toBe(0);
    expect(commuteMemberRaw(10, 0)).toBe(0);
  });
});

describe("scoreGroup: worked example from docs/matching.md", () => {
  it("reproduces every component and the total", () => {
    const { score, breakdown } = scoreGroup([ana, ben, chloe], workedExampleListing);
    expect(breakdown.dates).toMatchObject({
      weight: 20,
      raw: 0.9422,
      points: 18.84,
      applicable: true,
    });
    expect(breakdown.budget).toMatchObject({
      weight: 15,
      raw: 0.6222,
      points: 9.33,
      applicable: true,
    });
    expect(breakdown.commute).toMatchObject({
      weight: 20,
      raw: 0.738,
      points: 14.76,
      applicable: true,
    });
    expect(breakdown.company).toMatchObject({
      weight: 10,
      raw: 0.6667,
      points: 6.67,
      applicable: true,
    });
    expect(breakdown.sleep).toMatchObject({ weight: 10, raw: 0.5, points: 5, applicable: true });
    expect(breakdown.cleanliness).toMatchObject({
      weight: 10,
      raw: 0.8333,
      points: 8.33,
      applicable: true,
    });
    expect(breakdown.guests).toMatchObject({
      weight: 10,
      raw: 0.8333,
      points: 8.33,
      applicable: true,
    });
    expect(breakdown.smoking).toMatchObject({
      weight: 5,
      raw: 0.6667,
      points: 3.33,
      applicable: true,
    });
    // 18.84 + 9.33 + 14.76 + 6.67 + 5 + 8.33 + 8.33 + 3.33 = 74.59 -> 75
    expect(score).toBe(75);
  });

  it("is deterministic and order-independent for the same members", () => {
    const a = scoreGroup([ana, ben, chloe], workedExampleListing);
    const b = scoreGroup([ana, ben, chloe], workedExampleListing);
    expect(a).toEqual(b);
    // Reordering non-lead members does not change pairwise or window terms. Shares are
    // equal here (no remainder), so the budget term is identical too.
    expect(scoreGroup([ana, chloe, ben], workedExampleListing).score).toBe(75);
  });

  it("returns integers between 0 and 100", () => {
    const { score } = scoreGroup([ana, ben, chloe], workedExampleListing);
    expect(Number.isInteger(score)).toBe(true);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe("scoreGroup: applicability", () => {
  it("marks commute as not applicable without a listing and renormalises", () => {
    const { score, breakdown } = scoreGroup([ana, ben, chloe], null);
    expect(breakdown.commute.applicable).toBe(false);
    expect(breakdown.commute.points).toBe(0);
    // Without a listing the window is Jun 9 - Aug 30 = 82 days, covering every request.
    expect(breakdown.dates.raw).toBe(1);
    // Budget proxy: common range [160000, 190000], midpoint 175000.
    // ana: 1 - 0/25000 = 1; ben: 1 - 15000/30000 = 0.5; chloe: 1 - 10000/25000 = 0.6 -> 0.7
    expect(breakdown.budget.raw).toBe(0.7);
    // (20 + 10.5 + 6.67 + 5 + 8.33 + 8.33 + 3.33) / 80 * 100 = 77.7 -> 78
    expect(score).toBe(78);
  });

  it("marks commute as not applicable when no member has an office", () => {
    const noOffice = [ana, ben].map((m) => ({ ...m, officeLat: null, officeLng: null }));
    const { breakdown } = scoreGroup(noOffice, listing({ priceCents: 380_000 }));
    expect(breakdown.commute.applicable).toBe(false);
  });

  it("averages commute only over members with an office", () => {
    const withOffice = scoreGroup(
      [ana, { ...ben, officeLat: null, officeLng: null }],
      listing({ priceCents: 380_000 }),
    );
    // ana only: 36 minutes of 45 -> 1.5 - 0.8 = 0.7
    expect(withOffice.breakdown.commute.raw).toBe(0.7);
  });

  it("marks pairwise terms as not applicable for a single member", () => {
    const { breakdown, score } = scoreGroup([ana], listing({ bedrooms: 1, priceCents: 180_000 }));
    expect(breakdown.company.applicable).toBe(false);
    expect(breakdown.sleep.applicable).toBe(false);
    expect(breakdown.cleanliness.applicable).toBe(false);
    expect(breakdown.guests.applicable).toBe(false);
    expect(breakdown.smoking.applicable).toBe(false);
    expect(breakdown.dates.applicable).toBe(true);
    expect(breakdown.commute.applicable).toBe(true);
    expect(score).toBeGreaterThan(0);
  });

  it("scores 0 for an empty group", () => {
    expect(scoreGroup([], null).score).toBe(0);
  });

  it("gives dates 0 when there is no common window", () => {
    const far = candidate({
      userId: "far",
      checkIn: "2028-01-01",
      checkOut: "2028-03-01",
      dateFlexDays: 0,
    });
    expect(scoreGroup([ana, far], null).breakdown.dates.raw).toBe(0);
  });

  it("gives budget 0 when ranges are disjoint and handles zero-width ranges", () => {
    const rich = candidate({ userId: "rich", budgetMinCents: 300_000, budgetMaxCents: 350_000 });
    expect(scoreGroup([ana, rich], null).breakdown.budget.raw).toBe(0);
    const exact = candidate({ userId: "exact", budgetMinCents: 180_000, budgetMaxCents: 180_000 });
    const off = candidate({ userId: "off", budgetMinCents: 170_000, budgetMaxCents: 170_000 });
    expect(scoreGroup([exact, ana, ben], listing()).breakdown.budget.raw).toBeCloseTo(
      (1 + 0.8 + 0.6667) / 3,
      3,
    );
    expect(scoreGroup([off, ana, ben], listing()).breakdown.budget.raw).toBeCloseTo(
      (0 + 0.8 + 0.6667) / 3,
      3,
    );
  });

  it("clamps dates at 1 when the window exceeds the request", () => {
    const shortStay = candidate({
      userId: "s",
      checkIn: "2027-07-01",
      checkOut: "2027-08-01",
      dateFlexDays: 30,
    });
    expect(
      scoreGroup([shortStay], listing({ bedrooms: 1, priceCents: 180_000 })).breakdown.dates.raw,
    ).toBe(1);
  });
});

describe("scorePair", () => {
  it("equals scoreGroup of the two members with no listing", () => {
    expect(scorePair(ana, ben)).toEqual(scoreGroup([ana, ben], null));
  });

  it("is symmetric", () => {
    expect(scorePair(ana, chloe).score).toBe(scorePair(chloe, ana).score);
  });

  it("scores identical twins at 100", () => {
    const twin = { ...ana, userId: "twin" };
    expect(scorePair(ana, twin).score).toBe(100);
  });
});

describe("totalScore and describeCompatibility", () => {
  it("renormalises over applicable weights", () => {
    const { breakdown } = scoreGroup([ana, ben, chloe], null);
    expect(totalScore(breakdown)).toBe(78);
  });

  it("describes only aggregate levels, never raw answers", () => {
    const { breakdown } = scoreGroup([ana, ben, chloe], workedExampleListing);
    const notes = describeCompatibility(breakdown);
    expect(notes.map((n) => n.key)).toEqual([...COMPONENT_ORDER]);
    expect(notes.find((n) => n.key === "dates")?.text).toBe("Strong match on dates");
    expect(notes.find((n) => n.key === "sleep")?.text).toBe("Different sleep schedule preferences");
    expect(notes.find((n) => n.key === "budget")?.level).toBe("good");
    for (const n of notes) {
      expect(n.text).not.toMatch(/early|late|never|outside_only|\d/);
    }
  });

  it("skips inapplicable components in notes", () => {
    const notes = describeCompatibility(scoreGroup([ana, ben], null).breakdown);
    expect(notes.some((n) => n.key === "commute")).toBe(false);
  });
});
