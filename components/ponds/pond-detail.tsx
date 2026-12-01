"use client";

import type { Route } from "next";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ClipReveal } from "@/components/motion";
import { ListingCard } from "@/components/listings/listing-card";
import {
  Avatar,
  Button,
  EmptyState,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tag,
  useToast,
} from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { getListing } from "@/lib/demo/data";
import { demo, useDemoHydrated, useDemoStore, type DemoSession } from "@/lib/demo/store";
import { formatCents, formatDateRange } from "@/lib/format";
import {
  canLock,
  canTransition,
  checkHardConstraints,
  computeShares,
  onMemberLeft,
  scoreGroup,
  type ListingRanking,
  type MatchCandidate,
  type MatchListing,
} from "@/lib/matching";
import { splitShares } from "@/lib/payments/fees";
import {
  describePerson,
  groupFriendlyListings,
  sessionCandidate,
  seedCandidate,
  toMatchListing,
  toPondContext,
} from "@/lib/ponds/adapters";
import { explainReasons, memberLeftMessage } from "@/lib/ponds/explain";
import { localPonds, useLocalPonds, useLocalPondsHydrated } from "@/lib/ponds/local-ponds";
import {
  GENDER_PREFERENCE_LABEL,
  POND_STATUS_LABEL,
  acceptedMembers,
  effectivePond,
  findPondRecord,
  isLead,
  memberCandidates,
  memberOf,
  type PondMember,
  type PondRecord,
} from "@/lib/ponds/ponds";
import { plannedSplit, rankListingsForPondStatus } from "@/lib/ponds/rank";
import { MEMBERSHIP_LABEL, STATUS_TONE } from "./pond-card";
import { PondChat } from "./pond-chat";
import { ScoreBreakdownList, ScoreValue } from "./score-breakdown";

/** Resolves a seed or locally created pond on the client and renders it. */
export function PondDetail({ id }: { id: string }) {
  const hydratedStore = useDemoHydrated();
  const hydratedLocal = useLocalPondsHydrated();
  const { session, pondMemberships, preferences } = useDemoStore();
  const local = useLocalPonds();

  const pond = useMemo(() => {
    const record = findPondRecord(id, local);
    return record ? effectivePond(record, { local, session, memberships: pondMemberships }) : null;
  }, [id, local, session, pondMemberships]);

  if (!hydratedStore || !hydratedLocal) return <div className="min-h-[40svh]" aria-busy="true" />;

  if (!pond) {
    return (
      <div className="container-site py-24">
        <EmptyState
          eyebrow="Not found"
          title="This pond is not here."
          body="It may have been dissolved, or the link is wrong."
          action={
            <Link href="/ponds" className={buttonClassName("primary", "md")}>
              See all ponds
            </Link>
          }
        />
      </div>
    );
  }

  return <PondBody pond={pond} session={session} preferences={preferences} />;
}

type BodyProps = {
  pond: PondRecord;
  session: DemoSession | null;
  preferences: ReturnType<typeof useDemoStore>["preferences"];
};

