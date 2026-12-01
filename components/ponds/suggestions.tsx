"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ClipReveal } from "@/components/motion";
import { Avatar, Button, EmptyState, Modal, RadioGroup, Tag, useToast } from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { getCity } from "@/lib/demo/data";
import { formatDateRange } from "@/lib/format";
import {
  checkHardConstraints,
  compareCandidates,
  computeShares,
  scoreGroup,
  scorePair,
  suggestMembers,
  type MatchCandidate,
  type ScoreBreakdown,
} from "@/lib/matching";
import { demo, useDemoStore, type DemoSession } from "@/lib/demo/store";
import {
  candidatesInCity,
  describePerson,
  sessionCandidate,
  toMatchListing,
  type PersonSummary,
} from "@/lib/ponds/adapters";
import { explainReasons } from "@/lib/ponds/explain";
import { localPonds, useLocalPonds } from "@/lib/ponds/local-ponds";
import {
  acceptedMembers,
  allPondRecords,
  effectivePond,
  isLead,
  memberCandidates,
  memberOf,
  type PondRecord,
} from "@/lib/ponds/ponds";
import { STAGGER } from "@/lib/motion/constants";
import { MEMBERSHIP_LABEL } from "./pond-card";
import { ScoreBreakdownList, ScoreValue } from "./score-breakdown";

const SUGGESTED_GROUP_SIZE = 3;

type PersonMatch = {
  person: PersonSummary;
  candidate: MatchCandidate;
  score: number;
  breakdown: ScoreBreakdown;
};

type PondFit =
  | { pond: PondRecord; kind: "member"; status: string }
  | { pond: PondRecord; kind: "fits"; score: number; breakdown: ScoreBreakdown }
  | { pond: PondRecord; kind: "incompatible"; reasons: string[] };

