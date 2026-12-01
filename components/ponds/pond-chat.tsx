"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar, Button, Input } from "@/components/ui";
import type { DemoSession } from "@/lib/demo/store";
import { describePerson } from "@/lib/ponds/adapters";
import { localPonds, newLocalId, useLocalPonds } from "@/lib/ponds/local-ponds";
import { acceptedMembers, type PondRecord } from "@/lib/ponds/ponds";

export const QUICK_REPLIES = [
  "Sounds good. I can do a call this week to go over rooms.",
  "Works for me. Have you heard back from the host?",
  "I am fine with either room, whichever is left.",
  "Let us lock it once the last person confirms.",
  "I can cover the deposit share on the first, then rent monthly.",
] as const;

export const REPLY_DELAY_MS = 1500;

/**
 * POND-11: pond messages. Another accepted member replies with a short
 * line after 1.5 seconds.
 */
export function PondChat({
  pond,
  session,
  canPost,
}: {
  pond: PondRecord;
  session: DemoSession;
  canPost: boolean;
}) {
  const { messages } = useLocalPonds();
  const [draft, setDraft] = useState("");
  const timers = useRef<number[]>([]);
  const thread = messages.filter((m) => m.pondId === pond.id);
  const others = acceptedMembers(pond).filter((m) => m.username !== session.userId);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const t of pending) window.clearTimeout(t);
    };
  }, []);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    localPonds.addMessage({
      id: newLocalId("pmsg"),
      pondId: pond.id,
      senderUsername: session.userId,
      body,
      createdAt: new Date().toISOString(),
    });
    setDraft("");
    const replier = others[thread.length % Math.max(1, others.length)];
    if (!replier) return;
    const reply = QUICK_REPLIES[thread.length % QUICK_REPLIES.length] ?? QUICK_REPLIES[0];
    const t = window.setTimeout(() => {
      localPonds.addMessage({
        id: newLocalId("pmsg"),
        pondId: pond.id,
        senderUsername: replier.username,
        body: reply,
        createdAt: new Date().toISOString(),
      });
    }, REPLY_DELAY_MS);
    timers.current.push(t);
  };

  return (
    <div className="grid gap-6">
      <ol
        className="grid min-h-[12rem] gap-4 rounded-sm border border-border bg-white p-5"
        aria-label="Pond messages"
        aria-live="polite"
      >
        {thread.length === 0 ? (
          <li className="text-sm text-muted">
            {others.length > 0
              ? "No messages yet. Rooms, move-in day, and questions for the host go here."
              : "No one else is in the pond yet. Messages appear here once someone joins."}
          </li>
        ) : null}
        {thread.map((m) => {
          const mine = m.senderUsername === session.userId;
          const name = mine ? session.fullName : describePerson(m.senderUsername).fullName;
          return (
            <li key={m.id} className="flex items-start gap-3">
              <Avatar name={name} size="sm" />
              <div className="min-w-0">
                <p className="text-caption text-muted">{mine ? "You" : name}</p>
                <p className="mt-0.5 text-[15px] leading-relaxed text-pond-ink">{m.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
      {canPost ? (
        <form onSubmit={send} className="flex gap-3" aria-label="Send a message">
          <label htmlFor="pond-chat-draft" className="sr-only">
            Message
          </label>
          <Input
            id="pond-chat-draft"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write to the pond"
            maxLength={500}
            autoComplete="off"
          />
          <Button type="submit" disabled={!draft.trim()}>
            Send
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted">Accepted members can post here.</p>
      )}
    </div>
  );
}
