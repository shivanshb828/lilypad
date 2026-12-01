import { describe, expect, it } from "vitest";
import { SEED_COMPANIES, SEED_MATCHING_PREFERENCES, SEED_PONDS } from "@/db/seed/data";
import { allPonds, getListing } from "@/lib/demo/data";
import { checkHardConstraints, scoreGroup } from "@/lib/matching";
import {
  DEFAULT_LISTING_MIN_STAY_DAYS,
  SEED_POND_CREATED_AT,
  candidatesInCity,
  describePerson,
  deterministicUpdatedAt,
  groupFriendlyListings,
  resolveOffice,
  seedCandidate,
  sessionCandidate,
  shortName,
  toCandidate,
  toMatchListing,
  toPondContext,
  type StoredPreferences,
} from "@/lib/ponds/adapters";

const LIFESTYLE_KEYS = ["cleanliness", "guests", "sleepSchedule", "smoking", "gender"];

describe("deterministicUpdatedAt", () => {
  it("is stable, parseable, and distinct across the seed usernames", () => {
    const stamps = SEED_MATCHING_PREFERENCES.map((p) => deterministicUpdatedAt(p.username));
    expect(new Set(stamps).size).toBe(stamps.length);
    for (const s of stamps) expect(Number.isNaN(Date.parse(s))).toBe(false);
    expect(deterministicUpdatedAt("arjun_mehta")).toBe(deterministicUpdatedAt("arjun_mehta"));
  });
});

describe("resolveOffice", () => {
  it("finds coordinates and the office city for a seed office", () => {
    const office = resolveOffice("tidewater-analytics", "Westwood office");
    expect(office).toEqual({
      officeId: "tidewater-analytics:Westwood office",
      officeCityId: "los-angeles",
      officeLat: 34.0583,
      officeLng: -118.444,
    });
  });

  it("returns null without a company, without an office, or for an unknown office", () => {
    expect(resolveOffice(null, null)).toBeNull();
    expect(resolveOffice("tidewater-analytics", null)).toBeNull();
    expect(resolveOffice("tidewater-analytics", "Moon office")).toBeNull();
    expect(resolveOffice("nope", "Westwood office", SEED_COMPANIES)).toBeNull();
  });
});

describe("toCandidate", () => {
  it("converts every seed preferences row and resolves every named office", () => {
    for (const prefs of SEED_MATCHING_PREFERENCES) {
      const c = toCandidate(prefs.username, prefs);
      expect(c.userId).toBe(prefs.username);
      expect(c.cityId).toBe(prefs.citySlug);
      expect(c.budgetMinCents).toBeLessThanOrEqual(c.budgetMaxCents);
      expect(c.checkIn < c.checkOut).toBe(true);
      expect(c.updatedAt).toBe(deterministicUpdatedAt(prefs.username));
      if (prefs.companySlug && prefs.officeName) {
        expect(c.companyId).toBe(prefs.companySlug);
        expect(typeof c.officeLat).toBe("number");
        expect(typeof c.officeLng).toBe("number");
        expect(c.officeCityId).toBeTruthy();
      } else {
        expect(c.companyId).toBeNull();
        expect(c.officeId).toBeNull();
        expect(c.officeLat).toBeNull();
      }
    }
  });

  it("lets the caller override the city id", () => {
    const prefs = SEED_MATCHING_PREFERENCES[0]!;
    expect(toCandidate(prefs.username, prefs, { cityId: "elsewhere" }).cityId).toBe("elsewhere");
  });
});

describe("toMatchListing", () => {
  it("uses the slug as id, the precise coordinates, and the default minimum stay", () => {
    const view = getListing("3-bed-folsom-st-soma")!;
    const m = toMatchListing(view);
    expect(m).toMatchObject({
      id: "3-bed-folsom-st-soma",
      cityId: "san-francisco",
      bedrooms: 3,
      priceCents: view.priceCents,
      minStayDays: DEFAULT_LISTING_MIN_STAY_DAYS,
      allowsGroups: true,
      lat: view.lat,
      lng: view.lng,
    });
  });
});

describe("toPondContext", () => {
  it("mirrors a seed pond with a fixed createdAt and no expiry", () => {
    const pond = allPonds()[2]!;
    expect(toPondContext(pond)).toEqual({
      id: "pond_3",
      status: "locked",
      cityId: "san-francisco",
      listingId: "3-bed-folsom-st-soma",
      targetSize: 3,
      checkIn: pond.checkIn,
      checkOut: pond.checkOut,
      budgetMinCents: pond.budgetMinCents,
      budgetMaxCents: pond.budgetMaxCents,
      genderPreference: "any",
      createdAt: SEED_POND_CREATED_AT,
      expiresAt: null,
    });
  });
});

describe("sessionCandidate", () => {
  const stored: StoredPreferences = {
    ...SEED_MATCHING_PREFERENCES[0]!,
    budgetMaxCents: 999_900,
  };

  it("prefers the store's preferences over the seed row", () => {
    expect(sessionCandidate({ userId: "arjun_mehta" }, stored)?.budgetMaxCents).toBe(999_900);
  });

  it("falls back to the seed row, then to null", () => {
    expect(sessionCandidate({ userId: "arjun_mehta" }, null)?.budgetMaxCents).toBe(230_000);
    expect(sessionCandidate({ userId: "nobody", fullName: "x" } as never, null)).toBeNull();
    expect(seedCandidate("mei_wong")).toBeNull();
  });
});

describe("candidatesInCity and groupFriendlyListings", () => {
  it("returns the city's interns without the viewer", () => {
    const ids = candidatesInCity("los-angeles", "arjun_mehta").map((c) => c.userId);
    expect(ids).toEqual(["chloe_dubois", "marcus_johnson", "emily_zhang", "natalie_rivera"]);
  });

  it("returns only units that take groups and have two or more bedrooms", () => {
    const listings = groupFriendlyListings("los-angeles");
    expect(listings.length).toBeGreaterThan(0);
    for (const l of listings) {
      expect(l.allowsGroups).toBe(true);
      expect(l.bedrooms).toBeGreaterThanOrEqual(2);
      expect(l.citySlug).toBe("los-angeles");
    }
  });
});

describe("describePerson", () => {
  it("gives public facts only, never lifestyle answers", () => {
    const p = describePerson("arjun_mehta");
    expect(p.shortName).toBe("Arjun M.");
    expect(p.university).toBe("Georgia Tech");
    expect(p.companyLine).toBe("Tidewater Analytics, Westwood office");
    expect(p.isInternVerified).toBe(true);
    for (const key of LIFESTYLE_KEYS) expect(p).not.toHaveProperty(key);
  });

  it("falls back to the given name for unknown users", () => {
    const p = describePerson("someone_new", { fullName: "Sam Lee" });
    expect(p.fullName).toBe("Sam Lee");
    expect(p.shortName).toBe("Sam L.");
    expect(p.companyLine).toBeNull();
  });

  it("shortName handles single names", () => {
    expect(shortName("Cher")).toBe("Cher");
  });
});

describe("seed data through the engine", () => {
  it("every accepted seed pond group passes the hard constraints without a listing", () => {
    for (const pond of SEED_PONDS) {
      const members = pond.members
        .filter((m) => m.status === "accepted")
        .map((m) => seedCandidate(m.username))
        .filter((c): c is NonNullable<typeof c> => c !== null);
      expect(members.length).toBeGreaterThanOrEqual(1);
      expect(checkHardConstraints(members, null).ok).toBe(true);
      const { score } = scoreGroup(members, null);
      expect(Number.isInteger(score)).toBe(true);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
});