/** POND-02: people and ponds that fit the signed-in user, with explained scores. */
export function Suggestions({ session }: { session: DemoSession }) {
  const { preferences, pondMemberships } = useDemoStore();
  const local = useLocalPonds();
  const { toast } = useToast();
  const [inviting, setInviting] = useState<PersonSummary | null>(null);

  const me = useMemo(() => sessionCandidate(session, preferences), [session, preferences]);

  const ponds = useMemo(
    () =>
      allPondRecords(local).map((p) =>
        effectivePond(p, { local, session, memberships: pondMemberships }),
      ),
    [local, session, pondMemberships],
  );

  const people = useMemo<PersonMatch[]>(() => {
    if (!me) return [];
    return candidatesInCity(me.cityId, session.userId)
      .filter((c) => checkHardConstraints([me, c], null).ok)
      .map((c) => {
        const { score, breakdown } = scorePair(me, c);
        return { person: describePerson(c.userId), candidate: c, score, breakdown };
      })
      .sort((a, b) => b.score - a.score || compareCandidates(a.candidate, b.candidate));
  }, [me, session.userId]);

  const pondFits = useMemo<PondFit[]>(() => {
    if (!me) return [];
    return ponds
      .filter((p) => p.citySlug === me.cityId && p.status === "forming")
      .map((pond) => {
        const mine = memberOf(pond, session.userId);
        if (mine && mine.status !== "declined") {
          return {
            pond,
            kind: "member",
            status: isLead(pond, session.userId)
              ? "You lead this pond"
              : MEMBERSHIP_LABEL[mine.status],
          };
        }
        const members = memberCandidates(acceptedMembers(pond), session, preferences);
        const listing = pond.listing ? toMatchListing(pond.listing) : null;
        const trial = [...members, me];
        const options = { plannedSize: pond.targetSize };
        const hard = checkHardConstraints(trial, listing, options);
        if (!hard.ok) {
          const shares = listing
            ? computeShares(
                listing.priceCents,
                trial.map((m) => m.userId),
                pond.targetSize,
              )
            : null;
          return {
            pond,
            kind: "incompatible",
            reasons: explainReasons(hard.reasons, {
              viewerId: me.userId,
              viewerBudget: { minCents: me.budgetMinCents, maxCents: me.budgetMaxCents },
              viewerShareCents: shares?.[me.userId],
              pondGenderPreference: pond.genderPreference,
              listingGenderRestriction: listing?.genderRestriction,
            }),
          };
        }
        const { score, breakdown } = scoreGroup(trial, listing, options);
        return { pond, kind: "fits", score, breakdown };
      });
  }, [me, ponds, session, preferences]);

  const proposal = useMemo(() => {
    if (!me) return null;
    return suggestMembers({
      pond: {
        id: "suggested",
        cityId: me.cityId,
        genderPreference: me.genderPreference,
        targetSize: SUGGESTED_GROUP_SIZE,
      },
      seedMembers: [me],
      candidates: candidatesInCity(me.cityId, session.userId),
      listing: null,
    });
  }, [me, session.userId]);

  if (!me) {
    return (
      <EmptyState
        eyebrow="No preferences yet"
        title="Tell us your dates, budget, and office first."
        body="Suggestions are built from your matching preferences. It takes about two minutes."
        action={
          <Link href="/ponds/preferences" className={buttonClassName("primary", "md")}>
            Set your preferences
          </Link>
        }
      />
    );
  }

  const myLedPonds = ponds.filter((p) => isLead(p, session.userId) && p.status === "forming");
  const cityName = getCity(me.cityId)?.name ?? me.cityId;

  const apply = (pond: PondRecord) => {
    demo.setPondMembership(pond.id, "applied");
    toast({
      title: `Applied to ${pond.name}`,
      description: "The lead sees your match score and introduction, not your answers.",
      variant: "success",
    });
  };

  return (
    <div className="grid gap-16">
      <p className="text-sm text-muted">
        Matching in {cityName} for {formatDateRange(me.checkIn, me.checkOut)}, with{" "}
        {me.dateFlexDays} flex days.{" "}
        <Link
          href="/ponds/preferences"
          className="text-water-iris underline-offset-4 hover:underline"
        >
          Change preferences
        </Link>
      </p>

      <section aria-labelledby="people-heading">
        <p className="eyebrow">People</p>
        <h2 id="people-heading" className="mt-2 font-display text-display-md">
          People you could pond with
        </h2>
        {people.length < 3 ? (
          <p className="mt-3 max-w-xl text-muted">
            Not many people match yet. Widening your flex days or budget on the{" "}
            <Link
              href="/ponds/preferences"
              className="text-water-iris underline-offset-4 hover:underline"
            >
              preferences page
            </Link>{" "}
            brings more people in.
          </p>
        ) : null}
        {people.length === 0 ? (
          <EmptyState className="mt-8" title="No one in your city passes the hard limits yet." />
        ) : (
          <ul className="mt-8 grid gap-5 lg:grid-cols-2">
            {people.map((m, i) => (
              <li key={m.person.username}>
                <ClipReveal immediate delay={(i % 2) * STAGGER.cards} className="h-full">
                  <article
                    data-testid="suggestion-card"
                    className="flex h-full flex-col gap-5 rounded-sm border border-border bg-white p-5"
                  >
                    <div className="flex items-start gap-4">
                      <Avatar name={m.person.fullName} size="lg" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-display-sm">{m.person.shortName}</h3>
                        <p className="mt-0.5 text-sm text-muted">
                          {[m.person.companyLine, m.person.university].filter(Boolean).join(", ")}
                        </p>
                        {m.person.isInternVerified ? (
                          <Tag tone="green" className="mt-2">
                            Verified intern
                          </Tag>
                        ) : null}
                      </div>
                      <ScoreValue score={m.score} />
                    </div>
                    <ScoreBreakdownList breakdown={m.breakdown} />
                    {m.person.introduction ? (
                      <p className="text-sm leading-relaxed text-pond-ink">
                        &ldquo;{m.person.introduction}&rdquo;
                      </p>
                    ) : null}
                    <div className="mt-auto">
                      <Button variant="secondary" size="sm" onClick={() => setInviting(m.person)}>
                        Invite to a pond
                      </Button>
                    </div>
                  </article>
                </ClipReveal>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ponds-heading">
        <p className="eyebrow">Ponds</p>
        <h2 id="ponds-heading" className="mt-2 font-display text-display-md">
          Ponds that fit you
        </h2>
        {pondFits.length === 0 ? (
          <EmptyState
            className="mt-8"
            title={`No pond is forming in ${cityName} yet.`}
            action={
              <Link href="/ponds/new" className={buttonClassName("primary", "md")}>
                Start one
              </Link>
            }
          />
        ) : (
          <ul className="mt-8 grid gap-5 lg:grid-cols-2">
            {pondFits.map((fit, i) => (
              <li key={fit.pond.id}>
                <ClipReveal immediate delay={(i % 2) * STAGGER.cards} className="h-full">
                  <PondFitCard fit={fit} onApply={apply} />
                </ClipReveal>
              </li>
            ))}
          </ul>
        )}
      </section>

      {proposal ? (
        <section aria-labelledby="group-heading">
          <p className="eyebrow">Suggested group</p>
          <h2 id="group-heading" className="mt-2 font-display text-display-md">
            A group of {SUGGESTED_GROUP_SIZE} built around you
          </h2>
          <p className="mt-3 max-w-xl text-muted">
            Greedy, one person at a time: each pick is whoever raises the group score most while
            every hard limit still holds.
          </p>
          <div className="mt-8 grid gap-8 rounded-sm border border-border bg-white p-5 md:grid-cols-[18rem_1fr]">
            <div>
              <ul className="grid gap-3">
                {proposal.members.map((member, i) => {
                  const person =
                    member.userId === session.userId
                      ? { fullName: session.fullName, shortName: "You" }
                      : describePerson(member.userId);
                  const step = proposal.added.find((a) => a.userId === member.userId);
                  return (
                    <li key={member.userId} className="flex items-center gap-3">
                      <Avatar name={person.fullName} />
                      <span className="text-pond-ink">{person.shortName}</span>
                      {step ? (
                        <span className="ml-auto text-caption text-muted">
                          step {i}, group {step.groupScoreAfter}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {!proposal.isComplete ? (
                <p className="mt-4 text-caption text-muted">
                  Not enough compatible people for a group of {SUGGESTED_GROUP_SIZE} yet.
                </p>
              ) : null}
            </div>
            <div>
              <ScoreValue score={proposal.score} label="Group" size="lg" />
              <ScoreBreakdownList breakdown={proposal.breakdown} className="mt-3" />
            </div>
          </div>
        </section>
      ) : null}

      <p className="border-t border-border pt-6 text-caption text-muted">
        Members&apos; lifestyle answers are never shown; only the match explanation.
      </p>

      <Modal
        open={inviting !== null}
        onOpenChange={(open) => {
          if (!open) setInviting(null);
        }}
        title={inviting ? `Invite ${inviting.shortName}` : "Invite"}
        description="They get the pond's match score and your introduction, not your answers."
      >
        {inviting ? (
          <InvitePicker
            ponds={myLedPonds}
            onInvite={(pond) => {
              localPonds.invite(pond.id, inviting.username);
              toast({
                title: `Invited ${inviting.shortName} to ${pond.name}`,
                variant: "success",
              });
              setInviting(null);
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function PondFitCard({ fit, onApply }: { fit: PondFit; onApply: (pond: PondRecord) => void }) {
  const { pond } = fit;
  const accepted = acceptedMembers(pond).length;
  return (
    <article
      data-testid="pond-fit-card"
      className="flex h-full flex-col gap-4 rounded-sm border border-border bg-white p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-display-sm">
            <Link
              href={`/ponds/${pond.id}`}
              className="rounded-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-pad"
            >
              {pond.name}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-muted">
            {formatDateRange(pond.checkIn, pond.checkOut)}, {accepted} of {pond.targetSize} accepted
            {pond.listing ? `, ${pond.listing.title}` : ""}
          </p>
        </div>
        {fit.kind === "fits" ? <ScoreValue score={fit.score} label="Fit" /> : null}
      </div>
      {fit.kind === "fits" ? <ScoreBreakdownList breakdown={fit.breakdown} /> : null}
      {fit.kind === "incompatible" ? (
        <ul className="grid gap-1 text-sm text-lotus-deep" aria-label="Why this pond does not fit">
          {fit.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ) : null}
      <div className="mt-auto flex items-center gap-3">
        {fit.kind === "fits" ? (
          <Button size="sm" onClick={() => onApply(pond)} data-testid="apply-button">
            Apply to join
          </Button>
        ) : null}
        {fit.kind === "member" ? <Tag tone="green">{fit.status}</Tag> : null}
        <Link
          href={`/ponds/${pond.id}`}
          className="text-[15px] text-water-iris underline-offset-4 hover:underline"
          aria-label={`View ${pond.name}`}
        >
          View pond
        </Link>
      </div>
    </article>
  );
}

function InvitePicker({
  ponds,
  onInvite,
}: {
  ponds: PondRecord[];
  onInvite: (pond: PondRecord) => void;
}) {
  const [pondId, setPondId] = useState(ponds[0]?.id ?? "");
  if (ponds.length === 0) {
    return (
      <div className="grid gap-4">
        <p className="text-sm text-muted">You do not lead a forming pond yet.</p>
        <Link href="/ponds/new" className={buttonClassName("primary", "md", "justify-self-start")}>
          Start a pond
        </Link>
      </div>
    );
  }
  const chosen = ponds.find((p) => p.id === pondId);
  return (
    <div className="grid gap-5">
      <RadioGroup
        aria-label="Pond"
        value={pondId}
        onValueChange={setPondId}
        options={ponds.map((p) => ({
          value: p.id,
          label: p.name,
          description: `${acceptedMembers(p).length} of ${p.targetSize} accepted`,
        }))}
      />
      <Button
        onClick={() => chosen && onInvite(chosen)}
        disabled={!chosen}
        className="justify-self-end"
      >
        Send invite
      </Button>
    </div>
  );
}
