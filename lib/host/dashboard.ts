import { SEED_LISTINGS } from "@/db/seed/data";
import type { SeedListing, SeedUser } from "@/db/seed/data/types";
import type { DemoBooking, DemoListing } from "@/lib/demo/store";
import { getListing, tenants } from "@/lib/demo/data";
import { addDays } from "@/lib/payments/dates";
import { calculatePlatformFee } from "@/lib/payments/fees";
import { hashString, sampleStat } from "./listing-form";

export const PLATFORM_FEE_BPS = 600;
export const RELEASE_HOURS = 48;
export const RENT_CHARGE_LEAD_DAYS = 3;

export type HostListingRow = DemoListing & {
  /** True when the row comes from seed data and has no store copy yet. */
  isSeed: boolean;
  cityName: string;
  sampleViews: number;
  sampleRequests: number;
};

/**
 * The host's listings: store copies first (created or edited), then seed
 * listings the host owns that have no store copy. Store copies win on slug so
 * an edited seed listing shows the edited version once.
 */
export function hostListings(hostUsername: string, created: DemoListing[]): HostListingRow[] {
  const own = created.filter((l) => l.hostUsername === hostUsername);
  const overridden = new Set(own.map((l) => l.slug));
  const seeds: DemoListing[] = SEED_LISTINGS.filter(
    (l) => l.hostUsername === hostUsername && !overridden.has(l.slug),
  ).map((l) => ({ ...l, createdAt: "2026-11-01T00:00:00.000Z", status: "active" }));
  const rows = [...own].reverse().concat(seeds);
  return rows.map((l) => ({
    ...l,
    isSeed: !overridden.has(l.slug),
    cityName: getListing(l.slug, own)?.city.name ?? l.citySlug,
    sampleViews: sampleStat(l.slug, "views", 40, 420),
    sampleRequests: sampleStat(l.slug, "requests", 0, 6),
  }));
}

/** Find a listing the host may edit: the store copy, else their seed listing. */
export function editableListing(
  slug: string,
  hostUsername: string,
  created: DemoListing[],
): { listing: SeedListing; source: "store" | "seed"; status: DemoListing["status"] } | null {
  const fromStore = created.find((l) => l.slug === slug);
  if (fromStore) {
    if (fromStore.hostUsername !== hostUsername) return null;
    return { listing: fromStore, source: "store", status: fromStore.status };
  }
  const seed = SEED_LISTINGS.find((l) => l.slug === slug && l.hostUsername === hostUsername);
  return seed ? { listing: seed, source: "seed", status: "active" } : null;
}

export type HostRequest = {
  /** Store booking id, or `canned_<slug>` for a sample request. */
  id: string;
  bookingId: string | null;
  listingSlug: string;
  listingTitle: string;
  tenant: Pick<SeedUser, "fullName" | "isEduVerified" | "isInternVerified" | "companySlug">;
  checkIn: string;
  checkOut: string;
  monthlyRentCents: number;
  depositCents: number;
  status: DemoBooking["status"];
  createdAt: string;
  isSample: boolean;
};

function pickTenant(key: string): SeedUser {
  const pool = tenants();
  const t = pool[hashString(key) % pool.length];
  if (!t) throw new Error("No seed tenants");
  return t;
}

function cannedRequest(listing: SeedListing, offsetDays: number, stayDays: number): HostRequest {
  const checkIn = addDays(listing.availableFrom, offsetDays);
  const checkOut = addDays(checkIn, stayDays);
  return {
    id: `canned_${listing.slug}`,
    bookingId: null,
    listingSlug: listing.slug,
    listingTitle: listing.title,
    tenant: pickTenant(`canned:${listing.slug}`),
    checkIn,
    checkOut,
    monthlyRentCents: listing.priceCents,
    depositCents: listing.depositCents,
    status: "requested",
    createdAt: "2026-11-20T15:00:00.000Z",
    isSample: true,
  };
}

/**
 * Booking requests on this host's listings. Store bookings on the host's
 * slugs come first; seed hosts also get two sample requests on their first
 * two seed listings so the tab has something to act on. A sample request
 * disappears once a store booking exists for the same stay.
 */
export function hostRequests(
  hostUsername: string,
  listings: HostListingRow[],
  bookings: DemoBooking[],
): HostRequest[] {
  const slugs = new Set(listings.map((l) => l.slug));
  const titleBySlug = new Map(listings.map((l) => [l.slug, l.title]));
  const fromStore: HostRequest[] = bookings
    .filter((b) => slugs.has(b.listingSlug))
    .map((b) => ({
      id: b.id,
      bookingId: b.id,
      listingSlug: b.listingSlug,
      listingTitle: titleBySlug.get(b.listingSlug) ?? b.listingSlug,
      tenant: pickTenant(`booking:${b.id}`),
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      monthlyRentCents: b.monthlyRentCents,
      depositCents: b.depositCents,
      status: b.status,
      createdAt: b.createdAt,
      isSample: false,
    }));

  const seedOwned = SEED_LISTINGS.filter((l) => l.hostUsername === hostUsername).slice(0, 2);
  const canned = seedOwned
    .map((l, i) => cannedRequest(l, i === 0 ? 2 : 0, i === 0 ? 70 : 84))
    .filter(
      (c) =>
        !bookings.some(
          (b) =>
            b.listingSlug === c.listingSlug && b.checkIn === c.checkIn && b.checkOut === c.checkOut,
        ),
    );

  return [...fromStore, ...canned].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Convert a sample request into the store booking shape so Accept/Decline can persist it. */
export function bookingFromRequest(
  r: HostRequest,
  status: DemoBooking["status"],
): Omit<DemoBooking, "id" | "createdAt"> {
  return {
    listingSlug: r.listingSlug,
    pondId: null,
    status,
    checkIn: r.checkIn,
    checkOut: r.checkOut,
    monthlyRentCents: r.monthlyRentCents,
    depositCents: r.depositCents,
    platformFeeCents: calculatePlatformFee(r.monthlyRentCents, PLATFORM_FEE_BPS),
    stipendAppliedCents: 0,
    chargedCents: 0,
    paidAt: null,
    moveInConfirmedAt: null,
  };
}
