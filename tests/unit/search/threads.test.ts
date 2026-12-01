import { describe, expect, it } from "vitest";
import {
  buildThreads,
  cannedReply,
  conversationIdForListing,
  preview,
  threadForListing,
} from "@/components/messaging/threads";
import { DEMO_CONVERSATIONS } from "@/lib/demo/conversations";
import type { DemoMessage } from "@/lib/demo/store";

const ME = "arjun_mehta";

function msg(conversationId: string, sender: string, body: string, at: string): DemoMessage {
  return { id: `m_${at}`, conversationId, senderUsername: sender, body, createdAt: at };
}

describe("buildThreads", () => {
  it("lists seed conversations newest first with listing and host resolved", () => {
    const threads = buildThreads([], ME);
    expect(threads).toHaveLength(DEMO_CONVERSATIONS.length);
    expect(threads[0]?.id).toBe("conv_2");
    expect(threads[0]?.host?.fullName).toBe("Diego Ramirez");
    expect(threads[0]?.listing?.slug).toBe("private-room-gayley-ave-westwood");
  });

  it("appends store messages to a seed thread and re-sorts", () => {
    const threads = buildThreads(
      [msg("conv_1", ME, "Still available?", "2026-12-01T10:00:00Z")],
      ME,
    );
    expect(threads[0]?.id).toBe("conv_1");
    const last = threads[0]?.messages.at(-1);
    expect(last).toMatchObject({ from: "you", body: "Still available?" });
  });

  it("creates a thread for a listing the user messaged first", () => {
    const id = conversationIdForListing("2-bed-landfair-ave-westwood-balcony");
    const threads = buildThreads(
      [
        msg(id, ME, "Hi Priya", "2026-12-01T10:00:00Z"),
        msg(id, "priya_nair", "Hi back", "2026-12-01T10:00:02Z"),
      ],
      ME,
    );
    const t = threads.find((x) => x.id === id);
    expect(t?.hostUsername).toBe("priya_nair");
    expect(t?.subject).toBe("Furnished 2-bed on Landfair Ave with a balcony");
    expect(t?.messages.map((m) => m.from)).toEqual(["you", "host"]);
    expect(threads[0]?.id).toBe(id);
  });

  it("opens an empty thread for ?listing= and puts it on top", () => {
    const threads = buildThreads([], ME, [], "2-bed-landfair-ave-westwood-balcony");
    expect(threads[0]?.messages).toHaveLength(0);
    expect(threads[0]?.lastAt).toBeNull();
    expect(threadForListing(threads, "2-bed-landfair-ave-westwood-balcony")?.id).toBe(
      conversationIdForListing("2-bed-landfair-ave-westwood-balcony"),
    );
  });

  it("reuses the seed thread when ?listing= matches one", () => {
    const threads = buildThreads([], ME, [], "sunny-3-bed-kelton-ave-westwood");
    expect(threads).toHaveLength(DEMO_CONVERSATIONS.length);
    expect(threadForListing(threads, "sunny-3-bed-kelton-ave-westwood")?.id).toBe("conv_1");
  });

  it("ignores messages for unknown conversations", () => {
    const threads = buildThreads([msg("conv_nope", ME, "?", "2026-12-01T10:00:00Z")], ME);
    expect(threads).toHaveLength(DEMO_CONVERSATIONS.length);
  });
});

describe("cannedReply and preview", () => {
  it("introduces the host on the first reply and rotates afterwards", () => {
    const [t] = buildThreads([], ME, [], "2-bed-landfair-ave-westwood-balcony");
    const first = cannedReply(
      { ...t!, messages: [{ id: "a", from: "you", body: "x", at: "" }] },
      "Priya",
    );
    expect(first.startsWith("Hi, Priya here.")).toBe(true);
    const second = cannedReply(
      {
        ...t!,
        messages: [
          { id: "a", from: "you", body: "x", at: "" },
          { id: "b", from: "host", body: "y", at: "" },
          { id: "c", from: "you", body: "z", at: "" },
        ],
      },
      "Priya",
    );
    expect(second.startsWith("Hi, Priya here.")).toBe(false);
    expect(second).not.toBe(first);
  });

  it("previews the last non-system message, prefixed for your own", () => {
    const threads = buildThreads([], ME);
    const diego = threads.find((t) => t.id === "conv_2")!;
    expect(preview(diego)).toMatch(/^Available from June 10/);
    const maya = threads.find((t) => t.id === "conv_1")!;
    expect(preview(maya, 20)).toBe("My lease allows sub...");
    const empty = buildThreads([], ME, [], "2-bed-landfair-ave-westwood-balcony")[0]!;
    expect(preview(empty)).toBe("No messages yet");
  });
});
