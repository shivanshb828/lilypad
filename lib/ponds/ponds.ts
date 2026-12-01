/**
 * One pond shape for the UI, whether the pond came from the seed data or
 * was created in this browser, plus the pure merge of the user's own
 * changes (store memberships, local decisions, status and listing changes).
 */
import type { SeedPond } from "@/db/seed/data";
import { allPonds, getCity, getListing, type ListingView, type PondView } from "@/lib/demo/data";
import type { DemoPondMembership } from "@/lib/demo/store";
import type { GenderRestriction, IsoTimestamp, MatchCandidate, PondStatus } from "@/lib/matching";
import {
  SEED_POND_CREATED_AT,
  seedCandidate,
  sessionCandidate,
  type StoredPreferences,
} from "./adapters";
import type { LocalPond, LocalPondsState } from "./local-ponds";

export type PondMemberStatus = "accepted" | "applied" | "invited" | "declined" | "left";

export type PondMember = {
  username: string;
  role: "lead" | "member";
  status: PondMemberStatus;
};

export type PondRecord = {
  id: string;
  name: string;
  createdByUsername: string;
  citySlug: string;
  cityName: string;
  listingSlug: string | null;
  listing: ListingView | undefined;
  targetSize: number;
  checkIn: string;
  checkOut: string;
  budgetMinCents: number;
  budgetMaxCents: number;
  genderPreference: GenderRestriction;
  status: PondStatus;
  members: PondMember[];
  acceptsSuggestions: boolean;
  createdAt: IsoTimestamp;
  source: "seed" | "local";
};

const MEMBER_ORDER: Record<PondMemberStatus, number> = {
  accepted: 0,
  applied: 1,
  invited: 2,
  declined: 3,
  left: 4,
};

/** Accepted first (lead first), then applied, invited, declined, left. Stable. */
export function sortMembers(members: readonly PondMember[]): PondMember[] {
  return members
    .map((m, i) => ({ m, i }))
    .sort((a, b) => {
      const byStatus = MEMBER_ORDER[a.m.status] - MEMBER_ORDER[b.m.status];
      if (byStatus !== 0) return byStatus;
      if (a.m.role !== b.m.role) return a.m.role === "lead" ? -1 : 1;
      return a.i - b.i;
    })
    .map((x) => x.m);
}

export function fromPondView(view: PondView): PondRecord {
  return {
    id: view.id,
    name: view.name,
    createdByUsername: view.createdByUsername,
    citySlug: view.citySlug,
    cityName: view.city?.name ?? view.citySlug,
    listingSlug: view.listingSlug,
    listing: view.listing,
    targetSize: view.targetSize,
    checkIn: view.checkIn,
    checkOut: view.checkOut,
    budgetMinCents: view.budgetMinCents,
    budgetMaxCents: view.budgetMaxCents,
    genderPreference: view.genderPreference,
    status: view.status,
    members: sortMembers(view.members.map((m: SeedPond["members"][number]) => ({ ...m }))),
    acceptsSuggestions: true,
    createdAt: SEED_POND_CREATED_AT,
    source: "seed",
  };
}

export function fromLocalPond(local: LocalPond): PondRecord {
  return {
    id: local.id,
    name: local.name,
    createdByUsername: local.createdByUsername,
    citySlug: local.citySlug,
    cityName: getCity(local.citySlug)?.name ?? local.citySlug,
    listingSlug: local.listingSlug,
    listing: local.listingSlug ? getListing(local.listingSlug) : undefined,
    targetSize: local.targetSize,
    checkIn: local.checkIn,
    checkOut: local.checkOut,
    budgetMinCents: local.budgetMinCents,
    budgetMaxCents: local.budgetMaxCents,
    genderPreference: local.genderPreference,
    status: "forming",
    members: [{ username: local.createdByUsername, role: "lead", status: "accepted" }],
    acceptsSuggestions: local.acceptsSuggestions,
    createdAt: local.createdAt,
    source: "local",
  };
}

