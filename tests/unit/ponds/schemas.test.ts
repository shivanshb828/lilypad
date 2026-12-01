import { describe, expect, it } from "vitest";
import { SEED_MATCHING_PREFERENCES } from "@/db/seed/data";
import {
  NEW_POND_DEFAULTS,
  NO_LISTING,
  datesOutsidePreferences,
  newPondSchema,
  toLocalPond,
} from "@/lib/ponds/new-pond.schema";
import {
  INTRODUCTION_MAX,
  NO_COMPANY,
  PREFERENCES_DEFAULTS,
  fromStoredPreferences,
  preferencesSchema,
  toStoredPreferences,
  type PreferencesValues,
} from "@/lib/ponds/preferences.schema";

const valid: PreferencesValues = {
  ...PREFERENCES_DEFAULTS,
  citySlug: "los-angeles",
  checkIn: "2027-06-06",
  checkOut: "2027-08-29",
  companySlug: "tidewater-analytics",
  officeName: "Westwood office",
  introduction: "Data intern, tidy, cooks.",
};

function issuePaths(result: ReturnType<typeof preferencesSchema.safeParse>) {
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
}

describe("preferencesSchema", () => {
  it("accepts a complete set of values", () => {
    expect(preferencesSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a maximum below the minimum on the maximum field", () => {
    const r = preferencesSchema.safeParse({
      ...valid,
      budgetMinDollars: 2000,
      budgetMaxDollars: 1500,
    });
    expect(issuePaths(r)).toEqual(["budgetMaxDollars"]);
  });

  it("rejects check-out on or before check-in on the check-out field", () => {
    const r = preferencesSchema.safeParse({ ...valid, checkOut: "2027-06-06" });
    expect(issuePaths(r)).toEqual(["checkOut"]);
  });

  it("needs an office once an employer is chosen, but not without one", () => {
    expect(issuePaths(preferencesSchema.safeParse({ ...valid, officeName: "" }))).toEqual([
      "officeName",
    ]);
    expect(
      preferencesSchema.safeParse({ ...valid, companySlug: NO_COMPANY, officeName: "" }).success,
    ).toBe(true);
  });

  it("rejects empty dates, NaN budgets, and a long introduction", () => {
    expect(issuePaths(preferencesSchema.safeParse({ ...valid, checkIn: "" }))).toContain("checkIn");
    expect(
      issuePaths(preferencesSchema.safeParse({ ...valid, budgetMinDollars: Number.NaN })),
    ).toContain("budgetMinDollars");
    expect(
      issuePaths(
        preferencesSchema.safeParse({ ...valid, introduction: "x".repeat(INTRODUCTION_MAX + 1) }),
      ),
    ).toEqual(["introduction"]);
  });
});

describe("toStoredPreferences and fromStoredPreferences", () => {
  it("converts dollars to cents and the no-company sentinel to null", () => {
    const stored = toStoredPreferences({ ...valid, companySlug: NO_COMPANY, officeName: "" });
    expect(stored.budgetMinCents).toBe(120_000);
    expect(stored.budgetMaxCents).toBe(200_000);
    expect(stored.companySlug).toBeNull();
    expect(stored.officeName).toBeNull();
    expect(stored).not.toHaveProperty("isDiscoverable");
  });

  it("round-trips every seed row through the form shape", () => {
    for (const row of SEED_MATCHING_PREFERENCES) {
      const values = fromStoredPreferences(row, false);
      expect(preferencesSchema.safeParse(values).success).toBe(true);
      const back = toStoredPreferences(values);
      expect(back.citySlug).toBe(row.citySlug);
      expect(back.budgetMinCents).toBe(row.budgetMinCents);
      expect(back.budgetMaxCents).toBe(row.budgetMaxCents);
      expect(back.companySlug).toBe(row.companySlug);
      expect(back.officeName).toBe(row.officeName);
      expect(back.cleanliness).toBe(row.cleanliness);
      expect(back.introduction).toBe(row.introduction);
      expect(values.isDiscoverable).toBe(false);
    }
  });

  it("snaps a seed commute limit to the nearest option", () => {
    const row = SEED_MATCHING_PREFERENCES.find((p) => p.maxCommuteMinutes === 25)!;
    expect(fromStoredPreferences(row).maxCommuteMinutes).toBe(20);
  });
});

describe("newPondSchema", () => {
  const pondValues = {
    ...NEW_POND_DEFAULTS,
    name: "Westwood 3-bed",
    citySlug: "los-angeles",
    checkIn: "2027-06-06",
    checkOut: "2027-08-29",
  };

  it("accepts a pond and bounds the group size", () => {
    expect(newPondSchema.safeParse(pondValues).success).toBe(true);
    expect(newPondSchema.safeParse({ ...pondValues, targetSize: 1 }).success).toBe(false);
    expect(newPondSchema.safeParse({ ...pondValues, targetSize: 7 }).success).toBe(false);
    expect(newPondSchema.safeParse({ ...pondValues, name: "ab" }).success).toBe(false);
  });

  it("reports the budget and date errors on the right fields", () => {
    const r1 = newPondSchema.safeParse({ ...pondValues, budgetMaxDollars: 100 });
    expect(r1.success ? [] : r1.error.issues.map((i) => i.path[0])).toContain("budgetMaxDollars");
    const r2 = newPondSchema.safeParse({ ...pondValues, checkOut: "2027-06-01" });
    expect(r2.success ? [] : r2.error.issues.map((i) => i.path[0])).toEqual(["checkOut"]);
  });

  it("builds a LocalPond in cents with a null listing for the sentinel", () => {
    const pond = toLocalPond(
      { ...pondValues, listingSlug: NO_LISTING },
      {
        id: "pond_user_abc",
        createdByUsername: "arjun_mehta",
        createdAt: "2027-03-02T00:00:00.000Z",
      },
    );
    expect(pond).toMatchObject({
      id: "pond_user_abc",
      name: "Westwood 3-bed",
      listingSlug: null,
      budgetMinCents: 120_000,
      budgetMaxCents: 200_000,
      targetSize: 3,
      createdByUsername: "arjun_mehta",
    });
  });

  it("warns when the dates sit outside the creator's own flex", () => {
    const prefs = { checkIn: "2027-06-06", checkOut: "2027-08-29", dateFlexDays: 5 };
    expect(datesOutsidePreferences({ checkIn: "2027-06-08", checkOut: "2027-08-29" }, prefs)).toBe(
      false,
    );
    expect(datesOutsidePreferences({ checkIn: "2027-06-20", checkOut: "2027-08-29" }, prefs)).toBe(
      true,
    );
    expect(datesOutsidePreferences({ checkIn: "2027-06-20", checkOut: "2027-08-29" }, null)).toBe(
      false,
    );
    expect(datesOutsidePreferences({ checkIn: "", checkOut: "" }, prefs)).toBe(false);
  });
});
