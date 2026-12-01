import { describe, expect, it } from "vitest";
import {
  DEFAULT_MIN_STAY_DAYS,
  REASON,
  bedroomsRequired,
  checkHardConstraints,
  commonDateWindow,
  computeShares,
  requestedDays,
} from "./constraints";
import { CITY_SF, ana, ben, candidate, chloe, listing } from "./test-fixtures";

const expectFail = (
  members: Parameters<typeof checkHardConstraints>[0],
  l: Parameters<typeof checkHardConstraints>[1],
) => {
  const result = checkHardConstraints(members, l);
  expect(result.ok).toBe(false);
  return result.ok ? [] : result.reasons;
};

describe("commonDateWindow", () => {
  it("returns null for no members", () => {
    expect(commonDateWindow([])).toBeNull();
  });

  it("widens a single member's dates by flex", () => {
    const w = commonDateWindow([
      candidate({ userId: "a", checkIn: "2027-06-07", checkOut: "2027-08-27", dateFlexDays: 7 }),
    ]);
    expect(w).toEqual({ start: "2027-05-31", end: "2027-09-03", days: 95 });
  });

  it("intersects flexed ranges and clips to the listing", () => {
    expect(commonDateWindow([ana, ben, chloe])).toEqual({
      start: "2027-06-09",
      end: "2027-08-30",
      days: 82,
    });
    expect(commonDateWindow([ana, ben, chloe], listing())).toEqual({
      start: "2027-06-15",
      end: "2027-08-30",
      days: 76,
    });
  });

  it("returns null when ranges do not overlap", () => {
    const a = candidate({
      userId: "a",
      checkIn: "2027-06-01",
      checkOut: "2027-06-30",
      dateFlexDays: 0,
    });
    const b = candidate({
      userId: "b",
      checkIn: "2027-07-01",
      checkOut: "2027-07-31",
      dateFlexDays: 0,
    });
    expect(commonDateWindow([a, b])).toBeNull();
  });

  it("handles month boundaries without timezone drift", () => {
    const a = candidate({
      userId: "a",
      checkIn: "2027-03-01",
      checkOut: "2027-03-31",
      dateFlexDays: 0,
    });
    expect(commonDateWindow([a])).toEqual({ start: "2027-03-01", end: "2027-03-31", days: 30 });
    expect(requestedDays(a)).toBe(30);
  });
});

describe("computeShares", () => {
  it("splits evenly with the remainder to the lead", () => {
    expect(computeShares(540_000, ["lead", "b", "c"])).toEqual({
      lead: 180_000,
      b: 180_000,
      c: 180_000,
    });
    expect(computeShares(100_001, ["lead", "b", "c"])).toEqual({
      lead: 33_335,
      b: 33_333,
      c: 33_333,
    });
  });

  it("returns an empty map for no members", () => {
    expect(computeShares(100, [])).toEqual({});
  });
});

describe("bedroomsRequired", () => {
  it("gives private_only members their own room and pairs shared_ok members", () => {
    const p = (id: string) => candidate({ userId: id, bedroomPreference: "private_only" });
    const s = (id: string) => candidate({ userId: id, bedroomPreference: "shared_ok" });
    expect(bedroomsRequired([p("a"), p("b")])).toBe(2);
    expect(bedroomsRequired([p("a"), s("b"), s("c")])).toBe(2);
    expect(bedroomsRequired([p("a"), s("b"), s("c"), s("d")])).toBe(3);
    expect(bedroomsRequired([])).toBe(0);
  });
});

