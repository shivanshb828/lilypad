import { addMilliseconds, isAfter, parseISO } from "date-fns";
import { checkHardConstraints, computeShares } from "./constraints";
import type { IsoTimestamp, MatchCandidate, MatchListing, PondContext, PondStatus } from "./types";

/** A pond needs this many accepted members to lock. */
export const MIN_POND_SIZE = 2;
/** Forming ponds that never lock expire after this many days. */
export const FORMING_TTL_DAYS = 21;
/** Hours a reserved pond has to replace a member who left. */
export const REPLACEMENT_WINDOW_HOURS = 48;

/** Allowed status transitions. See the transition table in docs/matching.md. */
export const POND_TRANSITIONS: Record<PondStatus, readonly PondStatus[]> = {
  forming: ["locked", "dissolved"],
  locked: ["forming", "reserved", "dissolved"],
  reserved: ["locked", "forming", "booked", "dissolved"],
  booked: ["dissolved"],
  dissolved: [],
};

export function canTransition(from: PondStatus, to: PondStatus): boolean {
  return POND_TRANSITIONS[from].includes(to);
}

export type LockCheck =
  { ok: true; shares: Record<string, number> | null } | { ok: false; reasons: string[] };

/**
 * A lead may lock when at least MIN_POND_SIZE members are accepted and the
 * group passes every hard constraint (dates, budget, gender, smoking) against
 * the target listing if one is set. Shares are computed only when a listing
 * is attached; otherwise they are set at reservation.
 */
export function canLock(members: MatchCandidate[], listing: MatchListing | null): LockCheck {
  const reasons: string[] = [];
  if (members.length < MIN_POND_SIZE)
    reasons.push(`below_minimum:${members.length}<${MIN_POND_SIZE}`);
  const hard = checkHardConstraints(members, listing);
  if (!hard.ok) reasons.push(...hard.reasons);
  if (reasons.length > 0) return { ok: false, reasons };
  return {
    ok: true,
    shares: listing
      ? computeShares(
          listing.priceCents,
          members.map((m) => m.userId),
        )
      : null,
  };
}

export function formingExpiresAt(createdAt: IsoTimestamp): IsoTimestamp {
  return addMilliseconds(parseISO(createdAt), FORMING_TTL_DAYS * 86_400_000).toISOString();
}

/** True when a forming pond has passed its expiry. Other stages never expire. */
export function isExpired(
  pond: Pick<PondContext, "status" | "expiresAt" | "createdAt">,
  now: IsoTimestamp,
): boolean {
  if (pond.status !== "forming") return false;
  const expiresAt = pond.expiresAt ?? formingExpiresAt(pond.createdAt);
  return isAfter(parseISO(now), parseISO(expiresAt));
}

export type MemberLeftAction =
  | { type: "noop" }
  | { type: "dissolve"; reason: "no_members" | "expired" }
  | { type: "remove_member"; newLeadUserId: string | null }
  | {
      type: "unlock";
      reason: "below_minimum" | "shares_over_budget";
      reopenSuggestions: true;
      newLeadUserId: string | null;
    }
  | {
      type: "recompute_shares";
      shares: Record<string, number> | null;
      newLeadUserId: string | null;
    }
  | { type: "open_replacement_window"; deadline: IsoTimestamp; newLeadUserId: string | null }
  | {
      type: "hold_share_obligation";
      userId: string;
      requiresHostApproval: true;
      newLeadUserId: string | null;
    };

export type MemberLeftContext = {
  /** Id of the member who left. */
  leavingUserId: string;
  /** Whether the leaver was the pond lead. */
  leaverWasLead: boolean;
  listing: MatchListing | null;
  now: IsoTimestamp;
};

function sharesWithinBudget(
  members: readonly MatchCandidate[],
  shares: Record<string, number>,
): boolean {
  return members.every((m) => {
    const share = shares[m.userId];
    return share !== undefined && share >= m.budgetMinCents && share <= m.budgetMaxCents;
  });
}

/**
 * What the server should do when a member leaves. `remainingMembers` are the
 * accepted members still in the pond, lead first (the first remaining member
 * becomes lead if the leaver led). Pure; the caller applies the action.
 */
export function onMemberLeft(
  pond: Pick<PondContext, "id" | "status">,
  remainingMembers: MatchCandidate[],
  stage: PondStatus,
  ctx: MemberLeftContext,
): MemberLeftAction {
  const newLeadUserId = ctx.leaverWasLead ? (remainingMembers[0]?.userId ?? null) : null;

  switch (stage) {
    case "dissolved":
      return { type: "noop" };

    case "forming":
      if (remainingMembers.length === 0) return { type: "dissolve", reason: "no_members" };
      return { type: "remove_member", newLeadUserId };

    case "locked": {
      if (remainingMembers.length < MIN_POND_SIZE) {
        return { type: "unlock", reason: "below_minimum", reopenSuggestions: true, newLeadUserId };
      }
      if (!ctx.listing) return { type: "recompute_shares", shares: null, newLeadUserId };
      const shares = computeShares(
        ctx.listing.priceCents,
        remainingMembers.map((m) => m.userId),
      );
      if (!sharesWithinBudget(remainingMembers, shares)) {
        return {
          type: "unlock",
          reason: "shares_over_budget",
          reopenSuggestions: true,
          newLeadUserId,
        };
      }
      return { type: "recompute_shares", shares, newLeadUserId };
    }

    case "reserved":
      return {
        type: "open_replacement_window",
        deadline: addMilliseconds(
          parseISO(ctx.now),
          REPLACEMENT_WINDOW_HOURS * 3_600_000,
        ).toISOString(),
        newLeadUserId,
      };

    case "booked":
      return {
        type: "hold_share_obligation",
        userId: ctx.leavingUserId,
        requiresHostApproval: true,
        newLeadUserId,
      };
  }
}

export type ReplacementWindowAction =
  | { type: "absorb_share"; shares: Record<string, number>; nextStatus: "reserved" }
  | { type: "withdraw_booking_request"; nextStatus: "locked" | "forming" };

/**
 * When a reserved pond's 48 hour replacement window closes without a
 * replacement: remaining members absorb the share if every new share is
 * inside their budget, otherwise the booking request is withdrawn and the
 * pond returns to locked (or forming when below the minimum).
 */
export function onReplacementWindowExpired(
  remainingMembers: MatchCandidate[],
  listing: MatchListing,
): ReplacementWindowAction {
  const shares = computeShares(
    listing.priceCents,
    remainingMembers.map((m) => m.userId),
  );
  if (remainingMembers.length >= MIN_POND_SIZE && sharesWithinBudget(remainingMembers, shares)) {
    return { type: "absorb_share", shares, nextStatus: "reserved" };
  }
  return {
    type: "withdraw_booking_request",
    nextStatus: remainingMembers.length >= MIN_POND_SIZE ? "locked" : "forming",
  };
}
