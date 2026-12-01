import {
  type ConstraintOptions,
  commonDateWindow,
  computeShares,
  requestedDays,
} from "./constraints";
import { estimateCommuteMinutes, haversineKm } from "./geo";
import type {
  GroupScore,
  MatchCandidate,
  MatchListing,
  ScoreBreakdown,
  ScoreComponent,
  ScoreComponentKey,
  SleepSchedule,
  SmokingPreference,
} from "./types";

/** Points per component. Sum is 100. Lifestyle = sleep + cleanliness + guests + smoking = 35. */
export const WEIGHTS: Record<ScoreComponentKey, number> = {
  dates: 20,
  budget: 15,
  commute: 20,
  company: 10,
  sleep: 10,
  cleanliness: 10,
  guests: 10,
  smoking: 5,
};

export const COMPONENT_LABELS: Record<ScoreComponentKey, string> = {
  dates: "Dates",
  budget: "Budget",
  commute: "Commute",
  company: "Company",
  sleep: "Sleep schedule",
  cleanliness: "Cleanliness",
  guests: "Guests",
  smoking: "Smoking",
};

export const COMPONENT_ORDER: readonly ScoreComponentKey[] = [
  "dates",
  "budget",
  "commute",
  "company",
  "sleep",
  "cleanliness",
  "guests",
  "smoking",
];

/** Partial credit when two members work for different companies in the same office city. */
export const SAME_OFFICE_CITY_CREDIT = 0.5;
/** Pair credit when at least one member has a flexible sleep schedule. */
export const FLEXIBLE_SLEEP_CREDIT = 0.75;

const SMOKING_SCALE: Record<SmokingPreference, number> = { never: 1, outside_only: 2, ok: 3 };

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const round4 = (x: number): number => Math.round(x * 10000) / 10000;
const round2 = (x: number): number => Math.round(x * 100) / 100;
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

type RawResult = { raw: number; applicable: true } | { applicable: false };

const notApplicable: RawResult = { applicable: false };

function pairs<T>(items: readonly T[]): Array<[T, T]> {
  const out: Array<[T, T]> = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (a !== undefined && b !== undefined) out.push([a, b]);
    }
  }
  return out;
}

function pairwiseMean(
  members: readonly MatchCandidate[],
  fn: (a: MatchCandidate, b: MatchCandidate) => number,
): RawResult {
  const ps = pairs(members);
  if (ps.length === 0) return notApplicable;
  return { raw: mean(ps.map(([a, b]) => fn(a, b))), applicable: true };
}

// Pairwise terms --------------------------------------------------------------

export function sleepPairRaw(a: SleepSchedule, b: SleepSchedule): number {
  if (a === b) return 1;
  if (a === "flexible" || b === "flexible") return FLEXIBLE_SLEEP_CREDIT;
  return 0;
}

/** 1 - |a - b| / 4 on the 1..5 scales. */
export function scalePairRaw(a: number, b: number): number {
  return clamp01(1 - Math.abs(a - b) / 4);
}

/** never=1, outside_only=2, ok=3; 1 - |a - b| / 2. */
export function smokingPairRaw(a: SmokingPreference, b: SmokingPreference): number {
  return clamp01(1 - Math.abs(SMOKING_SCALE[a] - SMOKING_SCALE[b]) / 2);
}

export function companyPairRaw(a: MatchCandidate, b: MatchCandidate): number {
  if (a.companyId !== null && a.companyId === b.companyId) return 1;
  const ac = a.officeCityId ?? null;
  const bc = b.officeCityId ?? null;
  if (ac !== null && ac === bc) return SAME_OFFICE_CITY_CREDIT;
  return 0;
}

// Listing-dependent terms ------------------------------------------------------

/** Mean over members of (common window days / requested days), each clamped to 1. */
function datesRaw(members: readonly MatchCandidate[], listing: MatchListing | null): RawResult {
  if (members.length === 0) return notApplicable;
  const window = commonDateWindow([...members], listing);
  if (!window) return { raw: 0, applicable: true };
  return {
    raw: mean(
      members.map((m) => {
        const requested = requestedDays(m);
        return requested <= 0 ? 0 : clamp01(window.days / requested);
      }),
    ),
    applicable: true,
  };
}

/**
 * How central the share sits in each member's budget range:
 * 1 - |share - mid| / halfWidth, clamped. Without a listing the share is the
 * midpoint of the group's common budget range.
 */
function budgetRaw(
  members: readonly MatchCandidate[],
  listing: MatchListing | null,
  options: ConstraintOptions,
): RawResult {
  if (members.length === 0) return notApplicable;
  let shareOf: (m: MatchCandidate) => number;
  if (listing) {
    const shares = computeShares(
      listing.priceCents,
      members.map((m) => m.userId),
      options.plannedSize ?? members.length,
    );
    shareOf = (m) => shares[m.userId] ?? 0;
  } else {
    const lo = Math.max(...members.map((m) => m.budgetMinCents));
    const hi = Math.min(...members.map((m) => m.budgetMaxCents));
    if (lo > hi) return { raw: 0, applicable: true };
    const proxy = (lo + hi) / 2;
    shareOf = () => proxy;
  }
  return {
    raw: mean(
      members.map((m) => {
        const mid = (m.budgetMinCents + m.budgetMaxCents) / 2;
        const half = (m.budgetMaxCents - m.budgetMinCents) / 2;
        const share = shareOf(m);
        if (half === 0) return share === mid ? 1 : 0;
        return clamp01(1 - Math.abs(share - mid) / half);
      }),
    ),
    applicable: true,
  };
}

