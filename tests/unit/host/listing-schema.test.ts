import { describe, expect, it } from "vitest";
import {
  DEFAULT_LISTING_VALUES,
  LISTING_STEPS,
  STEP_FIELDS,
  listingFormSchema,
  type ListingFormValues,
} from "@/lib/host/listing.schema";
import { LISTING_IMAGES } from "@/lib/images";

const VALID: ListingFormValues = {
  ...DEFAULT_LISTING_VALUES,
  title: "Sunny 2-bed on Kelton Ave, 8 min walk to UCLA",
  description:
    "Top-floor two-bedroom with a west-facing living room, full kitchen, in-unit laundry, and a desk in each room. I am leaving for the summer.",
  citySlug: "los-angeles",
  neighborhood: "Westwood",
  addressLine1: "527 Kelton Ave",
  postalCode: "90024",
  roomType: "entire_place",
  bedrooms: 2,
  bathrooms: 1.5,
  bedsAvailable: 2,
  maxOccupants: 2,
  originalPriceDollars: 3200,
  priceDollars: 2600,
  depositDollars: 2600,
  availableFrom: "2027-06-10",
  availableTo: "2027-08-20",
  terms: ["summer_2027"],
  amenities: ["wifi", "desk"],
  photos: LISTING_IMAGES.slice(0, 3).map((p) => ({ id: p.id, alt: p.alt })),
};

function errorsFor(values: ListingFormValues) {
  const r = listingFormSchema.safeParse(values);
  if (r.success) return {};
  return Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
}

describe("listingFormSchema", () => {
  it("accepts a complete payload", () => {
    const r = listingFormSchema.safeParse(VALID);
    expect(r.success).toBe(true);
  });

  it("rejects short, long, shouting, and exclaiming titles", () => {
    expect(errorsFor({ ...VALID, title: "Too short" })).toHaveProperty("title");
    expect(errorsFor({ ...VALID, title: "x".repeat(91) })).toHaveProperty("title");
    expect(errorsFor({ ...VALID, title: "SUNNY 2 BED NEAR UCLA" }).title).toBe(
      "No all-caps titles",
    );
    expect(errorsFor({ ...VALID, title: "Sunny 2-bed near UCLA!" }).title).toBe(
      "No exclamation marks in titles",
    );
    expect(errorsFor({ ...VALID, title: "Sunny 2-bed near UCLA $2600" }).title).toMatch(/price/);
  });

  it("requires the sublet price to be below the original price when one is set", () => {
    expect(errorsFor({ ...VALID, priceDollars: 3200 }).priceDollars).toMatch(/below/);
    expect(errorsFor({ ...VALID, priceDollars: 3300 })).toHaveProperty("priceDollars");
    expect(
      listingFormSchema.safeParse({ ...VALID, originalPriceDollars: null, priceDollars: 3300 })
        .success,
    ).toBe(true);
  });

  it("requires dates in order with a minimum stay", () => {
    expect(errorsFor({ ...VALID, availableTo: "2027-06-01" }).availableTo).toMatch(/after/);
    expect(errorsFor({ ...VALID, availableTo: "2027-06-15" }).availableTo).toMatch(/14 days/);
    expect(errorsFor({ ...VALID, availableFrom: "" })).toHaveProperty("availableFrom");
  });

  it("validates unit numbers", () => {
    expect(errorsFor({ ...VALID, bathrooms: 1.25 }).bathrooms).toMatch(/half/);
    expect(errorsFor({ ...VALID, bedrooms: 2.5 })).toHaveProperty("bedrooms");
    expect(errorsFor({ ...VALID, bedsAvailable: 3, maxOccupants: 2 }).maxOccupants).toMatch(/beds/);
  });

  it("requires 3 to 6 photos and a 5-digit ZIP", () => {
    expect(errorsFor({ ...VALID, photos: VALID.photos.slice(0, 2) }).photos).toMatch(/3 photos/);
    expect(
      errorsFor({ ...VALID, photos: LISTING_IMAGES.slice(0, 7).map((p) => ({ ...p })) }).photos,
    ).toMatch(/6 photos/);
    expect(errorsFor({ ...VALID, postalCode: "9002" }).postalCode).toMatch(/5-digit/);
  });

  it("only accepts launch cities, known amenities, and known terms", () => {
    expect(errorsFor({ ...VALID, citySlug: "not-a-city" })).toHaveProperty("citySlug");
    expect(errorsFor({ ...VALID, amenities: ["jacuzzi"] })).toHaveProperty("amenities.0");
    expect(errorsFor({ ...VALID, terms: [] })).toHaveProperty("terms");
    expect(errorsFor({ ...VALID, terms: ["winter_2099"] })).toHaveProperty("terms.0");
  });

  it("covers every form field exactly once across the steps", () => {
    const all = Object.values(STEP_FIELDS).flat();
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual(Object.keys(DEFAULT_LISTING_VALUES).sort());
    expect(LISTING_STEPS.map((s) => s.key)).toEqual(Object.keys(STEP_FIELDS));
  });
});