/** Seed ponds followed by ponds created in this browser. Before any merge. */
export function allPondRecords(local: Pick<LocalPondsState, "ponds">): PondRecord[] {
  return [...allPonds().map(fromPondView), ...local.ponds.map(fromLocalPond)];
}

export function findPondRecord(
  id: string,
  local: Pick<LocalPondsState, "ponds">,
): PondRecord | undefined {
  return allPondRecords(local).find((p) => p.id === id);
}

export type MergeInput = {
  local: LocalPondsState;
  session: { userId: string } | null;
  memberships: readonly DemoPondMembership[];
};

/**
 * Layer the user's own changes on a pond: lead decisions, invites, status
 * and listing changes from the local store, and the session user's own
 * membership from the shared demo store. Pure.
 */
export function effectivePond(record: PondRecord, input: MergeInput): PondRecord {
  const { local, session, memberships } = input;
  const members: PondMember[] = record.members.map((m) => ({ ...m }));

  const upsert = (username: string, status: PondMemberStatus, role: "lead" | "member") => {
    const existing = members.find((m) => m.username === username);
    if (existing) existing.status = status;
    else members.push({ username, role, status });
  };

  for (const invite of local.invites) {
    if (invite.pondId !== record.id) continue;
    if (!members.some((m) => m.username === invite.username)) {
      members.push({ username: invite.username, role: "member", status: "invited" });
    }
  }

  const decisions = local.decisions[record.id] ?? {};
  for (const m of members) {
    const decision = decisions[m.username];
    if (decision && (m.status === "applied" || m.status === "invited")) m.status = decision;
  }

  if (session) {
    const own = memberships.find((m) => m.pondId === record.id);
    if (own) {
      const role = record.createdByUsername === session.userId ? "lead" : "member";
      upsert(session.userId, own.status, role);
    }
  }

  const listingSlug = local.listingOverrides[record.id] ?? record.listingSlug;
  return {
    ...record,
    status: local.statusOverrides[record.id] ?? record.status,
    listingSlug,
    listing:
      listingSlug === record.listingSlug
        ? record.listing
        : listingSlug
          ? getListing(listingSlug)
          : undefined,
    members: sortMembers(members),
  };
}

export function acceptedMembers(record: Pick<PondRecord, "members">): PondMember[] {
  return sortMembers(record.members).filter((m) => m.status === "accepted");
}

export function memberOf(
  record: Pick<PondRecord, "members">,
  username: string,
): PondMember | undefined {
  return record.members.find((m) => m.username === username);
}

export function isLead(
  record: Pick<PondRecord, "members" | "createdByUsername">,
  username: string,
) {
  const m = memberOf(record, username);
  return m ? m.role === "lead" && m.status === "accepted" : false;
}

/**
 * Candidates for a list of members, lead first. The session user's own
 * preferences come from the store when set. Members without preferences
 * are skipped (the engine cannot place them).
 */
export function memberCandidates(
  members: readonly PondMember[],
  session: { userId: string } | null,
  storePreferences: StoredPreferences | null,
): MatchCandidate[] {
  const out: MatchCandidate[] = [];
  for (const m of members) {
    const candidate =
      session && m.username === session.userId
        ? sessionCandidate(session, storePreferences)
        : seedCandidate(m.username);
    if (candidate) out.push(candidate);
  }
  return out;
}

/** Ponds the user leads, belongs to, applied to, or was invited to. */
export function isUsersPond(record: Pick<PondRecord, "members">, username: string): boolean {
  const m = memberOf(record, username);
  return Boolean(m && m.status !== "declined");
}

export const POND_STATUS_LABEL: Record<PondStatus, string> = {
  forming: "Forming",
  locked: "Locked",
  reserved: "Reserved",
  booked: "Booked",
  dissolved: "Dissolved",
};

export const GENDER_PREFERENCE_LABEL: Record<GenderRestriction, string> = {
  any: "Any gender",
  women_only: "Women only",
  men_only: "Men only",
};
