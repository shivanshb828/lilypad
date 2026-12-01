/**
 * Inbox read model: seed conversations plus anything sent from this browser.
 * Pure so it can be unit tested; the Inbox component feeds it the store.
 */
import { DEMO_CONVERSATIONS, type DemoConversation } from "@/lib/demo/conversations";
import { getListing, getUser, type ListingView } from "@/lib/demo/data";
import type { DemoMessage } from "@/lib/demo/store";
import type { SeedListing, SeedUser } from "@/db/seed/data/types";

export type ThreadMessage = {
  id: string;
  from: "you" | "host" | "system";
  body: string;
  at: string;
};

export type Thread = {
  id: string;
  listingSlug: string;
  listing: ListingView | undefined;
  host: SeedUser | undefined;
  hostUsername: string;
  subject: string;
  messages: ThreadMessage[];
  lastAt: string | null;
};

export const CONV_PREFIX = "conv_";

/** Conversation id for a thread the user starts from a listing. */
export function conversationIdForListing(slug: string) {
  return `${CONV_PREFIX}${slug}`;
}

function seedThread(c: DemoConversation, extra: SeedListing[]): Thread {
  const listing = getListing(c.listingSlug, extra);
  return {
    id: c.id,
    listingSlug: c.listingSlug,
    listing,
    host: getUser(c.hostUsername),
    hostUsername: c.hostUsername,
    subject: c.subject,
    messages: c.messages.map((m) => ({ id: m.id, from: m.from, body: m.body, at: m.at })),
    lastAt: c.messages.at(-1)?.at ?? null,
  };
}

function storedThread(id: string, extra: SeedListing[]): Thread | null {
  const slug = id.slice(CONV_PREFIX.length);
  const listing = getListing(slug, extra);
  if (!listing) return null;
  return {
    id,
    listingSlug: slug,
    listing,
    host: listing.host,
    hostUsername: listing.hostUsername,
    subject: listing.title,
    messages: [],
    lastAt: null,
  };
}

/**
 * Merge seed threads with store messages. `openListingSlug` forces a thread
 * for that listing to exist (empty if nothing was sent yet). Sorted newest
 * first; an empty, just-opened thread goes to the top.
 */
export function buildThreads(
  stored: DemoMessage[],
  currentUserId: string,
  extra: SeedListing[] = [],
  openListingSlug?: string | null,
): Thread[] {
  const byId = new Map<string, Thread>();
  for (const c of DEMO_CONVERSATIONS) byId.set(c.id, seedThread(c, extra));

  const slugToId = new Map<string, string>();
  for (const t of byId.values()) slugToId.set(t.listingSlug, t.id);

  if (openListingSlug && !slugToId.has(openListingSlug)) {
    const t = storedThread(conversationIdForListing(openListingSlug), extra);
    if (t) {
      byId.set(t.id, t);
      slugToId.set(t.listingSlug, t.id);
    }
  }

  for (const m of [...stored].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    let t = byId.get(m.conversationId);
    if (!t && m.conversationId.startsWith(CONV_PREFIX)) {
      const made = storedThread(m.conversationId, extra);
      if (made) {
        byId.set(made.id, made);
        slugToId.set(made.listingSlug, made.id);
        t = made;
      }
    }
    if (!t) continue;
    t.messages.push({
      id: m.id,
      from: m.senderUsername === currentUserId ? "you" : "host",
      body: m.body,
      at: m.createdAt,
    });
    t.lastAt = m.createdAt;
  }

  return [...byId.values()].sort((a, b) => {
    if (!a.lastAt) return -1;
    if (!b.lastAt) return 1;
    return b.lastAt.localeCompare(a.lastAt);
  });
}

export function threadForListing(threads: Thread[], slug: string): Thread | undefined {
  return threads.find((t) => t.listingSlug === slug);
}

const REPLIES = [
  "Thanks for the note. Yes, those dates work on my end. Want me to hold them while you decide?",
  "Happy to answer anything else. The building has a package room and laundry is on the ground floor.",
  "Sounds good. Once you send a request I will accept it from my end and the address will show up for you.",
  "No rush. I am around this week if you want to do a quick video walkthrough.",
];

/** Canned host reply, rotating by how many messages the tenant has sent in the thread. */
export function cannedReply(thread: Thread, hostFirstName: string): string {
  const sent = thread.messages.filter((m) => m.from === "you").length;
  const base = REPLIES[sent % REPLIES.length] ?? REPLIES[0]!;
  return sent === 1 ? `Hi, ${hostFirstName} here. ${base}` : base;
}

export function preview(thread: Thread, max = 72): string {
  const last = [...thread.messages].reverse().find((m) => m.from !== "system");
  if (!last) return "No messages yet";
  const prefix = last.from === "you" ? "You: " : "";
  const text = `${prefix}${last.body}`;
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}...` : text;
}
