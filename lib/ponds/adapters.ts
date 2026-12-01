/**
 * Adapters from the demo read model (db/seed/data, lib/demo/data) and the
 * browser store shapes to the plain objects lib/matching understands. Pure,
 * deterministic, no store access; see docs/matching.md section 1.
 */
import {
  SEED_COMPANIES,
  SEED_LISTINGS,
  SEED_MATCHING_PREFERENCES,
  SEED_UNIVERSITIES,
  SEED_USERS,
  type SeedCompany,
  type SeedMatchingPreference,
} from "@/db/seed/data";
import { toListingView, type ListingView } from "@/lib/demo/data";
import type {
  GenderRestriction,
  IsoTimestamp,
  MatchCandidate,
  MatchListing,
  PondContext,
  PondStatus,
} from "@/lib/matching";

/** What the demo store keeps for the signed-in user (no username). */
export type StoredPreferences = Omit<SeedMatchingPreference, "username">;

/** Seed listings carry no minimum stay; the schema default is 30 days. */
export const DEFAULT_LISTING_MIN_STAY_DAYS = 30;

/** Seed ponds and seed preferences are "last updated" on this day. */
export const SEED_UPDATED_AT_BASE_MS = Date.UTC(2027, 2, 1);
export const SEED_POND_CREATED_AT: IsoTimestamp = "2027-03-01T00:00:00.000Z";

/**
 * A stable timestamp per username so the engine's updatedAt tie-break is
 * reproducible between renders and across machines. Never uses the clock.
 */
export function deterministicUpdatedAt(username: string): IsoTimestamp {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) % 100_000;
  }
  return new Date(SEED_UPDATED_AT_BASE_MS + hash * 60_000).toISOString();
}

export type OfficeRef = {
  officeId: string;
  officeCityId: string;
  officeLat: number;
  officeLng: number;
};

export function officeId(companySlug: string, officeName: string): string {
  return `${companySlug}:${officeName}`;
}

/** Resolve an office's id, city, and coordinates from the seed companies. */
export function resolveOffice(
  companySlug: string | null,
  officeName: string | null,
  companies: readonly SeedCompany[] = SEED_COMPANIES,
): OfficeRef | null {
  if (!companySlug || !officeName) return null;
  const company = companies.find((c) => c.slug === companySlug);
  const office = company?.offices.find((o) => o.name === officeName);
  if (!company || !office) return null;
  return {
    officeId: officeId(company.slug, office.name),
    officeCityId: office.citySlug,
    officeLat: office.lat,
    officeLng: office.lng,
  };
}

export type ToCandidateOptions = {
  /** Overrides prefs.citySlug. */
  cityId?: string;
  companies?: readonly SeedCompany[];
};

/** One matching_preferences row (seed or store) as the engine sees it. */
export function toCandidate(
  username: string,
  prefs: StoredPreferences,
  options: ToCandidateOptions = {},
): MatchCandidate {
  const office = resolveOffice(prefs.companySlug, prefs.officeName, options.companies);
  return {
    userId: username,
    cityId: options.cityId ?? prefs.citySlug,
    checkIn: prefs.checkIn,
    checkOut: prefs.checkOut,
    dateFlexDays: prefs.dateFlexDays,
    budgetMinCents: prefs.budgetMinCents,
    budgetMaxCents: prefs.budgetMaxCents,
    companyId: prefs.companySlug,
    officeId: office?.officeId ?? null,
    officeCityId: office?.officeCityId ?? null,
    officeLat: office?.officeLat ?? null,
    officeLng: office?.officeLng ?? null,
    maxCommuteMinutes: prefs.maxCommuteMinutes,
    commuteMode: prefs.commuteMode,
    gender: prefs.gender,
    genderPreference: prefs.genderPreference,
    bedroomPreference: prefs.bedroomPreference,
    sleepSchedule: prefs.sleepSchedule,
    cleanliness: prefs.cleanliness,
    guests: prefs.guests,
    smoking: prefs.smoking,
    updatedAt: deterministicUpdatedAt(username),
  };
}

/** The subset of a listing the engine needs. Uses the precise coordinates. */
export function toMatchListing(
  listing: Pick<
    ListingView,
    | "slug"
    | "citySlug"
    | "bedrooms"
    | "priceCents"
    | "availableFrom"
    | "availableTo"
    | "genderRestriction"
    | "allowsGroups"
    | "lat"
    | "lng"
  >,
): MatchListing {
  return {
    id: listing.slug,
    cityId: listing.citySlug,
    bedrooms: listing.bedrooms,
    priceCents: listing.priceCents,
    availableFrom: listing.availableFrom,
    availableTo: listing.availableTo,
    minStayDays: DEFAULT_LISTING_MIN_STAY_DAYS,
    genderRestriction: listing.genderRestriction,
    allowsGroups: listing.allowsGroups,
    lat: listing.lat,
    lng: listing.lng,
  };
}

