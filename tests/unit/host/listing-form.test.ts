import { describe, expect, it } from "vitest";
import {
  centsToDollars,
  deriveLatLng,
  dollarsToCents,
  formToSeedListing,
  hashString,
  makeListingSlug,
  sampleStat,
  seedListingToForm,
} from "@/lib/host/listing-form";
import { DEFAULT_LISTING_VALUES, type ListingFormValues } from "@/lib/host/listing.schema";
import { SEED_LISTINGS } from "@/db/seed/data";
import { LISTING_IMAGES } from "@/lib/images";

const LA = { lat: 34.0614, lng: -118.4457 };

describe("cents conversion", () => {
  it("rounds dollars to integer cents and back", () => {
    expect(dollarsToCents(1850)).toBe(185000);
    expect(dollarsToCents(1850.5)).toBe(185050);
    expect(dollarsToCents(0.1 + 0.2)).toBe(30);
    expect(centsToDollars(185050)).toBe(1850.5);
  });
});

describe("makeListingSlug", () => {
  it("slugifies the title and appends four characters", () => {
    const seq = [0, 0.5, 0.999, 0.25];
    let i = 0;
    const slug = makeListingSlug("Sunny 2-bed on Kelton Ave!", () => seq[i++ % seq.length] ?? 0);
    expect(slug).toMatch(/^sunny-2-bed-on-kelton-ave-[a-z0-9]{4}$/);
    expect(slug.endsWith("-as9j")).toBe(true);
  });

  it("falls back when the title has no slug characters", () => {
    expect(makeListingSlug("!!!", () => 0)).toBe("listing-aaaa");
  });
});

describe("deriveLatLng", () => {
  it("is deterministic and stays near the city center", () => {
    const a = deriveLatLng(LA, "527 Kelton Ave", "90024");
    const b = deriveLatLng(LA, "527 kelton ave ", "90024");
    expect(a).toEqual(b);
    expect(Math.abs(a.lat - LA.lat)).toBeLessThanOrEqual(0.012);
    expect(Math.abs(a.lng - LA.lng)).toBeLessThanOrEqual(0.014);
    expect(deriveLatLng(LA, "10 Gayley Ave", "90024")).not.toEqual(a);
  });

  it("hashes stably", () => {
    expect(hashString("lilypad")).toBe(hashString("lilypad"));
    expect(sampleStat("a-slug", "views", 40, 420)).toBeGreaterThanOrEqual(40);
    expect(sampleStat("a-slug", "views", 40, 420)).toBeLessThanOrEqual(420);
  });
});

describe("formToSeedListing / seedListingToForm", () => {
  const values: ListingFormValues = {
    ...DEFAULT_LISTING_VALUES,
    title: "  Sunny 2-bed on Kelton Ave  ",
    description: "d".repeat(80),
    citySlug: "los-angeles",
    neighborhood: "Westwood",
    addressLine1: "527 Kelton Ave",
    postalCode: "90024",
    originalPriceDollars: 3200,
    priceDollars: 2600.5,
    depositDollars: 2600,
    availableFrom: "2027-06-10",
    availableTo: "2027-08-20",
    houseRules: "   ",
    amenities: ["wifi"],
    photos: LISTING_IMAGES.slice(0, 3),
  };

  it("builds a full SeedListing in cents with derived coordinates", () => {
    const listing = formToSeedListing(
      values,
      LA,
      { hostUsername: "maya_chen", nearestUniversitySlug: "ucla" },
      "sunny-2-bed-abcd",
    );
    expect(listing).toMatchObject({
      slug: "sunny-2-bed-abcd",
      title: "Sunny 2-bed on Kelton Ave",
      hostUsername: "maya_chen",
      nearestUniversitySlug: "ucla",
      originalPriceCents: 320000,
      priceCents: 260050,
      depositCents: 260000,
      houseRules: null,
      featured: false,
    });
    expect(listing.lat).toBeCloseTo(LA.lat, 1);
    expect(listing.photos).toHaveLength(3);
  });

  it("round-trips a seed listing through the form shape", () => {
    const seed = SEED_LISTINGS[0]!;
    const form = seedListingToForm(seed);
    expect(form.priceDollars).toBe(seed.priceCents / 100);
    const back = formToSeedListing(
      form,
      { lat: seed.lat, lng: seed.lng },
      { hostUsername: seed.hostUsername, nearestUniversitySlug: seed.nearestUniversitySlug },
      seed.slug,
    );
    const { lat: _lat, lng: _lng, featured: _f, ...rest } = back;
    const { lat: _slat, lng: _slng, featured: _sf, ...seedRest } = seed;
    expect(rest).toEqual(seedRest);
  });
});
