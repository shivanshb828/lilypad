"use client";

/**
 * Demo-mode state. The MVP runs with no database: every "write" a user makes
 * (sign in, save a listing, request a booking, create a listing, join a pond,
 * send a message) lands here and is persisted to localStorage for the browser
 * only. Seed data in db/seed/data is the read model; this store layers the
 * user's own changes on top.
 *
 * When the real backend lands, components swap `useDemoStore()` for server
 * data and server actions. Keep this file free of UI.
 */
import { useSyncExternalStore } from "react";
import type { SeedListing, SeedMatchingPreference } from "@/db/seed/data/types";

export type DemoRole = "tenant" | "host" | "employer_admin";

export type DemoSession = {
  userId: string;
  email: string;
  fullName: string;
  role: DemoRole;
  isEduVerified: boolean;
  isInternVerified: boolean;
  companySlug: string | null;
  universitySlug: string | null;
};

export type DemoBookingStatus =
  "requested" | "accepted" | "confirmed" | "active" | "completed" | "cancelled";

export type DemoBooking = {
  id: string;
  listingSlug: string;
  pondId: string | null;
  status: DemoBookingStatus;
  checkIn: string;
  checkOut: string;
  monthlyRentCents: number;
  depositCents: number;
  platformFeeCents: number;
  stipendAppliedCents: number;
  chargedCents: number;
  /** ISO timestamp */
  createdAt: string;
  paidAt: string | null;
  moveInConfirmedAt: string | null;
};

export type DemoMessage = {
  id: string;
  conversationId: string;
  senderUsername: string;
  body: string;
  createdAt: string;
};

export type DemoPondMembership = {
  pondId: string;
  status: "applied" | "accepted" | "left";
};

export type DemoListing = SeedListing & { createdAt: string; status: "active" | "paused" };

export type DemoState = {
  session: DemoSession | null;
  savedSlugs: string[];
  bookings: DemoBooking[];
  createdListings: DemoListing[];
  pondMemberships: DemoPondMembership[];
  createdPondIds: string[];
  messages: DemoMessage[];
  preferences: Omit<SeedMatchingPreference, "username"> | null;
  /** Employer-side: invites the demo user added, keyed by email. */
  addedInvites: { email: string; cohort: string; createdAt: string }[];
};

const STORAGE_KEY = "lilypad-demo-v1";

const EMPTY: DemoState = {
  session: null,
  savedSlugs: [],
  bookings: [],
  createdListings: [],
  pondMemberships: [],
  createdPondIds: [],
  messages: [],
  preferences: null,
  addedInvites: [],
};

let state: DemoState = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as Partial<DemoState>) };
  } catch {
    state = EMPTY;
  }
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or quota; the demo keeps working in memory.
  }
}

function set(update: (prev: DemoState) => DemoState) {
  load();
  state = update(state);
  persist();
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  load();
  return state;
}

function getServerSnapshot() {
  return EMPTY;
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Read the demo state. Returns the empty state on the server and during hydration. */
export function useDemoStore(): DemoState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** True once the client has read localStorage; use to avoid flashing "signed out". */
export function useDemoHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export const demo = {
  signIn(session: DemoSession) {
    set((s) => ({ ...s, session }));
  },
  signOut() {
    set((s) => ({ ...s, session: null }));
  },
  reset() {
    set(() => EMPTY);
  },
  toggleSaved(slug: string) {
    set((s) => ({
      ...s,
      savedSlugs: s.savedSlugs.includes(slug)
        ? s.savedSlugs.filter((x) => x !== slug)
        : [...s.savedSlugs, slug],
    }));
  },
  addBooking(booking: Omit<DemoBooking, "id" | "createdAt">) {
    const id = newId("bk");
    set((s) => ({
      ...s,
      bookings: [...s.bookings, { ...booking, id, createdAt: new Date().toISOString() }],
    }));
    return id;
  },
  updateBooking(id: string, patch: Partial<DemoBooking>) {
    set((s) => ({ ...s, bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
  },
  addListing(listing: SeedListing) {
    set((s) => ({
      ...s,
      createdListings: [
        ...s.createdListings,
        { ...listing, createdAt: new Date().toISOString(), status: "active" },
      ],
    }));
  },
  setListingStatus(slug: string, status: DemoListing["status"]) {
    set((s) => ({
      ...s,
      createdListings: s.createdListings.map((l) => (l.slug === slug ? { ...l, status } : l)),
    }));
  },
  removeListing(slug: string) {
    set((s) => ({ ...s, createdListings: s.createdListings.filter((l) => l.slug !== slug) }));
  },
  setPondMembership(pondId: string, status: DemoPondMembership["status"]) {
    set((s) => ({
      ...s,
      pondMemberships: [
        ...s.pondMemberships.filter((m) => m.pondId !== pondId),
        { pondId, status },
      ],
    }));
  },
  addCreatedPond(pondId: string) {
    set((s) => ({ ...s, createdPondIds: [...s.createdPondIds, pondId] }));
  },
  sendMessage(conversationId: string, senderUsername: string, body: string) {
    set((s) => ({
      ...s,
      messages: [
        ...s.messages,
        {
          id: newId("msg"),
          conversationId,
          senderUsername,
          body,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  },
  setPreferences(preferences: DemoState["preferences"]) {
    set((s) => ({ ...s, preferences }));
  },
  addInvite(email: string, cohort: string) {
    set((s) => ({
      ...s,
      addedInvites: [...s.addedInvites, { email, cohort, createdAt: new Date().toISOString() }],
    }));
  },
};
