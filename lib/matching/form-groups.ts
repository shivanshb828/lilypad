import { checkHardConstraints, computeShares } from "./constraints";
import { scoreGroup } from "./score";
import type {
  GroupProposal,
  ListingRanking,
  MatchCandidate,
  MatchListing,
  PondContext,
  RankedListing,
  ScoredCandidate,
} from "./types";

export type SuggestMembersInput = {
  pond: Pick<PondContext, "id" | "cityId" | "genderPreference" | "targetSize">;
  /** Accepted members of the pond, lead first. May be empty for a brand-new pond. */
  seedMembers: MatchCandidate[];
  /** Discoverable interns in the pond's city. Members already in the pond are ignored. */
  candidates: MatchCandidate[];
  listing: MatchListing | null;
  /** Overrides pond.targetSize when given. */
  targetSize?: number;
};

/** Earliest updatedAt first, then userId. Keeps every result reproducible. */
export function compareCandidates(a: MatchCandidate, b: MatchCandidate): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? -1 : 1;
  if (a.userId !== b.userId) return a.userId < b.userId ? -1 : 1;
  return 0;
}

function genderAllowedByPond(
  candidate: MatchCandidate,
  preference: PondContext["genderPreference"],
): boolean {
  if (preference === "any") return true;
  if (preference === "women_only") return candidate.gender === "woman";
  return candidate.gender === "man";
}

/**
 * Candidates that pass the pond's own filters (city, gender preference, not
 * already a member), in deterministic order.
 */
export function eligibleCandidates(
  pond: SuggestMembersInput["pond"],
  seedMembers: readonly MatchCandidate[],
  candidates: readonly MatchCandidate[],
): MatchCandidate[] {
  const memberIds = new Set(seedMembers.map((m) => m.userId));
  const seen = new Set<string>();
  return candidates
    .filter((c) => {
      if (memberIds.has(c.userId) || seen.has(c.userId)) return false;
      seen.add(c.userId);
      if (pond.cityId !== null && c.cityId !== pond.cityId) return false;
      return genderAllowedByPond(c, pond.genderPreference);
    })
    .sort(compareCandidates);
}

/**
 * The suggestion list: every eligible candidate that keeps all hard
 * constraints satisfied, scored as if added to the current members, best
 * first. Ties keep candidate order (earliest updatedAt, then userId).
 */
export function rankCandidatesForPond(
  pond: SuggestMembersInput["pond"],
  members: readonly MatchCandidate[],
  candidates: readonly MatchCandidate[],
  listing: MatchListing | null,
): ScoredCandidate[] {
  const scored: ScoredCandidate[] = [];
  const options = { plannedSize: pond.targetSize };
  for (const candidate of eligibleCandidates(pond, members, candidates)) {
    const trial = [...members, candidate];
    if (!checkHardConstraints(trial, listing, options).ok) continue;
    const { score, breakdown } = scoreGroup(trial, listing, options);
    scored.push({ candidate, score, breakdown });
  }
  // Stable sort: equal scores keep the deterministic candidate order.
  return scored.sort((a, b) => b.score - a.score);
}

/**
 * Greedy group formation. Starting from the seed members, repeatedly add the
 * candidate that yields the highest group score while all hard constraints
 * hold, until targetSize is reached or no candidate fits.
 */
export function suggestMembers(input: SuggestMembersInput): GroupProposal {
  const targetSize = input.targetSize ?? input.pond.targetSize;
  const options = { plannedSize: targetSize };
  const members: MatchCandidate[] = [...input.seedMembers];
  let remaining = eligibleCandidates(input.pond, members, input.candidates);
  const added: GroupProposal["added"] = [];

  while (members.length < targetSize) {
    let best: ScoredCandidate | null = null;
    for (const candidate of remaining) {
      const trial = [...members, candidate];
      if (!checkHardConstraints(trial, input.listing, options).ok) continue;
      const { score, breakdown } = scoreGroup(trial, input.listing, options);
      // Strict greater-than keeps the earliest candidate on ties.
      if (best === null || score > best.score) best = { candidate, score, breakdown };
    }
    if (best === null) break;
    members.push(best.candidate);
    added.push({ userId: best.candidate.userId, groupScoreAfter: best.score });
    const chosenId = best.candidate.userId;
    remaining = remaining.filter((c) => c.userId !== chosenId);
  }

  const { score, breakdown } = scoreGroup(members, input.listing, options);
  return {
    pondId: input.pond.id,
    members,
    added,
    score,
    breakdown,
    targetSize,
    isComplete: members.length >= targetSize,
  };
}

/** Score desc, then cheaper rent, then listing id. */
function compareRanked(a: RankedListing, b: RankedListing): number {
  if (a.score !== b.score) return b.score - a.score;
  if (a.listing.priceCents !== b.listing.priceCents)
    return a.listing.priceCents - b.listing.priceCents;
  return a.listing.id < b.listing.id ? -1 : a.listing.id > b.listing.id ? 1 : 0;
}

/**
 * Rank listings for a fixed group (lead first). Listings that fail any hard
 * constraint are returned separately with their reasons.
 */
export function rankListingsForPond(
  members: MatchCandidate[],
  listings: readonly MatchListing[],
): ListingRanking {
  const ranked: RankedListing[] = [];
  const excluded: ListingRanking["excluded"] = [];
  const memberIds = members.map((m) => m.userId);
  for (const listing of listings) {
    const result = checkHardConstraints(members, listing);
    if (!result.ok) {
      excluded.push({ listingId: listing.id, reasons: result.reasons });
      continue;
    }
    const { score, breakdown } = scoreGroup(members, listing);
    ranked.push({
      listing,
      score,
      breakdown,
      shares: computeShares(listing.priceCents, memberIds),
    });
  }
  ranked.sort(compareRanked);
  return { ranked, excluded };
}