describe("checkHardConstraints", () => {
  it("passes an empty group and the worked example", () => {
    expect(checkHardConstraints([], null)).toEqual({ ok: true });
    expect(checkHardConstraints([ana, ben, chloe], null)).toEqual({ ok: true });
    expect(checkHardConstraints([ana, ben, chloe], listing())).toEqual({ ok: true });
  });

  it("fails on different cities", () => {
    const reasons = expectFail([ana, candidate({ userId: "sf", cityId: CITY_SF })], null);
    expect(reasons).toContain(REASON.cityMismatch);
  });

  it("fails when the listing is in another city", () => {
    const reasons = expectFail([ana, ben], listing({ cityId: CITY_SF }));
    expect(reasons).toContain(REASON.listingCityMismatch);
  });

  it("ignores listing city when the listing has none", () => {
    expect(
      checkHardConstraints([ana, ben], listing({ cityId: null, priceCents: 360_000 })).ok,
    ).toBe(true);
  });

  it("fails when dates do not overlap at all", () => {
    const early = candidate({
      userId: "early",
      checkIn: "2027-01-05",
      checkOut: "2027-03-01",
      dateFlexDays: 0,
    });
    expect(expectFail([ana, early], null)).toContain(REASON.noDateOverlap);
  });

  it("fails when the common window is shorter than the default minimum without a listing", () => {
    const short = candidate({
      userId: "short",
      checkIn: "2027-08-15",
      checkOut: "2027-09-30",
      dateFlexDays: 0,
    });
    // ana flexed ends 2027-09-03, so the window is Aug 15 - Sep 3 = 19 days.
    const reasons = expectFail([ana, short], null);
    expect(reasons).toContain(`${REASON.dateWindowTooShort}:19<${DEFAULT_MIN_STAY_DAYS}`);
  });

  it("uses the listing's minStayDays and availability", () => {
    // 360000 / 2 = 180000 keeps budget out of the picture; the window is Jun 15 - Aug 31 = 77 days.
    expect(
      checkHardConstraints([ana, ben], listing({ minStayDays: 77, priceCents: 360_000 })).ok,
    ).toBe(true);
    const reasons = expectFail([ana, ben], listing({ minStayDays: 78, priceCents: 360_000 }));
    expect(reasons).toContain(`${REASON.dateWindowTooShort}:77<78`);
    expect(
      expectFail([ana], listing({ availableFrom: "2027-09-10", availableTo: "2027-12-01" })),
    ).toContain(REASON.noDateOverlap);
  });

  it("fails on disjoint budgets without a listing", () => {
    const rich = candidate({ userId: "rich", budgetMinCents: 250_000, budgetMaxCents: 300_000 });
    expect(expectFail([ana, rich], null)).toContain(REASON.budgetRangesDisjoint);
  });

  it("fails when a member's share is outside their range", () => {
    // 540000 / 2 = 270000 each, above ana's 200000 max and ben's 220000 max.
    const reasons = expectFail([ana, ben], listing());
    expect(reasons).toContain(`${REASON.budgetShareOutOfRange}:ana`);
    expect(reasons).toContain(`${REASON.budgetShareOutOfRange}:ben`);
    // Too cheap also fails: 120000 / 3 = 40000, below every minimum.
    expect(expectFail([ana, ben, chloe], listing({ priceCents: 120_000 }))).toContain(
      `${REASON.budgetShareOutOfRange}:chloe`,
    );
  });

  it("charges the remainder to the lead when checking budgets", () => {
    const lead = candidate({ userId: "lead", budgetMinCents: 0, budgetMaxCents: 33_334 });
    const other = candidate({ userId: "other", budgetMinCents: 0, budgetMaxCents: 33_334 });
    const third = candidate({ userId: "third", budgetMinCents: 0, budgetMaxCents: 33_334 });
    const reasons = expectFail([lead, other, third], listing({ priceCents: 100_001 }));
    expect(reasons).toEqual([`${REASON.budgetShareOutOfRange}:lead`]);
  });

  it("applies gender preference symmetrically", () => {
    const womenOnly = candidate({ userId: "wo", gender: "woman", genderPreference: "women_only" });
    expect(expectFail([womenOnly, ben], null)).toContain(`${REASON.genderPreferenceConflict}:wo`);
    expect(expectFail([ben, womenOnly], null)).toContain(`${REASON.genderPreferenceConflict}:wo`);
    expect(checkHardConstraints([womenOnly, ana], null).ok).toBe(true);
    // A nonbinary member does not satisfy women_only; a null gender never satisfies a restriction.
    expect(
      expectFail([womenOnly, candidate({ userId: "nb", gender: "nonbinary" })], null),
    ).toContain(`${REASON.genderPreferenceConflict}:wo`);
    expect(expectFail([womenOnly, candidate({ userId: "unknown", gender: null })], null)).toContain(
      `${REASON.genderPreferenceConflict}:wo`,
    );
    // The preference holder must satisfy it too.
    const manWantsWomenOnly = candidate({
      userId: "m",
      gender: "man",
      genderPreference: "women_only",
    });
    expect(expectFail([manWantsWomenOnly, ana], null)).toContain(
      `${REASON.genderPreferenceConflict}:m`,
    );
  });

  it("applies the listing's gender restriction to every member", () => {
    const reasons = expectFail([ana, ben, chloe], listing({ genderRestriction: "women_only" }));
    expect(reasons).toEqual([`${REASON.listingGenderRestriction}:ben`]);
    expect(
      expectFail([ana, chloe], listing({ genderRestriction: "men_only", priceCents: 360_000 })),
    ).toEqual([
      `${REASON.listingGenderRestriction}:ana`,
      `${REASON.listingGenderRestriction}:chloe`,
    ]);
  });

  it("blocks never-smokers from grouping with ok-smokers but allows outside_only", () => {
    const smoker = candidate({ userId: "smoker", smoking: "ok" });
    expect(expectFail([ana, smoker], null)).toContain(REASON.smokingConflict);
    expect(checkHardConstraints([ana, chloe], null).ok).toBe(true);
    expect(checkHardConstraints([chloe, smoker], null).ok).toBe(true);
  });

  it("requires enough bedrooms and group permission", () => {
    expect(expectFail([ana, ben, chloe], listing({ bedrooms: 2 }))).toContain(
      `${REASON.bedroomsInsufficient}:3>2`,
    );
    const sharedBen = { ...ben, bedroomPreference: "shared_ok" as const };
    const sharedChloe = { ...chloe, bedroomPreference: "shared_ok" as const };
    expect(checkHardConstraints([ana, sharedBen, sharedChloe], listing({ bedrooms: 2 })).ok).toBe(
      true,
    );
    expect(expectFail([ana, ben], listing({ allowsGroups: false, priceCents: 360_000 }))).toEqual([
      REASON.listingDisallowsGroups,
    ]);
    // A single intern can still take a listing that disallows groups.
    expect(
      checkHardConstraints(
        [ana],
        listing({ allowsGroups: false, bedrooms: 1, priceCents: 180_000 }),
      ).ok,
    ).toBe(true);
  });

  it("reports every failing constraint at once", () => {
    const reasons = expectFail(
      [
        ana,
        candidate({
          userId: "x",
          cityId: CITY_SF,
          smoking: "ok",
          budgetMinCents: 300_000,
          budgetMaxCents: 400_000,
        }),
      ],
      null,
    );
    expect(reasons).toEqual([
      REASON.cityMismatch,
      REASON.budgetRangesDisjoint,
      REASON.smokingConflict,
    ]);
  });
});
