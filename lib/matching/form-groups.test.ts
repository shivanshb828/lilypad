import { describe, expect, it } from "vitest";
import { REASON } from "./constraints";
import {
  compareCandidates,
  eligibleCandidates,
  rankCandidatesForPond,
  rankListingsForPond,
  suggestMembers,
} from "./form-groups";
import {
  CITY_SF,
  ana,
  ben,
  candidate,
  chloe,
  listing,
  pond,
  workedExampleListing,
} from "./test-fixtures";
import type { MatchCandidate } from "./types";

/** Same profile as ana (same company, early riser, tidy, never smokes). */
const dana = candidate({
  ...ana,
  userId: "dana",
  gender: "woman",
  updatedAt: "2027-03-04T00:00:00.000Z",
});
/** Identical to dana except id and a later updatedAt. */
const eli = candidate({ ...dana, userId: "eli", updatedAt: "2027-03-05T00:00:00.000Z" });
/** Hard-fails with ana: "ok" smoker vs "never". */
const finn = candidate({ userId: "finn", smoking: "ok", updatedAt: "2027-03-06T00:00:00.000Z" });
/** Ineligible: wrong city. */
const gia = candidate({ userId: "gia", cityId: CITY_SF, updatedAt: "2027-03-07T00:00:00.000Z" });
/** Hard-fails with the listing: share of 180000 is below her minimum. */
const hana = candidate({
  userId: "hana",
  budgetMinCents: 250_000,
  budgetMaxCents: 300_000,
  updatedAt: "2027-03-08T00:00:00.000Z",
});
/** Hard-fails: winter dates. */
const ivan = candidate({
  userId: "ivan",
  checkIn: "2027-12-01",
  checkOut: "2028-02-28",
  updatedAt: "2027-03-09T00:00:00.000Z",
});
/** Hard-fails: wants men only, ana is a woman. */
const jo = candidate({
  userId: "jo",
  gender: "man",
  genderPreference: "men_only",
  updatedAt: "2027-03-10T00:00:00.000Z",
});
/** Compatible but a poor lifestyle fit. */
const kai = candidate({
  userId: "kai",
  gender: "nonbinary",
  companyId: "initech",
  officeCityId: CITY_SF,
  sleepSchedule: "late",
  cleanliness: 1,
  guests: 5,
  smoking: "outside_only",
  updatedAt: "2027-03-11T00:00:00.000Z",
});

const CANDIDATES: MatchCandidate[] = [ben, chloe, dana, eli, finn, gia, hana, ivan, jo, kai];

const shuffled = <T>(items: readonly T[]): T[] => {
  // Fixed permutation so the test itself is deterministic.
  const order = [7, 2, 9, 0, 5, 3, 8, 1, 6, 4];
  return order.map((i) => items[i]).filter((x): x is T => x !== undefined);
};

describe("compareCandidates and eligibleCandidates", () => {
  it("orders by updatedAt then userId", () => {
    const a = candidate({ userId: "b", updatedAt: "2027-01-01T00:00:00.000Z" });
    const b = candidate({ userId: "a", updatedAt: "2027-01-02T00:00:00.000Z" });
    const c = candidate({ userId: "a", updatedAt: "2027-01-01T00:00:00.000Z" });
    expect(
      [a, b, c].sort(compareCandidates).map((m) => m.userId + m.updatedAt.slice(8, 10)),
    ).toEqual(["a01", "b01", "a02"]);
    expect(compareCandidates(a, { ...a })).toBe(0);
  });

  it("drops members, other cities, duplicates, and pond gender mismatches", () => {
    const eligible = eligibleCandidates(pond(), [ana], [...CANDIDATES, ana, ben]);
    expect(eligible.map((m) => m.userId)).toEqual([
      "ben",
      "chloe",
      "dana",
      "eli",
      "finn",
      "hana",
      "ivan",
      "jo",
      "kai",
    ]);
    const womenOnly = eligibleCandidates(
      pond({ genderPreference: "women_only" }),
      [ana],
      CANDIDATES,
    );
    expect(womenOnly.map((m) => m.userId)).toEqual([
      "chloe",
      "dana",
      "eli",
      "finn",
      "hana",
      "ivan",
    ]);
    const menOnly = eligibleCandidates(pond({ genderPreference: "men_only" }), [], CANDIDATES);
    expect(menOnly.map((m) => m.userId)).toEqual(["ben", "jo"]);
    expect(eligibleCandidates(pond({ cityId: null }), [], [gia]).map((m) => m.userId)).toEqual([
      "gia",
    ]);
  });
});

