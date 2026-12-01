/**
 * Numbers for city, university, and guide pages, derived from seed data only.
 * Pure functions; nothing here is fabricated.
 */
import { SEED_COMPANIES, SEED_LISTINGS, SEED_UNIVERSITIES } from "@/db/seed/data";
import { discountPercent } from "@/lib/format";
import { searchListings, type ListingView } from "@/lib/demo/data";

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

export type CityStats = {
  listings: ListingView[];
  count: number;
  medianPriceCents: number | null;
  minPriceCents: number | null;
  maxPriceCents: number | null;
  universities: typeof SEED_UNIVERSITIES;
  companies: typeof SEED_COMPANIES;
};

export function cityStats(citySlug: string): CityStats {
  const listings = searchListings({ city: citySlug });
  const prices = listings.map((l) => l.priceCents);
  return {
    listings,
    count: listings.length,
    medianPriceCents: median(prices),
    minPriceCents: prices.length ? Math.min(...prices) : null,
    maxPriceCents: prices.length ? Math.max(...prices) : null,
    universities: SEED_UNIVERSITIES.filter((u) => u.citySlug === citySlug),
    companies: SEED_COMPANIES.filter((c) => c.offices.some((o) => o.citySlug === citySlug)),
  };
}

/** Listings for a university: the ones nearest it, else everything in its city. */
export function universityListings(universitySlug: string, citySlug: string | null) {
  const near = searchListings({}).filter((l) => l.nearestUniversitySlug === universitySlug);
  if (near.length > 0) return near;
  return citySlug ? searchListings({ city: citySlug }) : [];
}

export type DiscountNorms = {
  /** Listings that show an original rent. */
  withOriginal: number;
  total: number;
  minPercent: number | null;
  maxPercent: number | null;
  medianPercent: number | null;
};

/** How far below the original rent hosts in the seed list their places. */
export function discountNorms(): DiscountNorms {
  const pct = SEED_LISTINGS.map((l) => discountPercent(l.originalPriceCents, l.priceCents)).filter(
    (x): x is number => x !== null,
  );
  return {
    withOriginal: pct.length,
    total: SEED_LISTINGS.length,
    minPercent: pct.length ? Math.min(...pct) : null,
    maxPercent: pct.length ? Math.max(...pct) : null,
    medianPercent: median(pct),
  };
}
