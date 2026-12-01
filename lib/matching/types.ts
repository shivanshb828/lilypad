/**
 * Plain types for the pond matching engine. Everything in lib/matching is a
 * pure function over these objects; there is no DB access here. Server
 * actions map `matching_preferences`, `listings`, `offices`, and `ponds` rows
 * onto these shapes before calling the engine. See docs/matching.md.
 */

export type Gender = "woman" | "man" | "nonbinary" | "prefer_not_to_say";
export type GenderRestriction = "any" | "women_only" | "men_only";
export type BedroomPreference = "private_only" | "shared_ok";
export type SleepSchedule = "early" | "flexible" | "late";
export type SmokingPreference = "never" | "outside_only" | "ok";
export type CommuteMode = "walk" | "bike" | "transit" | "drive";
export type PondStatus = "forming" | "locked" | "reserved" | "booked" | "dissolved";

/** ISO calendar date, "YYYY-MM-DD". */
export type IsoDate = string;
/** ISO timestamp with offset, e.g. "2027-03-01T12:00:00.000Z". */
export type IsoTimestamp = string;

/**
 * One intern as seen by the engine. Mirrors a `matching_preferences` row with
 * the office coordinates joined in. Rows missing city, dates, or budget are
 * filtered out by the caller; the engine assumes these are present.
 */
export type MatchCandidate = {
  userId: string;
  cityId: string;
  checkIn: IsoDate;
  checkOut: IsoDate;
  /** Days either side of checkIn/checkOut the intern can move. */
  dateFlexDays: number;
  /** Per-person monthly budget window, cents. */
  budgetMinCents: number;
  budgetMaxCents: number;
  companyId: string | null;
  officeId: string | null;
  /** City of the office, for the partial same-city company bonus. */
  officeCityId?: string | null;
  officeLat?: number | null;
  officeLng?: number | null;
  maxCommuteMinutes: number;
  commuteMode: CommuteMode;
  gender: Gender | null;
  genderPreference: GenderRestriction;
  bedroomPreference: BedroomPreference;
  sleepSchedule: SleepSchedule;
  /** 1 = relaxed, 5 = very tidy. */
  cleanliness: number;
  /** 1 = rarely has guests, 5 = often. */
  guests: number;
  smoking: SmokingPreference;
  /** `matching_preferences.updated_at`; first tie-break key. */
  updatedAt: IsoTimestamp;
};

/** The subset of a listing the engine needs. */
export type MatchListing = {
  id: string;
  cityId: string | null;
  bedrooms: number;
  /** Monthly rent for the whole unit, cents. */
  priceCents: number;
  availableFrom: IsoDate;
  availableTo: IsoDate;
  minStayDays: number;
  genderRestriction: GenderRestriction;
  allowsGroups: boolean;
  lat: number;
  lng: number;
};

/** The pond-level settings the engine reads. Mirrors a `ponds` row. */
export type PondContext = {
  id: string;
  status: PondStatus;
  cityId: string | null;
  listingId: string | null;
  targetSize: number;
  checkIn: IsoDate;
  checkOut: IsoDate;
  budgetMinCents: number;
  budgetMaxCents: number;
  genderPreference: GenderRestriction;
  createdAt: IsoTimestamp;
  expiresAt: IsoTimestamp | null;
};

export type DateWindow = {
  start: IsoDate;
  end: IsoDate;
  /** Calendar days from start to end (nights). */
  days: number;
};

export type HardConstraintResult = { ok: true } | { ok: false; reasons: string[] };

export type ScoreComponentKey =
  "dates" | "budget" | "commute" | "company" | "sleep" | "cleanliness" | "guests" | "smoking";

export type ScoreComponent = {
  key: ScoreComponentKey;
  label: string;
  /** Points available, out of 100. */
  weight: number;
  /** 0..1, rounded to 4 decimals. 0 when not applicable. */
  raw: number;
  /** weight * raw, rounded to 2 decimals. 0 when not applicable. */
  points: number;
  /**
   * False when the term cannot be computed (commute without a listing or
   * offices; pairwise terms for a single member). Inapplicable weights are
   * excluded from the denominator so the score stays 0-100.
   */
  applicable: boolean;
};

export type ScoreBreakdown = Record<ScoreComponentKey, ScoreComponent>;

export type GroupScore = {
  /** Integer 0-100. */
  score: number;
  breakdown: ScoreBreakdown;
};

export type ScoredCandidate = {
  candidate: MatchCandidate;
  /** Group score if this candidate were added. */
  score: number;
  breakdown: ScoreBreakdown;
};

export type GroupProposal = {
  pondId: string;
  /** Full proposed membership, seed members first, in join order. */
  members: MatchCandidate[];
  /** Candidates the greedy pass added, in the order they were added. */
  added: Array<{ userId: string; groupScoreAfter: number }>;
  /** Score of the final group (0-100). */
  score: number;
  breakdown: ScoreBreakdown;
  targetSize: number;
  /** True when the group reached targetSize. */
  isComplete: boolean;
};

export type RankedListing = {
  listing: MatchListing;
  score: number;
  breakdown: ScoreBreakdown;
  /** Per-member monthly share, cents, keyed by userId. */
  shares: Record<string, number>;
};

export type ListingRanking = {
  ranked: RankedListing[];
  excluded: Array<{ listingId: string; reasons: string[] }>;
};