describe("rankCandidatesForPond", () => {
  it("lists only compatible candidates, best first, with stable tie order", () => {
    const ranked = rankCandidatesForPond(pond(), [ana], CANDIDATES, workedExampleListing);
    expect(ranked.map((r) => r.candidate.userId)).toEqual(["dana", "eli", "ben", "chloe", "kai"]);
    const scores = ranked.map((r) => r.score);
    expect(scores[0]).toBe(90);
    expect(scores[1]).toBe(90);
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i - 1]).toBeGreaterThanOrEqual(scores[i] ?? 0);
    }
  });

  it("scores shares against the planned size while forming", () => {
    // ana alone on a 540000 unit would be 270000 for two people; with plannedSize 3 it is 180000.
    const ranked = rankCandidatesForPond(
      pond({ targetSize: 3 }),
      [ana],
      [ben],
      workedExampleListing,
    );
    expect(ranked).toHaveLength(1);
    expect(
      rankCandidatesForPond(pond({ targetSize: 2 }), [ana], [ben], workedExampleListing),
    ).toHaveLength(0);
  });

  it("works without a listing", () => {
    // hana's range [250000, 300000] is disjoint from ana's, so she is out even without a listing.
    const ranked = rankCandidatesForPond(pond(), [ana], CANDIDATES, null);
    expect(ranked.map((r) => r.candidate.userId)).toEqual(["dana", "eli", "ben", "chloe", "kai"]);
    expect(ranked[0]?.breakdown.commute.applicable).toBe(false);
  });
});

describe("suggestMembers", () => {
  it("greedily fills the pond and records the join order", () => {
    const proposal = suggestMembers({
      pond: pond(),
      seedMembers: [ana],
      candidates: CANDIDATES,
      listing: workedExampleListing,
    });
    expect(proposal.members.map((m) => m.userId)).toEqual(["ana", "dana", "eli"]);
    expect(proposal.added).toEqual([
      { userId: "dana", groupScoreAfter: 90 },
      { userId: "eli", groupScoreAfter: 90 },
    ]);
    expect(proposal.isComplete).toBe(true);
    expect(proposal.targetSize).toBe(3);
    expect(proposal.pondId).toBe("pond-1");
    expect(proposal.score).toBe(90);
    expect(proposal.breakdown.commute.applicable).toBe(true);
  });

  it("is independent of candidate input order", () => {
    const a = suggestMembers({
      pond: pond(),
      seedMembers: [ana],
      candidates: CANDIDATES,
      listing: workedExampleListing,
    });
    const b = suggestMembers({
      pond: pond(),
      seedMembers: [ana],
      candidates: shuffled(CANDIDATES),
      listing: workedExampleListing,
    });
    const c = suggestMembers({
      pond: pond(),
      seedMembers: [ana],
      candidates: [...CANDIDATES].reverse(),
      listing: workedExampleListing,
    });
    expect(b).toEqual(a);
    expect(c).toEqual(a);
  });

  it("breaks ties by earliest updatedAt, then by userId", () => {
    const later = { ...dana, updatedAt: "2027-03-20T00:00:00.000Z" };
    const byTime = suggestMembers({
      pond: pond(),
      seedMembers: [ana],
      candidates: [later, eli],
      listing: workedExampleListing,
    });
    expect(byTime.added.map((a) => a.userId)).toEqual(["eli", "dana"]);

    const sameTime = { ...eli, updatedAt: dana.updatedAt };
    const byId = suggestMembers({
      pond: pond(),
      seedMembers: [ana],
      candidates: [sameTime, dana],
      listing: workedExampleListing,
    });
    expect(byId.added.map((a) => a.userId)).toEqual(["dana", "eli"]);
  });

  it("stops early when no remaining candidate fits", () => {
    // 640000 / 4 = 160000 per person, inside ana's and ben's ranges; nobody else passes.
    const proposal = suggestMembers({
      pond: pond({ targetSize: 4 }),
      seedMembers: [ana],
      candidates: [ben, finn, gia, hana, ivan, jo],
      listing: listing({ bedrooms: 4, priceCents: 640_000 }),
    });
    expect(proposal.members.map((m) => m.userId)).toEqual(["ana", "ben"]);
    expect(proposal.isComplete).toBe(false);
  });

  it("does nothing when the pond is already at target size", () => {
    const proposal = suggestMembers({
      pond: pond(),
      seedMembers: [ana, ben, chloe],
      candidates: CANDIDATES,
      listing: workedExampleListing,
    });
    expect(proposal.added).toEqual([]);
    expect(proposal.isComplete).toBe(true);
    expect(proposal.score).toBe(75);
  });

  it("respects an explicit targetSize override and the pond's gender preference", () => {
    const proposal = suggestMembers({
      pond: pond({ genderPreference: "women_only" }),
      seedMembers: [ana],
      candidates: CANDIDATES,
      listing: listing({ priceCents: 360_000 }),
      targetSize: 2,
    });
    expect(proposal.members.map((m) => m.userId)).toEqual(["ana", "dana"]);
    expect(proposal.targetSize).toBe(2);
  });

  it("seeds an empty pond from candidates alone", () => {
    const proposal = suggestMembers({
      pond: pond({ targetSize: 2 }),
      seedMembers: [],
      candidates: CANDIDATES,
      listing: null,
    });
    expect(proposal.members).toHaveLength(2);
    expect(proposal.members[0]?.userId).toBe("ben");
  });
});

