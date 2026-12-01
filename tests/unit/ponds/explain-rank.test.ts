import { describe, expect, it } from "vitest";
import { REASON, rankListingsForPond, type MemberLeftAction } from "@/lib/matching";
import { groupFriendlyListings, seedCandidate, toMatchListing } from "@/lib/ponds/adapters";
import { explainReason, explainReasons, memberLeftMessage } from "@/lib/ponds/explain";
import {
  plannedSplit,
  rankListingsForPondStatus,
  rankListingsWhileForming,
} from "@/lib/ponds/rank";

describe("explainReason", () => {
  it("names the viewer's budget position when the share is theirs", () => {
    const ctx = {
      viewerId: "me",
      viewerBudget: { minCents: 100_000, maxCents: 200_000 },
    };
    expect(
      explainReason(`${REASON.budgetShareOutOfRange}:me`, { ...ctx, viewerShareCents: 250_000 }),
    ).toBe("Budget: this pond's share is above your max.");
    expect(
      explainReason(`${REASON.budgetShareOutOfRange}:me`, { ...ctx, viewerShareCents: 50_000 }),
    ).toBe("Budget: this pond's share is below your min.");
    expect(explainReason(`${REASON.budgetShareOutOfRange}:me`, { viewerId: "me" })).toBe(
      "Budget: this pond's share is outside your range.",
    );
    expect(explainReason(`${REASON.budgetShareOutOfRange}:other`, ctx)).toBe(
      "Budget: the share is outside a member's range.",
    );
  });

  it("explains gender in terms of the pond or unit, never a person's answer", () => {
    expect(
      explainReason(`${REASON.genderPreferenceConflict}:emily`, {
        pondGenderPreference: "women_only",
      }),
    ).toBe("Gender: this pond is women only.");
    expect(explainReason(`${REASON.genderPreferenceConflict}:me`, { viewerId: "me" })).toBe(
      "Gender: your preference does not match everyone here.",
    );
    expect(
      explainReason(`${REASON.listingGenderRestriction}:me`, {
        listingGenderRestriction: "men_only",
      }),
    ).toBe("Gender: the unit is men only.");
  });

  it("covers every remaining code with plain copy", () => {
    expect(explainReason(REASON.cityMismatch)).toMatch(/^City:/);
    expect(explainReason(REASON.listingCityMismatch)).toMatch(/^City:/);
    expect(explainReason(REASON.noDateOverlap)).toMatch(/^Dates:/);
    expect(explainReason(`${REASON.dateWindowTooShort}:12<30`)).toBe(
      "Dates: the shared window is 12 days, under the 30 day minimum.",
    );
    expect(explainReason(REASON.budgetRangesDisjoint)).toMatch(/^Budget:/);
    expect(explainReason(REASON.smokingConflict)).toMatch(/^Smoking:/);
    expect(explainReason(`${REASON.bedroomsInsufficient}:3>2`)).toBe(
      "Bedrooms: the group needs 3, the unit has 2.",
    );
    expect(explainReason(REASON.listingDisallowsGroups)).toMatch(/^Groups:/);
    expect(explainReason("below_minimum:1<2")).toBe(
      "Size: at least 2 accepted members are needed.",
    );
    expect(explainReason("mystery")).toBe("Not compatible (mystery).");
  });

  it("dedupes repeated explanations", () => {
    expect(
      explainReasons([
        `${REASON.budgetShareOutOfRange}:a`,
        `${REASON.budgetShareOutOfRange}:b`,
        REASON.smokingConflict,
      ]),
    ).toHaveLength(2);
  });
});

describe("memberLeftMessage", () => {
  const nameOf = (id: string) => (id === "chloe_dubois" ? "Chloe D." : id);
  const cases: Array<[MemberLeftAction, RegExp]> = [
    [{ type: "noop" }, /already dissolved/],
    [{ type: "dissolve", reason: "no_members" }, /dissolves/],
    [
      { type: "remove_member", newLeadUserId: "chloe_dubois" },
      /seat reopens\. Chloe D\. becomes lead\./,
    ],
    [
      { type: "unlock", reason: "below_minimum", reopenSuggestions: true, newLeadUserId: null },
      /unlocks and reopens suggestions/,
    ],
    [
      {
        type: "unlock",
        reason: "shares_over_budget",
        reopenSuggestions: true,
        newLeadUserId: null,
      },
      /leave someone's budget/,
    ],
    [{ type: "recompute_shares", shares: null, newLeadUserId: null }, /recomputed/],
    [
      {
        type: "open_replacement_window",
        deadline: "2027-06-03T00:00:00.000Z",
        newLeadUserId: null,
      },
      /48 hours/,
    ],
    [
      {
        type: "hold_share_obligation",
        userId: "me",
        requiresHostApproval: true,
        newLeadUserId: null,
      },
      /stays due/,
    ],
  ];
  it.each(cases)("%o", (action, pattern) => {
    expect(memberLeftMessage(action, nameOf)).toMatch(pattern);
  });
});

describe("ranking helpers", () => {
  const members = ["arjun_mehta", "chloe_dubois"].map((u) => seedCandidate(u)!);
  const listings = groupFriendlyListings("los-angeles").map(toMatchListing);

  it("plannedSplit uses the target while forming and the accepted count afterwards", () => {
    expect(plannedSplit("forming", 3, 2)).toBe(3);
    expect(plannedSplit("forming", 2, 4)).toBe(4);
    expect(plannedSplit("locked", 3, 2)).toBe(2);
    expect(plannedSplit("reserved", 3, 3)).toBe(3);
  });

  it("splits shares across the planned size while forming", () => {
    const r = rankListingsWhileForming(members, listings, 3);
    expect(r.ranked.length).toBeGreaterThan(0);
    const first = r.ranked[0]!;
    const perHead = Math.floor(first.listing.priceCents / 3);
    expect(first.shares["chloe_dubois"]).toBe(perHead);
    for (let i = 1; i < r.ranked.length; i++) {
      expect(r.ranked[i - 1]!.score).toBeGreaterThanOrEqual(r.ranked[i]!.score);
    }
  });

  it("defers to the engine once the candidates are the whole paying group", () => {
    const engine = rankListingsForPond(members, listings);
    const fixed = rankListingsForPondStatus(members, listings, "locked", 3, 2);
    expect(fixed).toEqual(engine);
    const forming = rankListingsForPondStatus(members, listings, "forming", 3, 2);
    expect(forming).toEqual(rankListingsWhileForming(members, listings, 3));
    const missingPrefs = rankListingsForPondStatus(members, listings, "locked", 3, 3);
    expect(missingPrefs).toEqual(rankListingsWhileForming(members, listings, 3));
  });
});
