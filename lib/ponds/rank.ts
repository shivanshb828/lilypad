/**
 * Listing ranking for a pond in any status. `rankListingsForPond` in
 * lib/matching splits rent across the candidates it is given, which is
 * right once membership is fixed and every member has preferences. While a
 * pond is forming, shares are computed as if `targetSize` people split the
 * rent (docs/matching.md section 2.2), and a member without a preferences
 * row still pays a share. This mirrors the engine's ordering with
 * `plannedSize` set for those cases.
 */
import {
  checkHardConstraints,
  computeShares,
  rankListingsForPond,
  scoreGroup,
  type ListingRanking,
  type MatchCandidate,
  type MatchListing,
  type PondStatus,
  type RankedListing,
} from "@/lib/matching";

function compareRanked(a: RankedListing, b: RankedListing): number {
  if (a.score !== b.score) return b.score - a.score;
  if (a.listing.priceCents !== b.listing.priceCents)
    return a.listing.priceCents - b.listing.priceCents;
  return a.listing.id < b.listing.id ? -1 : a.listing.id > b.listing.id ? 1 : 0;
}

export function rankListingsWhileForming(
  members: MatchCandidate[],
  listings: readonly MatchListing[],
  plannedSize: number,
): ListingRanking {
  const ranked: RankedListing[] = [];
  const excluded: ListingRanking["excluded"] = [];
  const memberIds = members.map((m) => m.userId);
  const options = { plannedSize };
  for (const listing of listings) {
    const result = checkHardConstraints(members, listing, options);
    if (!result.ok) {
      excluded.push({ listingId: listing.id, reasons: result.reasons });
      continue;
    }
    const { score, breakdown } = scoreGroup(members, listing, options);
    ranked.push({
      listing,
      score,
      breakdown,
      shares: computeShares(listing.priceCents, memberIds, plannedSize),
    });
  }
  ranked.sort(compareRanked);
  return { ranked, excluded };
}

/** How many people split the rent for a pond in this status. */
export function plannedSplit(status: PondStatus, targetSize: number, acceptedCount: number) {
  return status === "forming" ? Math.max(targetSize, acceptedCount) : acceptedCount;
}

/**
 * The engine's own ranking when the candidates are the whole paying group,
 * otherwise the planned-size variant.
 */
export function rankListingsForPondStatus(
  members: MatchCandidate[],
  listings: readonly MatchListing[],
  status: PondStatus,
  targetSize: number,
  acceptedCount: number = members.length,
): ListingRanking {
  const split = plannedSplit(status, targetSize, acceptedCount);
  return split <= members.length
    ? rankListingsForPond(members, listings)
    : rankListingsWhileForming(members, listings, split);
}