describe("rankListingsForPond", () => {
  const members = [ana, ben, chloe];
  const l1 = workedExampleListing;
  const l0 = listing({ id: "listing-0" });
  const cheaper = listing({ id: "listing-cheaper", priceCents: 510_000 });
  const shortWindow = listing({
    id: "listing-short",
    availableFrom: "2027-07-01",
    availableTo: "2027-08-20",
  });
  const twoBed = listing({ id: "listing-2bed", bedrooms: 2 });
  const noGroups = listing({ id: "listing-solo", allowsGroups: false });
  const tooPricey = listing({ id: "listing-pricey", priceCents: 600_000 });

  it("excludes incompatible listings with reasons", () => {
    const { ranked, excluded } = rankListingsForPond(members, [twoBed, noGroups, tooPricey, l1]);
    expect(ranked.map((r) => r.listing.id)).toEqual(["listing-1"]);
    expect(excluded).toEqual([
      { listingId: "listing-2bed", reasons: [`${REASON.bedroomsInsufficient}:3>2`] },
      { listingId: "listing-solo", reasons: [REASON.listingDisallowsGroups] },
      { listingId: "listing-pricey", reasons: [`${REASON.budgetShareOutOfRange}:chloe`] },
    ]);
  });

  it("orders by score, then price, then id, and includes shares", () => {
    const { ranked } = rankListingsForPond(members, [l1, shortWindow, l0, cheaper]);
    expect(ranked.map((r) => r.listing.id)).toEqual([
      "listing-cheaper",
      "listing-0",
      "listing-1",
      "listing-short",
    ]);
    expect(ranked[1]?.score).toBe(75);
    expect(ranked[2]?.score).toBe(75);
    expect(ranked[0]?.score).toBeGreaterThanOrEqual(75);
    expect(ranked[3]?.score).toBeLessThan(75);
    expect(ranked[2]?.shares).toEqual({ ana: 180_000, ben: 180_000, chloe: 180_000 });
    expect(ranked[0]?.shares).toEqual({ ana: 170_000, ben: 170_000, chloe: 170_000 });
  });

  it("is deterministic regardless of input order", () => {
    const a = rankListingsForPond(members, [l1, shortWindow, l0, cheaper, twoBed]);
    const b = rankListingsForPond(members, [twoBed, cheaper, l0, shortWindow, l1]);
    expect(a.ranked).toEqual(b.ranked);
    expect(a.excluded).toEqual(b.excluded);
  });
});
