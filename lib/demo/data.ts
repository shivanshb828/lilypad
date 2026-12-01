/**
 * Read model for demo mode: pure accessors over db/seed/data. Safe in Server
 * and Client Components. No side effects, no store access; combine with
 * lib/demo/store on the client when the user's own changes matter.
 */
import {
  SEED_AMENITIES,
  SEED_CITIES,
  SEED_COMPANIES,
  SEED_LISTINGS,
  SEED_MATCHING_PREFERENCES,
  SEED_PONDS,
  SEED_UNIVERSITIES,
  SEED_USERS,
  type SeedCity,
  type SeedCompany,
  type SeedListing,
  type SeedPond,
  type SeedUser,
} from "@/db/seed/data";
import { discountPercent } from "@/lib/format";

export type ListingView = SeedListing & {
  city: SeedCity;
  host: SeedUser | undefined;
  hostUniversityName: string | null;
  amenityLabels: string[];
  discount: number | null;
};

const cityBySlug = new Map(SEED_CITIES.map((c) => [c.slug, c]));
const userByUsername = new Map(SEED_USERS.map((u) => [u.username, u]));
const universityBySlug = new Map(SEED_UNIVERSITIES.map((u) => [u.slug, u]));
const amenityBySlug = new Map(SEED_AMENITIES.map((a) => [a.slug, a]));

export function toListingView(l: SeedListing): ListingView {
  const city = cityBySlug.get(l.citySlug);
  if (!city) throw new Error(`Unknown city ${l.citySlug} on listing ${l.slug}`);
  const host = userByUsername.get(l.hostUsername);
  const uni = host?.universitySlug ? universityBySlug.get(host.universitySlug) : undefined;
  return {
    ...l,
    city,
    host,
    hostUniversityName: uni?.shortName ?? uni?.name ?? null,
    amenityLabels: l.amenities
      .map((s) => amenityBySlug.get(s)?.label)
      .filter((x): x is string => Boolean(x)),
    discount: discountPercent(l.originalPriceCents, l.priceCents),
  };
}

type ExtraListing = SeedListing & { status?: "active" | "paused" };

/**
 * Seed listings plus the user's own (from the store). A store copy with the
 * same slug replaces the seed copy (edits), and paused copies are hidden.
 */
function mergeListings(extra: ExtraListing[], { includePaused = false } = {}): SeedListing[] {
  const bySlug = new Map<string, ExtraListing>();
  for (const l of SEED_LISTINGS) bySlug.set(l.slug, l);
  for (const l of extra) bySlug.set(l.slug, l);
  return [...bySlug.values()].filter((l) => includePaused || l.status !== "paused");
}

/** Public catalog: paused copies are hidden. */
export function allListings(extra: ExtraListing[] = []): ListingView[] {
  return mergeListings(extra).map(toListingView);
}

/** Direct lookup by slug: returns paused copies too (owner views, edit forms). */
export function getListing(slug: string, extra: ExtraListing[] = []): ListingView | undefined {
  const l = mergeListings(extra, { includePaused: true }).find((x) => x.slug === slug);
  return l ? toListingView(l) : undefined;
}

export function getCity(slug: string) {
  return cityBySlug.get(slug);
}

export function getUser(username: string) {
  return userByUsername.get(username);
}

export function getUniversity(slug: string) {
  return universityBySlug.get(slug);
}

export function getCompany(slug: string): SeedCompany | undefined {
  return SEED_COMPANIES.find((c) => c.slug === slug);
}

export function launchCities(): SeedCity[] {
  return SEED_CITIES.filter((c) => c.isLaunchCity).sort((a, b) => a.sortOrder - b.sortOrder);
}

export type SortKey = "recommended" | "price_asc" | "price_desc" | "discount" | "newest";

export type ListingFilters = {
  city?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  roomType?: SeedListing["roomType"][];
  bedrooms?: number;
  groupsOnly?: boolean;
  gender?: SeedListing["genderRestriction"];
  amenities?: string[];
  term?: string;
  query?: string;
  sort?: SortKey;
};

/** Filter and sort listings. Pure; used by the search page and city pages. */
export function searchListings(filters: ListingFilters, extra: ExtraListing[] = []): ListingView[] {
  let items = allListings(extra);
  if (filters.city) items = items.filter((l) => l.citySlug === filters.city);
  if (filters.from) items = items.filter((l) => l.availableFrom <= (filters.from as string));
  if (filters.to) items = items.filter((l) => l.availableTo >= (filters.to as string));
  if (filters.minPrice) items = items.filter((l) => l.priceCents >= (filters.minPrice as number));
  if (filters.maxPrice) items = items.filter((l) => l.priceCents <= (filters.maxPrice as number));
  if (filters.roomType?.length) items = items.filter((l) => filters.roomType!.includes(l.roomType));
  if (filters.bedrooms) items = items.filter((l) => l.bedrooms >= (filters.bedrooms as number));
  if (filters.groupsOnly) items = items.filter((l) => l.allowsGroups && l.bedrooms >= 2);
  if (filters.gender && filters.gender !== "any")
    items = items.filter((l) => l.genderRestriction === filters.gender);
  if (filters.amenities?.length)
    items = items.filter((l) => filters.amenities!.every((a) => l.amenities.includes(a)));
  if (filters.term) items = items.filter((l) => l.terms.includes(filters.term as string));
  if (filters.query) {
    const q = filters.query.toLowerCase();
    items = items.filter((l) =>
      `${l.title} ${l.neighborhood} ${l.city.name} ${l.description}`.toLowerCase().includes(q),
    );
  }
  switch (filters.sort ?? "recommended") {
    case "price_asc":
      items.sort((a, b) => a.priceCents - b.priceCents);
      break;
    case "price_desc":
      items.sort((a, b) => b.priceCents - a.priceCents);
      break;
    case "discount":
      items.sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0));
      break;
    case "newest":
      items.reverse();
      break;
    default:
      items.sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));
  }
  return items;
}

export function listingCountByCity(): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of SEED_LISTINGS) m.set(l.citySlug, (m.get(l.citySlug) ?? 0) + 1);
  return m;
}

/** Ponds with a stable id derived from their position. */
export type PondView = SeedPond & {
  id: string;
  city: SeedCity | undefined;
  listing: ListingView | undefined;
};

export function allPonds(): PondView[] {
  return SEED_PONDS.map((p, i) => ({
    id: `pond_${i + 1}`,
    ...p,
    city: cityBySlug.get(p.citySlug),
    listing: p.listingSlug ? getListing(p.listingSlug) : undefined,
  }));
}

export function getPond(id: string): PondView | undefined {
  return allPonds().find((p) => p.id === id);
}

export function getPreferences(username: string) {
  return SEED_MATCHING_PREFERENCES.find((p) => p.username === username);
}

export function tenants(): SeedUser[] {
  return SEED_USERS.filter((u) => u.role === "tenant");
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
