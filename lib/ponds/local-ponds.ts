"use client";

/**
 * Browser-only state for ponds that the shared demo store has no field for:
 * bodies of ponds the user created, the lead's accept/decline decisions,
 * status and listing changes, invites, pond chat, and the discoverable flag.
 * Same shape of API as lib/demo/store (useSyncExternalStore + localStorage).
 */
import { useSyncExternalStore } from "react";
import type { GenderRestriction, PondStatus } from "@/lib/matching";

export const LOCAL_PONDS_KEY = "lilypad-demo-ponds-v1";

export type LocalPond = {
  id: string;
  name: string;
  createdByUsername: string;
  citySlug: string;
  listingSlug: string | null;
  targetSize: number;
  checkIn: string;
  checkOut: string;
  budgetMinCents: number;
  budgetMaxCents: number;
  genderPreference: GenderRestriction;
  acceptsSuggestions: boolean;
  /** ISO timestamp */
  createdAt: string;
};

export type LocalPondMessage = {
  id: string;
  pondId: string;
  senderUsername: string;
  body: string;
  /** ISO timestamp */
  createdAt: string;
};

export type MemberDecision = "accepted" | "declined";

export type LocalPondsState = {
  ponds: LocalPond[];
  /** pondId -> username -> the lead's decision on an applied or invited member. */
  decisions: Record<string, Record<string, MemberDecision>>;
  /** pondId -> status after a lock, reservation, unlock, or dissolve in this browser. */
  statusOverrides: Partial<Record<string, PondStatus>>;
  /** pondId -> listing slug chosen from the ranking. */
  listingOverrides: Partial<Record<string, string>>;
  invites: { pondId: string; username: string }[];
  messages: LocalPondMessage[];
  isDiscoverable: boolean;
};

export const EMPTY_LOCAL_PONDS: LocalPondsState = {
  ponds: [],
  decisions: {},
  statusOverrides: {},
  listingOverrides: {},
  invites: [],
  messages: [],
  isDiscoverable: true,
};

let state: LocalPondsState = EMPTY_LOCAL_PONDS;
let hydrated = false;
const listeners = new Set<() => void>();

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(LOCAL_PONDS_KEY);
    if (raw) {
      state = { ...EMPTY_LOCAL_PONDS, ...(JSON.parse(raw) as Partial<LocalPondsState>) };
    }
  } catch {
    state = EMPTY_LOCAL_PONDS;
  }
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_PONDS_KEY, JSON.stringify(state));
  } catch {
    // Private mode or quota; keep working in memory.
  }
}

function set(update: (prev: LocalPondsState) => LocalPondsState) {
  load();
  state = update(state);
  persist();
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  load();
  return state;
}

function getServerSnapshot() {
  return EMPTY_LOCAL_PONDS;
}

export function newPondId(random: () => number = Math.random): string {
  return `pond_user_${random().toString(36).slice(2, 10)}`;
}

export function newLocalId(prefix: string, random: () => number = Math.random): string {
  return `${prefix}_${random().toString(36).slice(2, 10)}`;
}

/** Read the local pond state. Empty on the server and before hydration. */
export function useLocalPonds(): LocalPondsState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** True once localStorage has been read on the client. */
export function useLocalPondsHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/** Synchronous read for non-React code. */
export function readLocalPonds(): LocalPondsState {
  return getSnapshot();
}

export const localPonds = {
  addPond(pond: LocalPond) {
    set((s) => ({ ...s, ponds: [...s.ponds.filter((p) => p.id !== pond.id), pond] }));
  },
  decide(pondId: string, username: string, decision: MemberDecision) {
    set((s) => ({
      ...s,
      decisions: {
        ...s.decisions,
        [pondId]: { ...(s.decisions[pondId] ?? {}), [username]: decision },
      },
    }));
  },
  setStatus(pondId: string, status: PondStatus) {
    set((s) => ({ ...s, statusOverrides: { ...s.statusOverrides, [pondId]: status } }));
  },
  setListing(pondId: string, listingSlug: string) {
    set((s) => ({ ...s, listingOverrides: { ...s.listingOverrides, [pondId]: listingSlug } }));
  },
  invite(pondId: string, username: string) {
    set((s) =>
      s.invites.some((i) => i.pondId === pondId && i.username === username)
        ? s
        : { ...s, invites: [...s.invites, { pondId, username }] },
    );
  },
  addMessage(message: LocalPondMessage) {
    set((s) => ({ ...s, messages: [...s.messages, message] }));
  },
  setDiscoverable(isDiscoverable: boolean) {
    set((s) => ({ ...s, isDiscoverable }));
  },
  reset() {
    set(() => EMPTY_LOCAL_PONDS);
  },
};

/** Test helper: forget the in-memory state so the next read hits localStorage again. */
export function resetLocalPondsForTests() {
  state = EMPTY_LOCAL_PONDS;
  hydrated = false;
  listeners.clear();
}
