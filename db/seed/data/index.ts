/**
 * Plain seed data. Safe to import from React Server Components; nothing in
 * this folder touches the database.
 */
export * from "./types";
export { SEED_CITIES } from "./cities";
export { SEED_UNIVERSITIES } from "./universities";
export { SEED_AMENITIES } from "./amenities";
export { SEED_USERS } from "./users";
export { SEED_COMPANIES } from "./companies";
export { SEED_LISTINGS } from "./listings";
export { SEED_PONDS, SEED_MATCHING_PREFERENCES } from "./ponds";

import { SEED_CITIES } from "./cities";
import { SEED_LISTINGS } from "./listings";
import type { SeedCity, SeedListing } from "./types";

/** The six listings shown on the marketing homepage. */
export const FEATURED_LISTINGS: SeedListing[] = SEED_LISTINGS.filter(
  (listing) => listing.featured === true,
);

export function getSeedCity(slug: string): SeedCity | undefined {
  return SEED_CITIES.find((city) => city.slug === slug);
}