/** The fields a pond needs to become a PondContext. PondView and PondRecord both satisfy it. */
export type PondContextSource = {
  id: string;
  status: PondStatus;
  citySlug: string;
  listingSlug: string | null;
  targetSize: number;
  checkIn: string;
  checkOut: string;
  budgetMinCents: number;
  budgetMaxCents: number;
  genderPreference: GenderRestriction;
  createdAt?: IsoTimestamp;
};

export function toPondContext(pond: PondContextSource): PondContext {
  return {
    id: pond.id,
    status: pond.status,
    cityId: pond.citySlug,
    listingId: pond.listingSlug,
    targetSize: pond.targetSize,
    checkIn: pond.checkIn,
    checkOut: pond.checkOut,
    budgetMinCents: pond.budgetMinCents,
    budgetMaxCents: pond.budgetMaxCents,
    genderPreference: pond.genderPreference,
    createdAt: pond.createdAt ?? SEED_POND_CREATED_AT,
    expiresAt: null,
  };
}

/** Seed preferences for a username, if any. */
export function seedPreferences(username: string): SeedMatchingPreference | undefined {
  return SEED_MATCHING_PREFERENCES.find((p) => p.username === username);
}

/**
 * The signed-in user as a candidate: the store's preferences win, else the
 * seed row for that username, else null (no preferences yet).
 */
export function sessionCandidate(
  session: { userId: string },
  storePreferences: StoredPreferences | null,
): MatchCandidate | null {
  const prefs = storePreferences ?? seedPreferences(session.userId) ?? null;
  return prefs ? toCandidate(session.userId, prefs) : null;
}

/** Candidate for any seed user with preferences; null otherwise. */
export function seedCandidate(username: string): MatchCandidate | null {
  const prefs = seedPreferences(username);
  return prefs ? toCandidate(username, prefs) : null;
}

/**
 * Discoverable seed interns in a city, excluding one username (the viewer).
 * Order is the seed order; the engine sorts by updatedAt itself.
 */
export function candidatesInCity(citySlug: string, excludeUsername?: string): MatchCandidate[] {
  return SEED_MATCHING_PREFERENCES.filter(
    (p) => p.citySlug === citySlug && p.username !== excludeUsername,
  ).map((p) => toCandidate(p.username, p));
}

/** Listings a pond can book: groups allowed and at least two bedrooms. */
export function groupFriendlyListings(citySlug: string): ListingView[] {
  return SEED_LISTINGS.filter(
    (l) => l.citySlug === citySlug && l.allowsGroups && l.bedrooms >= 2,
  ).map(toListingView);
}

/** "Arjun Mehta" to "Arjun M." */
export function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
  return last ? `${first} ${last[0]?.toUpperCase() ?? ""}.` : first;
}

export type PersonSummary = {
  username: string;
  fullName: string;
  shortName: string;
  university: string | null;
  /** "Tidewater Analytics, Westwood office" or null. */
  companyLine: string | null;
  /** Shared only once both sides are in the same pond; the caller decides. */
  introduction: string | null;
  isInternVerified: boolean;
};

/** Public facts about a seed intern. Never includes lifestyle answers. */
export function describePerson(
  username: string,
  fallback?: { fullName: string; companySlug?: string | null; universitySlug?: string | null },
): PersonSummary {
  const user = SEED_USERS.find((u) => u.username === username);
  const prefs = seedPreferences(username);
  const fullName = user?.fullName ?? fallback?.fullName ?? username;
  const universitySlug = user?.universitySlug ?? fallback?.universitySlug ?? null;
  const university = universitySlug
    ? (SEED_UNIVERSITIES.find((u) => u.slug === universitySlug)?.shortName ?? null)
    : null;
  const companySlug = prefs?.companySlug ?? user?.companySlug ?? fallback?.companySlug ?? null;
  const company = companySlug ? SEED_COMPANIES.find((c) => c.slug === companySlug) : undefined;
  const companyLine = company
    ? prefs?.officeName
      ? `${company.name}, ${prefs.officeName}`
      : company.name
    : null;
  return {
    username,
    fullName,
    shortName: shortName(fullName),
    university,
    companyLine,
    introduction: prefs?.introduction ?? null,
    isInternVerified: user?.isInternVerified ?? false,
  };
}
