import type { SeedCity, SeedListing } from "@/db/seed/data/types";
import { slugify } from "@/lib/utils";
import type { ListingFormValues } from "./listing.schema";

/** Whole-dollar or dollars.cents input to integer cents. */
export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: number): number {
  return Math.round(cents) / 100;
}

/** Small, stable 32-bit hash (FNV-1a). Used for dashboard counts and lat/lng derivation. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const SLUG_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** slugify(title) plus 4 random characters so two hosts can use the same title. */
export function makeListingSlug(title: string, random: () => number = Math.random): string {
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.min(SLUG_ALPHABET.length - 1, Math.floor(random() * SLUG_ALPHABET.length));
    suffix += SLUG_ALPHABET[idx];
  }
  const base = slugify(title).slice(0, 70) || "listing";
  return `${base}-${suffix}`;
}

/**
 * Client-side stand-in for geocoding: the city's center plus a deterministic offset
 * of up to about 1.2 km derived from the address string. The same address
 * always lands on the same point.
 */
export function deriveLatLng(
  city: Pick<SeedCity, "lat" | "lng">,
  addressLine1: string,
  postalCode = "",
): { lat: number; lng: number } {
  const key = `${addressLine1.trim().toLowerCase()}|${postalCode.trim()}`;
  const h = hashString(key);
  const a = ((h & 0xffff) / 0xffff) * 2 - 1; // -1..1
  const b = (((h >>> 16) & 0xffff) / 0xffff) * 2 - 1;
  const lat = Number((city.lat + a * 0.011).toFixed(5));
  const lng = Number((city.lng + b * 0.013).toFixed(5));
  return { lat, lng };
}

export type ListingAuthor = {
  hostUsername: string;
  nearestUniversitySlug: string | null;
};

/** Build the SeedListing the store expects from validated form values. */
export function formToSeedListing(
  values: ListingFormValues,
  city: Pick<SeedCity, "lat" | "lng">,
  author: ListingAuthor,
  slug: string,
): SeedListing {
  const { lat, lng } = deriveLatLng(city, values.addressLine1, values.postalCode);
  return {
    slug,
    title: values.title.trim(),
    description: values.description.trim(),
    hostUsername: author.hostUsername,
    citySlug: values.citySlug,
    neighborhood: values.neighborhood.trim(),
    addressLine1: values.addressLine1.trim(),
    postalCode: values.postalCode.trim(),
    lat,
    lng,
    roomType: values.roomType,
    bedrooms: values.bedrooms,
    bathrooms: values.bathrooms,
    bedsAvailable: values.bedsAvailable,
    maxOccupants: values.maxOccupants,
    furnished: values.furnished,
    originalPriceCents:
      values.originalPriceDollars == null ? null : dollarsToCents(values.originalPriceDollars),
    priceCents: dollarsToCents(values.priceDollars),
    depositCents: dollarsToCents(values.depositDollars),
    utilitiesIncluded: values.utilitiesIncluded,
    availableFrom: values.availableFrom,
    availableTo: values.availableTo,
    terms: [...values.terms],
    genderRestriction: values.genderRestriction,
    houseRules: values.houseRules.trim() ? values.houseRules.trim() : null,
    petsAllowed: values.petsAllowed,
    smokingAllowed: values.smokingAllowed,
    allowsGroups: values.allowsGroups,
    amenities: [...values.amenities],
    photos: values.photos.map((p) => ({ id: p.id, alt: p.alt })),
    nearestUniversitySlug: author.nearestUniversitySlug,
    featured: false,
  };
}

/** Prefill the form from an existing listing (edit mode). */
export function seedListingToForm(listing: SeedListing): ListingFormValues {
  return {
    title: listing.title,
    description: listing.description,
    citySlug: listing.citySlug,
    neighborhood: listing.neighborhood,
    addressLine1: listing.addressLine1,
    postalCode: listing.postalCode,
    roomType: listing.roomType,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    bedsAvailable: listing.bedsAvailable,
    maxOccupants: listing.maxOccupants,
    furnished: listing.furnished,
    originalPriceDollars:
      listing.originalPriceCents == null ? null : centsToDollars(listing.originalPriceCents),
    priceDollars: centsToDollars(listing.priceCents),
    depositDollars: centsToDollars(listing.depositCents),
    utilitiesIncluded: listing.utilitiesIncluded,
    availableFrom: listing.availableFrom,
    availableTo: listing.availableTo,
    terms: [...listing.terms],
    genderRestriction: listing.genderRestriction,
    houseRules: listing.houseRules ?? "",
    petsAllowed: listing.petsAllowed,
    smokingAllowed: listing.smokingAllowed,
    allowsGroups: listing.allowsGroups,
    amenities: [...listing.amenities],
    photos: listing.photos.map((p) => ({ id: p.id, alt: p.alt })),
  };
}

/** Deterministic count for dashboard columns until analytics are wired up. */
export function sampleStat(slug: string, salt: string, min: number, max: number): number {
  const h = hashString(`${salt}:${slug}`);
  return min + (h % (max - min + 1));
}
