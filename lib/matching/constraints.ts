import { addDays, compareAsc, differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import type {
  DateWindow,
  HardConstraintResult,
  IsoDate,
  MatchCandidate,
  MatchListing,
} from "./types";

/** Minimum common window (days) required when no listing is attached yet. */
export const DEFAULT_MIN_STAY_DAYS = 30;

/** Stable reason codes. Detail (usually a userId) follows a colon. */
export const REASON = {
  cityMismatch: "city_mismatch",
  listingCityMismatch: "listing_city_mismatch",
  noDateOverlap: "no_date_overlap",
  dateWindowTooShort: "date_window_too_short",
  budgetRangesDisjoint: "budget_ranges_disjoint",
  budgetShareOutOfRange: "budget_share_out_of_range",
  genderPreferenceConflict: "gender_preference_conflict",
  listingGenderRestriction: "listing_gender_restriction",
  smokingConflict: "smoking_conflict",
  bedroomsInsufficient: "bedrooms_insufficient",
  listingDisallowsGroups: "listing_disallows_groups",
} as const;

const toIso = (d: Date): IsoDate => format(d, "yyyy-MM-dd");
const laterOf = (a: Date, b: Date): Date => (compareAsc(a, b) >= 0 ? a : b);
const earlierOf = (a: Date, b: Date): Date => (compareAsc(a, b) <= 0 ? a : b);

/** Requested stay length in days for one member (checkOut - checkIn). */
export function requestedDays(member: Pick<MatchCandidate, "checkIn" | "checkOut">): number {
  return differenceInCalendarDays(parseISO(member.checkOut), parseISO(member.checkIn));
}

/**
 * Intersection of every member's flexed range [checkIn - flex, checkOut + flex],
 * clipped to the listing's availability when one is given. Null when empty
 * (end not after start).
 */
export function commonDateWindow(
  members: MatchCandidate[],
  listing?: MatchListing | null,
): DateWindow | null {
  const first = members[0];
  if (!first) return null;
  let start = subDays(parseISO(first.checkIn), first.dateFlexDays);
  let end = addDays(parseISO(first.checkOut), first.dateFlexDays);
  for (const m of members.slice(1)) {
    start = laterOf(start, subDays(parseISO(m.checkIn), m.dateFlexDays));
    end = earlierOf(end, addDays(parseISO(m.checkOut), m.dateFlexDays));
  }
  if (listing) {
    start = laterOf(start, parseISO(listing.availableFrom));
    end = earlierOf(end, parseISO(listing.availableTo));
  }
  const days = differenceInCalendarDays(end, start);
  if (days <= 0) return null;
  return { start: toIso(start), end: toIso(end), days };
}

export type ConstraintOptions = {
  /**
   * Size the pond intends to reach. While a group is still forming, shares
   * are computed as if `max(members.length, plannedSize)` people split the
   * rent, so a 2-of-3 group is not rejected for a share it will never pay.
   */
  plannedSize?: number;
};

/**
 * Even split of the monthly rent with the remainder (cents) going to the
 * lead, who is always `memberIds[0]`. `splitAcross` (default memberIds.length)
 * is the number of people the rent is divided by; extra seats are unfilled.
 */
export function computeShares(
  priceCents: number,
  memberIds: readonly string[],
  splitAcross: number = memberIds.length,
): Record<string, number> {
  const shares: Record<string, number> = {};
  const n = Math.max(memberIds.length, Math.floor(splitAcross));
  if (n === 0) return shares;
  const base = Math.floor(priceCents / n);
  const remainder = priceCents - base * n;
  memberIds.forEach((id, i) => {
    shares[id] = i === 0 ? base + remainder : base;
  });
  return shares;
}

/** Bedrooms a group needs: one per private_only member, shared_ok members pair up. */
export function bedroomsRequired(members: readonly MatchCandidate[]): number {
  const privateCount = members.filter((m) => m.bedroomPreference === "private_only").length;
  const sharedCount = members.length - privateCount;
  return privateCount + Math.ceil(sharedCount / 2);
}

function genderSatisfies(
  gender: MatchCandidate["gender"],
  restriction: MatchCandidate["genderPreference"],
): boolean {
  if (restriction === "any") return true;
  if (restriction === "women_only") return gender === "woman";
  return gender === "man";
}

/**
 * All hard constraints for a group (1..n members, lead first) and an optional
 * listing. Every failing constraint is reported so the UI can explain.
 */
export function checkHardConstraints(
  members: MatchCandidate[],
  listing: MatchListing | null,
  options: ConstraintOptions = {},
): HardConstraintResult {
  const reasons: string[] = [];
  const first = members[0];
  if (!first) return { ok: true };

  // 1. Same city.
  if (members.some((m) => m.cityId !== first.cityId)) reasons.push(REASON.cityMismatch);
  if (listing && listing.cityId !== null && listing.cityId !== first.cityId)
    reasons.push(REASON.listingCityMismatch);

  // 2. Date overlap.
  const window = commonDateWindow(members, listing);
  const minDays = listing ? listing.minStayDays : DEFAULT_MIN_STAY_DAYS;
  if (!window) reasons.push(REASON.noDateOverlap);
  else if (window.days < minDays)
    reasons.push(`${REASON.dateWindowTooShort}:${window.days}<${minDays}`);

  // 3. Budget.
  if (listing) {
    const shares = computeShares(
      listing.priceCents,
      members.map((m) => m.userId),
      options.plannedSize ?? members.length,
    );
    for (const m of members) {
      const share = shares[m.userId] ?? 0;
      if (share < m.budgetMinCents || share > m.budgetMaxCents) {
        reasons.push(`${REASON.budgetShareOutOfRange}:${m.userId}`);
      }
    }
  } else {
    const lo = Math.max(...members.map((m) => m.budgetMinCents));
    const hi = Math.min(...members.map((m) => m.budgetMaxCents));
    if (lo > hi) reasons.push(REASON.budgetRangesDisjoint);
  }

  // 4. Gender preference, symmetric, plus the listing's restriction.
  for (const a of members) {
    if (a.genderPreference === "any") continue;
    if (members.some((b) => !genderSatisfies(b.gender, a.genderPreference))) {
      reasons.push(`${REASON.genderPreferenceConflict}:${a.userId}`);
    }
  }
  if (listing && listing.genderRestriction !== "any") {
    for (const m of members) {
      if (!genderSatisfies(m.gender, listing.genderRestriction)) {
        reasons.push(`${REASON.listingGenderRestriction}:${m.userId}`);
      }
    }
  }

  // 5. Smoking: "never" and "ok" cannot share a unit.
  const hasNever = members.some((m) => m.smoking === "never");
  const hasOk = members.some((m) => m.smoking === "ok");
  if (hasNever && hasOk) reasons.push(REASON.smokingConflict);

  // 6. Bedrooms and group permission.
  if (listing) {
    if (members.length >= 2 && !listing.allowsGroups) reasons.push(REASON.listingDisallowsGroups);
    const required = bedroomsRequired(members);
    if (required > listing.bedrooms) {
      reasons.push(`${REASON.bedroomsInsufficient}:${required}>${listing.bedrooms}`);
    }
  }

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}
