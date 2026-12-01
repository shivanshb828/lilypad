/**
 * Search URL parameters. The filter state for /search lives entirely in the
 * query string so links are shareable and the back button restores filters.
 *
 *   /search?city=los-angeles&from=2027-06-01&max=250000&room=private_room,entire_place&sort=price_asc
 *
 * Parsing is lenient: a malformed value is dropped rather than failing the
 * whole query, so a hand-edited URL still renders results.
 */
import { z } from "zod";
import type { ListingFilters, SortKey } from "@/lib/demo/data";
import type { GenderRestriction, RoomType } from "@/db/seed/data/types";

export const ROOM_TYPES = ["entire_place", "private_room", "shared_room"] as const;
export const GENDER_RESTRICTIONS = ["any", "women_only", "men_only"] as const;
export const SORT_KEYS = ["recommended", "price_asc", "price_desc", "discount", "newest"] as const;

export const SORT_LABELS: Record<SortKey, string> = {
  recommended: "Recommended",
  price_asc: "Price, low to high",
  price_desc: "Price, high to low",
  discount: "Biggest discount",
  newest: "Newest",
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  entire_place: "Entire place",
  private_room: "Private room",
  shared_room: "Shared room",
};

export const GENDER_LABELS: Record<GenderRestriction, string> = {
  any: "Any",
  women_only: "Women only",
  men_only: "Men only",
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9-]+$/;

function isRealDate(v: string) {
  const [y, m, d] = v.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const isoDate = z.string().regex(ISO_DATE).refine(isRealDate, "Not a real date");

const cents = z.coerce.number().int().min(0).max(10_000_000);

/** "a,b,c" -> ["a","b","c"], keeping only values that pass `item`. */
function commaList<T extends string>(item: z.ZodType<T>) {
  return z
    .string()
    .transform((raw) => raw.split(",").map((s) => s.trim()))
    .transform((parts) => {
      const out: T[] = [];
      for (const p of parts) {
        const r = item.safeParse(p);
        if (r.success && !out.includes(r.data)) out.push(r.data);
      }
      return out;
    });
}

const flag = z
  .string()
  .transform((v) => v === "1" || v === "true")
  .pipe(z.boolean());

/**
 * Every key is optional and independently `.catch(undefined)`-ed so one bad
 * value never drops the others.
 */
export const searchParamsSchema = z.object({
  city: z.string().regex(SLUG).optional().catch(undefined),
  from: isoDate.optional().catch(undefined),
  to: isoDate.optional().catch(undefined),
  min: cents.optional().catch(undefined),
  max: cents.optional().catch(undefined),
  room: commaList(z.enum(ROOM_TYPES)).optional().catch(undefined),
  beds: z.coerce.number().int().min(1).max(8).optional().catch(undefined),
  groups: flag.optional().catch(undefined),
  gender: z.enum(GENDER_RESTRICTIONS).optional().catch(undefined),
  amenities: commaList(z.string().regex(/^[a-z0-9_]+$/))
    .optional()
    .catch(undefined),
  sort: z.enum(SORT_KEYS).optional().catch(undefined),
  q: z.string().trim().max(120).optional().catch(undefined),
});

export type SearchParamsInput =
  URLSearchParams | Record<string, string | string[] | undefined> | string;

function toRecord(input: SearchParamsInput): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof input === "string") input = new URLSearchParams(input);
  if (input instanceof URLSearchParams) {
    for (const [k, v] of input.entries()) if (!(k in out)) out[k] = v;
    return out;
  }
  for (const [k, v] of Object.entries(input)) {
    const first = Array.isArray(v) ? v[0] : v;
    if (typeof first === "string") out[k] = first;
  }
  return out;
}

/**
 * Parse a query string into `ListingFilters` for `searchListings`. Invalid
 * entries are dropped. A `to` before `from` drops `to`; a `max` below `min`
 * drops `max`. An empty `room` or `amenities` list is treated as unset.
 */
export function parseSearchParams(input: SearchParamsInput): ListingFilters {
  const p = searchParamsSchema.parse(toRecord(input));
  const filters: ListingFilters = {};
  if (p.city) filters.city = p.city;
  if (p.from) filters.from = p.from;
  if (p.to && (!p.from || p.to >= p.from)) filters.to = p.to;
  if (p.min !== undefined && p.min > 0) filters.minPrice = p.min;
  if (
    p.max !== undefined &&
    p.max > 0 &&
    (filters.minPrice === undefined || p.max >= filters.minPrice)
  )
    filters.maxPrice = p.max;
  if (p.room?.length) filters.roomType = p.room;
  if (p.beds) filters.bedrooms = p.beds;
  if (p.groups) filters.groupsOnly = true;
  if (p.gender && p.gender !== "any") filters.gender = p.gender;
  if (p.amenities?.length) filters.amenities = p.amenities;
  if (p.sort && p.sort !== "recommended") filters.sort = p.sort;
  if (p.q) filters.query = p.q;
  return filters;
}

/** Inverse of `parseSearchParams`. Omits defaults so URLs stay short. Keys are sorted for stable output. */
export function toSearchParams(filters: ListingFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.minPrice) params.set("min", String(filters.minPrice));
  if (filters.maxPrice) params.set("max", String(filters.maxPrice));
  if (filters.roomType?.length) params.set("room", filters.roomType.join(","));
  if (filters.bedrooms) params.set("beds", String(filters.bedrooms));
  if (filters.groupsOnly) params.set("groups", "1");
  if (filters.gender && filters.gender !== "any") params.set("gender", filters.gender);
  if (filters.amenities?.length) params.set("amenities", filters.amenities.join(","));
  if (filters.sort && filters.sort !== "recommended") params.set("sort", filters.sort);
  if (filters.query) params.set("q", filters.query);
  params.sort();
  return params;
}

/** "/search?city=..." for a filter set; "/search" when nothing is set. */
export function searchHref(filters: ListingFilters): string {
  const qs = toSearchParams(filters).toString();
  return qs ? `/search?${qs}` : "/search";
}

/** Number of filters set, excluding city and sort (those are navigation, not narrowing). */
export function countActiveFilters(filters: ListingFilters): number {
  let n = 0;
  if (filters.from || filters.to) n += 1;
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) n += 1;
  if (filters.roomType?.length) n += 1;
  if (filters.bedrooms) n += 1;
  if (filters.groupsOnly) n += 1;
  if (filters.gender && filters.gender !== "any") n += 1;
  if (filters.amenities?.length) n += 1;
  if (filters.query) n += 1;
  return n;
}