function PondBody({ pond, session, preferences }: BodyProps) {
  const { toast } = useToast();
  const [ranking, setRanking] = useState<ListingRanking | null>(null);
  const [leftMessage, setLeftMessage] = useState<string | null>(null);

  const accepted = acceptedMembers(pond);
  const acceptedCandidates = memberCandidates(accepted, session, preferences);
  const listing: MatchListing | null = pond.listing ? toMatchListing(pond.listing) : null;
  const viewer = session ? memberOf(pond, session.userId) : undefined;
  const lead = session ? isLead(pond, session.userId) : false;
  const me = session ? sessionCandidate(session, preferences) : null;

  const split = plannedSplit(pond.status, pond.targetSize, accepted.length);
  const group =
    acceptedCandidates.length >= 2
      ? scoreGroup(acceptedCandidates, listing, { plannedSize: split })
      : null;
  const shares =
    pond.listing && accepted.length > 0
      ? splitShares(pond.listing.priceCents, accepted.length)
      : null;
  const lock = canLock(acceptedCandidates, listing);

  const nameOf = (userId: string) =>
    session && userId === session.userId ? "You" : describePerson(userId).shortName;

  // Can the viewer apply? Only when not a member, the pond is forming, and the hard limits hold.
  const applyFit = (() => {
    if (!me || viewer || pond.status !== "forming") return null;
    const trial = [...acceptedCandidates, me];
    const options = { plannedSize: pond.targetSize };
    const hard = checkHardConstraints(trial, listing, options);
    if (hard.ok) return { ok: true as const, score: scoreGroup(trial, listing, options).score };
    const share = listing
      ? computeShares(
          listing.priceCents,
          trial.map((m) => m.userId),
          pond.targetSize,
        )[me.userId]
      : undefined;
    return {
      ok: false as const,
      reasons: explainReasons(hard.reasons, {
        viewerId: me.userId,
        viewerBudget: { minCents: me.budgetMinCents, maxCents: me.budgetMaxCents },
        viewerShareCents: share,
        pondGenderPreference: pond.genderPreference,
        listingGenderRestriction: listing?.genderRestriction,
      }),
    };
  })();

  const rank = () => {
    const listings = groupFriendlyListings(pond.citySlug).map(toMatchListing);
    setRanking(
      rankListingsForPondStatus(
        acceptedCandidates,
        listings,
        pond.status,
        pond.targetSize,
        accepted.length,
      ),
    );
  };

  const lockPond = () => {
    if (!lock.ok || !canTransition(pond.status, "locked")) return;
    localPonds.setStatus(pond.id, "locked");
    for (const m of pond.members) {
      if (m.status === "applied" || m.status === "invited") {
        localPonds.decide(pond.id, m.username, "declined");
      }
    }
    toast({
      title: "Pond locked",
      description: "Membership is fixed. Pick a unit and request to book.",
      variant: "success",
    });
  };

  const requestToBook = () => {
    if (!canTransition(pond.status, "reserved") || !pond.listing) return;
    localPonds.setStatus(pond.id, "reserved");
    toast({
      title: "Booking request sent",
      description: "The host sees the group as one party. Each member pays their own share.",
      variant: "success",
    });
  };

  const leave = () => {
    if (!session || !viewer) return;
    const remaining = acceptedCandidates.filter((c) => c.userId !== session.userId);
    const action = onMemberLeft(toPondContext(pond), remaining, pond.status, {
      leavingUserId: session.userId,
      leaverWasLead: lead,
      listing,
      now: new Date().toISOString(),
    });
    demo.setPondMembership(pond.id, "left");
    if (action.type === "unlock") localPonds.setStatus(pond.id, "forming");
    if (action.type === "dissolve") localPonds.setStatus(pond.id, "dissolved");
    const text = memberLeftMessage(action, nameOf);
    setLeftMessage(text);
    toast({ title: "You left the pond", description: text });
  };

  const bookHref = pond.listing ? (`/listings/${pond.listing.slug}/book` as Route) : null;

  return (
    <div className="container-site py-12 md:py-16">
      <ClipReveal immediate>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={STATUS_TONE[pond.status]} data-testid="pond-status">
            {POND_STATUS_LABEL[pond.status]}
          </Tag>
          {pond.genderPreference !== "any" ? (
            <Tag>{GENDER_PREFERENCE_LABEL[pond.genderPreference]}</Tag>
          ) : null}
          {viewer ? (
            <Tag
              tone="green"
              data-testid="viewer-status"
              className={
                viewer.status === "accepted" && !lead
                  ? "border-lotus bg-lotus-pink text-pond-ink"
                  : undefined
              }
            >
              {lead ? "You lead this pond" : MEMBERSHIP_LABEL[viewer.status]}
            </Tag>
          ) : null}
        </div>
        <h1 className="mt-4 max-w-3xl font-display text-display-lg">{pond.name}</h1>
        <p className="mt-3 text-lead text-muted">
          {pond.cityName}, {formatDateRange(pond.checkIn, pond.checkOut)}
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 text-sm md:grid-cols-4">
          <div>
            <dt className="text-caption text-muted">Per person, monthly</dt>
            <dd className="text-pond-ink">
              {formatCents(pond.budgetMinCents)} to {formatCents(pond.budgetMaxCents)}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Members</dt>
            <dd className="text-pond-ink">
              {accepted.length} of {pond.targetSize} accepted
            </dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Lead</dt>
            <dd className="text-pond-ink">{nameOf(pond.createdByUsername)}</dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Who can join</dt>
            <dd className="text-pond-ink">{GENDER_PREFERENCE_LABEL[pond.genderPreference]}</dd>
          </div>
        </dl>
      </ClipReveal>

      {leftMessage ? (
        <p
          role="status"
          className="mt-8 border-l-2 border-lotus pl-4 text-pond-ink"
          data-testid="left-outcome"
        >
          {leftMessage}
        </p>
      ) : null}

      <Tabs defaultValue="overview" className="mt-10">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="chat">Pond chat</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
            <div className="grid gap-12">
              <section aria-labelledby="unit-heading">
                <h2 id="unit-heading" className="font-display text-display-sm">
                  Unit
                </h2>
                {pond.listing ? (
                  <div className="mt-5 max-w-md">
                    <ListingCard
                      listing={{ ...pond.listing, cityName: pond.listing.city.name }}
                      priority
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4">
                    <p className="text-muted">No unit chosen yet.</p>
                    {acceptedCandidates.length > 0 ? (
                      <Button variant="secondary" onClick={rank} className="justify-self-start">
                        Rank listings for this pond
                      </Button>
                    ) : (
                      <p className="text-caption text-muted">
                        Set your preferences to rank listings for this pond.
                      </p>
                    )}
                  </div>
                )}
                {ranking ? <RankingList ranking={ranking} pond={pond} canChoose={lead} /> : null}
              </section>

              <section aria-labelledby="members-heading">
                <h2 id="members-heading" className="font-display text-display-sm">
                  Members
                </h2>
                <ul className="mt-5 divide-y divide-border border-y border-border">
                  {pond.members
                    .filter(
                      (m) =>
                        m.status !== "declined" &&
                        (m.status !== "left" || m.username === session?.userId),
                    )
                    .map((m) => (
                      <MemberRow
                        key={m.username}
                        member={m}
                        pond={pond}
                        isViewer={session?.userId === m.username}
                        viewerIsLead={lead}
                        acceptedCandidates={acceptedCandidates}
                        listing={listing}
                        shareCents={
                          m.status === "accepted" && shares
                            ? shares[accepted.findIndex((a) => a.username === m.username)]
                            : undefined
                        }
                        sessionPreferences={preferences}
                        session={session}
                        onDecide={(decision) => {
                          localPonds.decide(pond.id, m.username, decision);
                          toast({
                            title:
                              decision === "accepted"
                                ? `${nameOf(m.username)} accepted`
                                : `${nameOf(m.username)} declined`,
                            variant: "success",
                          });
                        }}
                      />
                    ))}
                </ul>
              </section>

              <section aria-labelledby="group-heading">
                <h2 id="group-heading" className="font-display text-display-sm">
                  Group compatibility
                </h2>
                {group ? (
                  <div className="mt-5">
                    <ScoreValue score={group.score} label="Group" size="lg" />
                    <ScoreBreakdownList breakdown={group.breakdown} className="mt-3" />
                  </div>
                ) : (
                  <p className="mt-3 text-muted">
                    The group score appears once two accepted members have preferences.
                  </p>
                )}
              </section>
            </div>

            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-sm border border-border bg-white p-5">
                <h2 className="font-display text-display-sm">Actions</h2>
                <div className="mt-4 grid gap-3">
                  {!session ? (
                    <Link
                      href={`/login?next=${encodeURIComponent(`/ponds/${pond.id}`)}&role=tenant`}
                      className={buttonClassName("primary", "md")}
                    >
                      Sign in to apply
                    </Link>
                  ) : null}

                  {session && !viewer && !me && pond.status === "forming" ? (
                    <Link href="/ponds/preferences" className={buttonClassName("primary", "md")}>
                      Set preferences to apply
                    </Link>
                  ) : null}

                  {applyFit?.ok ? (
                    <>
                      <p className="text-sm text-muted">
                        Your fit with this group: {applyFit.score} of 100.
                      </p>
                      <Button
                        data-testid="apply-button"
                        onClick={() => {
                          demo.setPondMembership(pond.id, "applied");
                          toast({ title: `Applied to ${pond.name}`, variant: "success" });
                        }}
                      >
                        Apply to join
                      </Button>
                    </>
                  ) : null}
                  {applyFit && !applyFit.ok ? (
                    <ul
                      className="grid gap-1 text-sm text-lotus-deep"
                      aria-label="Why you cannot apply"
                    >
                      {applyFit.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  ) : null}

                  {viewer?.status === "applied" ? (
                    <p className="text-sm text-muted">Applied. The lead decides next.</p>
                  ) : null}
                  {viewer?.status === "invited" ? (
                    <Button
                      onClick={() => {
                        demo.setPondMembership(pond.id, "accepted");
                        toast({ title: `You joined ${pond.name}`, variant: "success" });
                      }}
                    >
                      Accept invite
                    </Button>
                  ) : null}
                  {viewer?.status === "left" ? (
                    <p className="text-sm text-muted">You left this pond.</p>
                  ) : null}

                  {lead && pond.status === "forming" ? (
                    <>
                      <Button onClick={lockPond} disabled={!lock.ok} data-testid="lock-button">
                        Lock the pond
                      </Button>
                      {!lock.ok ? (
                        <ul
                          className="grid gap-1 text-caption text-muted"
                          aria-label="Why the pond cannot lock yet"
                        >
                          {explainReasons(lock.reasons, {
                            pondGenderPreference: pond.genderPreference,
                          }).map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-caption text-muted">
                          Locking fixes membership and declines pending applications.
                        </p>
                      )}
                    </>
                  ) : null}

                  {lead && pond.status === "locked" ? (
                    pond.listing ? (
                      <Button onClick={requestToBook} data-testid="request-book-button">
                        Request to book
                      </Button>
                    ) : (
                      <p className="text-sm text-muted">
                        Pick a unit from the ranking to request a booking.
                      </p>
                    )
                  ) : null}

                  {pond.status === "reserved" && bookHref && viewer?.status === "accepted" ? (
                    <Link href={bookHref} className={buttonClassName("primary", "md")}>
                      Continue to booking
                    </Link>
                  ) : null}

                  {viewer?.status === "accepted" && pond.status !== "dissolved" ? (
                    <Button variant="ghost" onClick={leave} data-testid="leave-button">
                      Leave the pond
                    </Button>
                  ) : null}
                </div>
              </div>
              <p className="mt-4 text-caption text-muted">
                Members&apos; lifestyle answers are never shown; only the match explanation.
              </p>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="chat">
          {session ? (
            <PondChat pond={pond} session={session} canPost={viewer?.status === "accepted"} />
          ) : (
            <p className="text-sm text-muted">Sign in to see the pond chat.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MemberRow({
  member,
  pond,
  isViewer,
  viewerIsLead,
  acceptedCandidates,
  listing,
  shareCents,
  session,
  sessionPreferences,
  onDecide,
}: {
  member: PondMember;
  pond: PondRecord;
  isViewer: boolean;
  viewerIsLead: boolean;
  acceptedCandidates: MatchCandidate[];
  listing: MatchListing | null;
  shareCents: number | undefined;
  session: DemoSession | null;
  sessionPreferences: BodyProps["preferences"];
  onDecide: (decision: "accepted" | "declined") => void;
}) {
  const person = describePerson(
    member.username,
    session && isViewer ? { fullName: session.fullName } : undefined,
  );
  const candidate =
    session && isViewer
      ? sessionCandidate(session, sessionPreferences)
      : seedCandidate(member.username);
  const pending = member.status === "applied" || member.status === "invited";
  const fit =
    pending && candidate && !acceptedCandidates.some((c) => c.userId === candidate.userId)
      ? (() => {
          const trial = [...acceptedCandidates, candidate];
          const options = { plannedSize: pond.targetSize };
          return checkHardConstraints(trial, listing, options).ok
            ? scoreGroup(trial, listing, options).score
            : null;
        })()
      : null;

  return (
    <li className="flex flex-wrap items-center gap-4 py-4" data-testid="member-row">
      <Avatar name={person.fullName} />
      <div className="min-w-0 flex-1">
        <p className="text-pond-ink">
          {isViewer ? `${person.fullName} (you)` : person.shortName}
          {member.role === "lead" ? (
            <Tag tone="green" className="ml-2 align-middle">
              Lead
            </Tag>
          ) : null}
        </p>
        <p className="text-caption text-muted">
          {[person.companyLine, person.university].filter(Boolean).join(", ") || "No details yet"}
        </p>
        {member.status === "accepted" && person.introduction ? (
          <p className="mt-1 max-w-xl text-sm text-muted">&ldquo;{person.introduction}&rdquo;</p>
        ) : null}
      </div>
      <div className="text-right text-sm">
        <p className="text-pond-ink">{MEMBERSHIP_LABEL[member.status]}</p>
        {typeof shareCents === "number" ? (
          <p className="text-caption text-muted">{formatCents(shareCents)}/mo share</p>
        ) : null}
        {fit !== null ? <p className="text-caption text-muted">Fit {fit} of 100</p> : null}
      </div>
      {viewerIsLead && member.status === "applied" && pond.status === "forming" ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => onDecide("accepted")}>
            Accept
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onDecide("declined")}>
            Decline
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function RankingList({
  ranking,
  pond,
  canChoose,
}: {
  ranking: ListingRanking;
  pond: PondRecord;
  canChoose: boolean;
}) {
  const { toast } = useToast();
  const top = ranking.ranked.slice(0, 5);
  return (
    <div className="mt-6" data-testid="ranking">
      <h3 className="text-sm font-medium text-pond-ink">
        Top {top.length} of {ranking.ranked.length} units that fit, {ranking.excluded.length}{" "}
        excluded
      </h3>
      {top.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          No group-friendly unit in {pond.cityName} passes the hard limits for this group yet.
        </p>
      ) : null}
      <ol className="mt-3 grid gap-4">
        {top.map((r) => {
          const view = getListing(r.listing.id);
          const share = r.shares[Object.keys(r.shares)[0] ?? ""] ?? 0;
          return (
            <li key={r.listing.id} className="rounded-sm border border-border bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-display text-[1.125rem] text-pond-ink">
                    <Link
                      href={`/listings/${r.listing.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {view?.title ?? r.listing.id}
                    </Link>
                  </p>
                  <p className="text-caption text-muted">
                    {view ? `${view.neighborhood}, ` : ""}
                    {r.listing.bedrooms} bed, {formatCents(r.listing.priceCents)}/mo, about{" "}
                    {formatCents(share)} each
                  </p>
                </div>
                <ScoreValue score={r.score} label="Fit" size="sm" />
              </div>
              <ScoreBreakdownList breakdown={r.breakdown} className="mt-3" />
              {canChoose ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  onClick={() => {
                    localPonds.setListing(pond.id, r.listing.id);
                    toast({ title: "Unit chosen", description: view?.title, variant: "success" });
                  }}
                >
                  Choose this unit
                </Button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