/** Commute score for one member: clamp(1.5 - minutes / maxCommuteMinutes, 0, 1). */
export function commuteMemberRaw(minutes: number, maxCommuteMinutes: number): number {
  if (maxCommuteMinutes <= 0) return 0;
  return clamp01(1.5 - minutes / maxCommuteMinutes);
}

function commuteRaw(members: readonly MatchCandidate[], listing: MatchListing | null): RawResult {
  if (!listing) return notApplicable;
  const withOffice = members.filter(
    (m) => typeof m.officeLat === "number" && typeof m.officeLng === "number",
  );
  if (withOffice.length === 0) return notApplicable;
  return {
    raw: mean(
      withOffice.map((m) => {
        const km = haversineKm(
          { lat: listing.lat, lng: listing.lng },
          { lat: m.officeLat ?? 0, lng: m.officeLng ?? 0 },
        );
        const minutes = estimateCommuteMinutes(km, m.commuteMode);
        return commuteMemberRaw(minutes, m.maxCommuteMinutes);
      }),
    ),
    applicable: true,
  };
}

// Assembly ---------------------------------------------------------------------

function component(key: ScoreComponentKey, result: RawResult): ScoreComponent {
  const weight = WEIGHTS[key];
  if (!result.applicable) {
    return { key, label: COMPONENT_LABELS[key], weight, raw: 0, points: 0, applicable: false };
  }
  const raw = round4(clamp01(result.raw));
  return {
    key,
    label: COMPONENT_LABELS[key],
    weight,
    raw,
    points: round2(weight * raw),
    applicable: true,
  };
}

/**
 * Deterministic 0-100 score for a group and an optional listing. Pairwise
 * terms are averaged over all member pairs; listing terms use the group's
 * common window and shares. Inapplicable terms are dropped from the
 * denominator, so a pond without a listing is scored on what is known.
 */
export function scoreGroup(
  members: MatchCandidate[],
  listing: MatchListing | null,
  options: ConstraintOptions = {},
): GroupScore {
  const breakdown: ScoreBreakdown = {
    dates: component("dates", datesRaw(members, listing)),
    budget: component("budget", budgetRaw(members, listing, options)),
    commute: component("commute", commuteRaw(members, listing)),
    company: component("company", pairwiseMean(members, companyPairRaw)),
    sleep: component(
      "sleep",
      pairwiseMean(members, (a, b) => sleepPairRaw(a.sleepSchedule, b.sleepSchedule)),
    ),
    cleanliness: component(
      "cleanliness",
      pairwiseMean(members, (a, b) => scalePairRaw(a.cleanliness, b.cleanliness)),
    ),
    guests: component(
      "guests",
      pairwiseMean(members, (a, b) => scalePairRaw(a.guests, b.guests)),
    ),
    smoking: component(
      "smoking",
      pairwiseMean(members, (a, b) => smokingPairRaw(a.smoking, b.smoking)),
    ),
  };
  return { score: totalScore(breakdown), breakdown };
}

/** round(100 * sum(points) / sum(applicable weights)); 0 when nothing applies. */
export function totalScore(breakdown: ScoreBreakdown): number {
  let points = 0;
  let weight = 0;
  for (const key of COMPONENT_ORDER) {
    const c = breakdown[key];
    if (!c.applicable) continue;
    points += c.points;
    weight += c.weight;
  }
  if (weight === 0) return 0;
  return Math.round((100 * points) / weight);
}

/** Two interns, no listing: dates, budget, company, and lifestyle terms. */
export function scorePair(a: MatchCandidate, b: MatchCandidate): GroupScore {
  return scoreGroup([a, b], null);
}

export type CompatibilityNote = {
  key: ScoreComponentKey;
  level: "strong" | "good" | "weak";
  text: string;
};

/**
 * Aggregate, privacy-safe phrasing of a breakdown. Never exposes another
 * user's raw answers; only how well the group lines up on each dimension.
 */
export function describeCompatibility(breakdown: ScoreBreakdown): CompatibilityNote[] {
  const notes: CompatibilityNote[] = [];
  for (const key of COMPONENT_ORDER) {
    const c = breakdown[key];
    if (!c.applicable) continue;
    const subject = COMPONENT_LABELS[key].toLowerCase();
    if (c.raw >= 0.85) notes.push({ key, level: "strong", text: `Strong match on ${subject}` });
    else if (c.raw >= 0.6) notes.push({ key, level: "good", text: `Good match on ${subject}` });
    else notes.push({ key, level: "weak", text: `Different ${subject} preferences` });
  }
  return notes;
}
