import { describe, expect, it } from "vitest";
import { allPonds } from "@/lib/demo/data";
import { EMPTY_LOCAL_PONDS, type LocalPond, type LocalPondsState } from "@/lib/ponds/local-ponds";
import {
  acceptedMembers,
  allPondRecords,
  effectivePond,
  findPondRecord,
  fromLocalPond,
  fromPondView,
  isLead,
  isUsersPond,
  memberCandidates,
  memberOf,
  sortMembers,
} from "@/lib/ponds/ponds";

const local: LocalPond = {
  id: "pond_user_xyz",
  name: "Local pond",
  createdByUsername: "arjun_mehta",
  citySlug: "los-angeles",
  listingSlug: "3-bed-roebling-ave-westwood-parking",
  targetSize: 2,
  checkIn: "2027-06-06",
  checkOut: "2027-08-29",
  budgetMinCents: 150_000,
  budgetMaxCents: 230_000,
  genderPreference: "any",
  acceptsSuggestions: false,
  createdAt: "2027-03-02T00:00:00.000Z",
};

const withLocal = (patch: Partial<LocalPondsState>): LocalPondsState => ({
  ...EMPTY_LOCAL_PONDS,
  ...patch,
});

describe("records", () => {
  it("builds a seed record with members sorted accepted first, lead first", () => {
    const r = fromPondView(allPonds()[0]!);
    expect(r.id).toBe("pond_1");
    expect(r.source).toBe("seed");
    expect(r.cityName).toBe("Los Angeles");
    expect(r.members.map((m) => `${m.username}:${m.status}`)).toEqual([
      "arjun_mehta:accepted",
      "chloe_dubois:accepted",
      "marcus_johnson:applied",
    ]);
  });

  it("builds a local record with the creator as accepted lead and resolves the listing", () => {
    const r = fromLocalPond(local);
    expect(r.source).toBe("local");
    expect(r.status).toBe("forming");
    expect(r.members).toEqual([{ username: "arjun_mehta", role: "lead", status: "accepted" }]);
    expect(r.listing?.slug).toBe("3-bed-roebling-ave-westwood-parking");
    expect(r.acceptsSuggestions).toBe(false);
  });

  it("lists seed ponds then local ponds and finds by id", () => {
    const state = withLocal({ ponds: [local] });
    expect(allPondRecords(state).map((p) => p.id)).toEqual([
      "pond_1",
      "pond_2",
      "pond_3",
      "pond_4",
      "pond_user_xyz",
    ]);
    expect(findPondRecord("pond_user_xyz", state)?.name).toBe("Local pond");
    expect(findPondRecord("missing", state)).toBeUndefined();
  });

  it("sortMembers puts accepted before applied, invited, declined, left and keeps order otherwise", () => {
    const sorted = sortMembers([
      { username: "a", role: "member", status: "left" },
      { username: "b", role: "member", status: "invited" },
      { username: "c", role: "member", status: "accepted" },
      { username: "d", role: "lead", status: "accepted" },
      { username: "e", role: "member", status: "declined" },
      { username: "f", role: "member", status: "applied" },
    ]);
    expect(sorted.map((m) => m.username)).toEqual(["d", "c", "f", "b", "e", "a"]);
  });
});

describe("effectivePond", () => {
  const seed = fromPondView(allPonds()[0]!);
  const none = { local: EMPTY_LOCAL_PONDS, session: null, memberships: [] };

  it("is the record itself with no local changes", () => {
    expect(effectivePond(seed, none)).toEqual(seed);
  });

  it("applies the lead's decisions to applied members", () => {
    const p = effectivePond(seed, {
      ...none,
      local: withLocal({ decisions: { pond_1: { marcus_johnson: "accepted" } } }),
    });
    expect(memberOf(p, "marcus_johnson")?.status).toBe("accepted");
    expect(acceptedMembers(p)).toHaveLength(3);
  });

  it("adds invited people without touching existing members", () => {
    const p = effectivePond(seed, {
      ...none,
      local: withLocal({
        invites: [
          { pondId: "pond_1", username: "noah_fischer" },
          { pondId: "pond_1", username: "chloe_dubois" },
          { pondId: "pond_2", username: "ben_cohen" },
        ],
      }),
    });
    expect(memberOf(p, "noah_fischer")?.status).toBe("invited");
    expect(memberOf(p, "chloe_dubois")?.status).toBe("accepted");
    expect(memberOf(p, "ben_cohen")).toBeUndefined();
  });

  it("layers the session user's own membership from the demo store", () => {
    const applied = effectivePond(fromPondView(allPonds()[1]!), {
      ...none,
      session: { userId: "chloe_dubois" },
      memberships: [{ pondId: "pond_2", status: "applied" }],
    });
    expect(memberOf(applied, "chloe_dubois")).toEqual({
      username: "chloe_dubois",
      role: "member",
      status: "applied",
    });

    const left = effectivePond(seed, {
      ...none,
      session: { userId: "arjun_mehta" },
      memberships: [{ pondId: "pond_1", status: "left" }],
    });
    expect(memberOf(left, "arjun_mehta")?.status).toBe("left");
    expect(isLead(left, "arjun_mehta")).toBe(false);
    expect(acceptedMembers(left).map((m) => m.username)).toEqual(["chloe_dubois"]);
  });

  it("applies status and listing overrides", () => {
    const p = effectivePond(seed, {
      ...none,
      local: withLocal({
        statusOverrides: { pond_1: "locked" },
        listingOverrides: { pond_1: "3-bed-roebling-ave-westwood-parking" },
      }),
    });
    expect(p.status).toBe("locked");
    expect(p.listingSlug).toBe("3-bed-roebling-ave-westwood-parking");
    expect(p.listing?.title).toBeTruthy();
  });
});

describe("membership helpers", () => {
  const seed = fromPondView(allPonds()[0]!);

  it("isLead needs the lead role and accepted status", () => {
    expect(isLead(seed, "arjun_mehta")).toBe(true);
    expect(isLead(seed, "chloe_dubois")).toBe(false);
    expect(isLead(seed, "nobody")).toBe(false);
  });

  it("isUsersPond counts any non-declined membership", () => {
    expect(isUsersPond(seed, "marcus_johnson")).toBe(true);
    expect(isUsersPond(seed, "emily_zhang")).toBe(false);
    const declined = effectivePond(seed, {
      local: withLocal({ decisions: { pond_1: { marcus_johnson: "declined" } } }),
      session: null,
      memberships: [],
    });
    expect(isUsersPond(declined, "marcus_johnson")).toBe(false);
  });

  it("memberCandidates skips members without preferences and uses store preferences for the session user", () => {
    const pond2 = fromPondView(allPonds()[1]!);
    const all = memberCandidates(pond2.members, null, null);
    expect(all.map((c) => c.userId)).toEqual(["emily_zhang", "natalie_rivera"]);

    const custom = memberCandidates(
      seed.members,
      { userId: "arjun_mehta" },
      {
        citySlug: "los-angeles",
        checkIn: "2027-06-06",
        checkOut: "2027-08-29",
        dateFlexDays: 0,
        budgetMinCents: 1,
        budgetMaxCents: 2,
        companySlug: null,
        officeName: null,
        maxCommuteMinutes: 30,
        commuteMode: "walk",
        gender: "man",
        genderPreference: "any",
        bedroomPreference: "private_only",
        sleepSchedule: "early",
        cleanliness: 1,
        guests: 1,
        smoking: "never",
        introduction: "",
      },
    );
    expect(custom[0]).toMatchObject({ userId: "arjun_mehta", budgetMaxCents: 2 });
  });
});
