"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { format, isToday, isThisYear } from "date-fns";
import { RequireSession } from "@/components/demo/require-session";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { demo, useDemoStore, type DemoSession } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { buildThreads, cannedReply, preview, threadForListing, type Thread } from "./threads";

const REPLY_DELAY_MS = 1500;
const MAX_MESSAGE = 4000;

export function Inbox() {
  return (
    <RequireSession next="/inbox">{(session) => <InboxInner session={session} />}</RequireSession>
  );
}

function stamp(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return format(d, "h:mm a");
  if (isThisYear(d)) return format(d, "MMM d, h:mm a");
  return format(d, "MMM d, yyyy");
}

function InboxInner({ session }: { session: DemoSession }) {
  const params = useSearchParams();
  const listingParam = params.get("listing");
  const { messages, createdListings } = useDemoStore();

  const threads = useMemo(
    () => buildThreads(messages, session.userId, createdListings, listingParam),
    [messages, session.userId, createdListings, listingParam],
  );

  const initialId = listingParam
    ? (threadForListing(threads, listingParam)?.id ?? null)
    : (threads[0]?.id ?? null);
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  const [pane, setPane] = useState<"list" | "thread">(listingParam ? "thread" : "list");

  const selected = threads.find((t) => t.id === selectedId) ?? threads[0] ?? null;

  return (
    <div className="container-site py-8 md:py-12">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-display text-display-md">Inbox</h1>
        <p className="text-sm text-muted">
          {threads.length} {threads.length === 1 ? "conversation" : "conversations"}
        </p>
      </div>

      <div className="mt-8 grid min-h-[60svh] overflow-hidden rounded-md border border-border bg-white md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section
          aria-label="Conversations"
          className={cn("border-border md:border-r", pane === "thread" && "hidden md:block")}
        >
          {threads.length === 0 ? (
            <EmptyState
              className="m-6"
              title="No conversations yet."
              body="Message a host from any listing and the thread shows up here."
              action={
                <Link href="/search" className="text-water-iris underline-offset-4 hover:underline">
                  Browse listings
                </Link>
              }
            />
          ) : (
            <ul>
              {threads.map((t) => {
                const active = selected?.id === t.id;
                return (
                  <li key={t.id} className="border-b border-border last:border-b-0">
                    <button
                      type="button"
                      aria-current={active ? "true" : undefined}
                      onClick={() => {
                        setSelectedId(t.id);
                        setPane("thread");
                      }}
                      className={cn(
                        "flex w-full gap-3 px-5 py-4 text-left transition-colors hover:bg-moss-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pad",
                        active && "bg-pad-mist/60 hover:bg-pad-mist/60",
                      )}
                    >
                      <Avatar name={t.host?.fullName ?? t.hostUsername} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate text-[15px] font-medium text-pond-ink">
                            {t.host?.fullName ?? t.hostUsername}
                          </span>
                          {t.lastAt ? (
                            <span className="shrink-0 text-caption text-muted">
                              {stamp(t.lastAt)}
                            </span>
                          ) : (
                            <Tag tone="green">New</Tag>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-pond-ink">
                          {t.subject}
                        </span>
                        <span className="mt-0.5 block truncate text-caption text-muted">
                          {preview(t)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-label="Messages"
          className={cn("flex min-h-0 flex-col", pane === "list" && "hidden md:flex")}
        >
          {selected ? (
            <ThreadView
              key={selected.id}
              thread={selected}
              session={session}
              onBack={() => setPane("list")}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center p-10 text-sm text-muted">
              Pick a conversation.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ThreadView({
  thread,
  session,
  onBack,
}: {
  thread: Thread;
  session: DemoSession;
  onBack: () => void;
}) {
  const { toast } = useToast();
  const [draft, setDraft] = useState("");
  const [blockOpen, setBlockOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const timers = useRef<number[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const hostFirst = thread.host?.fullName.split(" ")[0] ?? "the host";

  useEffect(() => {
    const list = timers.current;
    return () => {
      for (const t of list) window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread.messages.length]);

  function send() {
    const body = draft.trim();
    if (!body) return;
    demo.sendMessage(thread.id, session.userId, body);
    setDraft("");
    const reply = cannedReply(
      { ...thread, messages: [...thread.messages, { id: "pending", from: "you", body, at: "" }] },
      hostFirst,
    );
    const id = window.setTimeout(() => {
      demo.sendMessage(thread.id, thread.hostUsername, reply);
    }, REPLY_DELAY_MS);
    timers.current.push(id);
  }

  return (
    <>
      <header className="flex items-center gap-3 border-b border-border px-5 py-4">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-water-iris underline-offset-4 hover:underline md:hidden"
        >
          All messages
        </button>
        <Avatar name={thread.host?.fullName ?? thread.hostUsername} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium text-pond-ink">
            {thread.host?.fullName ?? thread.hostUsername}
          </p>
          <p className="truncate text-caption text-muted">
            {thread.listing ? (
              <Link
                href={`/listings/${thread.listingSlug}`}
                className="text-water-iris underline-offset-4 hover:underline"
              >
                {thread.subject}
              </Link>
            ) : (
              thread.subject
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-4 text-sm">
          <Modal
            open={blockOpen}
            onOpenChange={setBlockOpen}
            title={`Block ${hostFirst}?`}
            description="They will not be able to message you, and this thread leaves your inbox."
            trigger={
              <Button variant="link" className="text-muted">
                Block
              </Button>
            }
            footer={
              <>
                <Button variant="ghost" onClick={() => setBlockOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setBlockOpen(false);
                    toast({
                      title: `${hostFirst} blocked`,
                      description: "They cannot message you and this thread is hidden.",
                    });
                  }}
                >
                  Block
                </Button>
              </>
            }
          />
          <Modal
            open={reportOpen}
            onOpenChange={setReportOpen}
            title="Report this conversation"
            description="Tell us what happened. We read every report within one business day."
            trigger={
              <Button variant="link" className="text-muted">
                Report
              </Button>
            }
            footer={
              <>
                <Button variant="ghost" onClick={() => setReportOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    setReportOpen(false);
                    toast({ title: "Report sent", variant: "success" });
                  }}
                >
                  Send report
                </Button>
              </>
            }
          >
            <label htmlFor="report-conv" className="block text-sm font-medium text-pond-ink">
              What happened
            </label>
            <Textarea id="report-conv" className="mt-1.5" placeholder="Optional" maxLength={1000} />
          </Modal>
        </div>
      </header>

      <div
        className="flex-1 overflow-y-auto px-5 py-6"
        data-lenis-prevent
        role="log"
        aria-live="polite"
        aria-label={`Messages with ${thread.host?.fullName ?? thread.hostUsername}`}
      >
        {thread.messages.length === 0 ? (
          <p className="text-center text-sm text-muted">
            Say hello to {hostFirst}. Hosts reply fastest to messages with your dates and who is
            coming.
          </p>
        ) : null}
        <ol className="grid gap-3">
          {thread.messages.map((m) =>
            m.from === "system" ? (
              <li key={m.id} className="py-1 text-center text-caption text-muted">
                {m.body}
              </li>
            ) : (
              <li
                key={m.id}
                className={cn("flex flex-col", m.from === "you" ? "items-end" : "items-start")}
                data-from={m.from}
              >
                <p
                  className={cn(
                    "max-w-[85%] rounded-md px-4 py-3 text-[15px] leading-relaxed text-pond-ink",
                    m.from === "you" ? "bg-pad-mist" : "border border-border bg-white",
                  )}
                >
                  {m.body}
                </p>
                {m.at ? <span className="mt-1 text-caption text-muted">{stamp(m.at)}</span> : null}
              </li>
            ),
          )}
        </ol>
        <div ref={endRef} />
      </div>

      <form
        className="border-t border-border p-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label htmlFor="composer" className="sr-only">
          Message {hostFirst}
        </label>
        <Textarea
          id="composer"
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, MAX_MESSAGE))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={`Message ${hostFirst}`}
          className="min-h-20"
        />
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="text-caption text-muted">
            {draft.length}/{MAX_MESSAGE}. Keep payment inside Lilypad; never send a deposit
            directly.
          </p>
          <Button type="submit" disabled={!draft.trim()}>
            Send
          </Button>
        </div>
      </form>
    </>
  );
}
