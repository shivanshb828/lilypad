"use client";

import { useMemo, useState } from "react";
import { ClipReveal } from "@/components/motion";
import { EmptyState, Field, Select } from "@/components/ui";
import { launchCities } from "@/lib/demo/data";
import { useDemoHydrated, useDemoStore } from "@/lib/demo/store";
import type { PondStatus } from "@/lib/matching";
import { useLocalPonds } from "@/lib/ponds/local-ponds";
import {
  POND_STATUS_LABEL,
  allPondRecords,
  effectivePond,
  isLead,
  isUsersPond,
  memberOf,
  type PondRecord,
} from "@/lib/ponds/ponds";
import { STAGGER } from "@/lib/motion/constants";
import { PondCard } from "./pond-card";

const ALL = "all";
const STATUSES: PondStatus[] = ["forming", "locked", "reserved", "booked", "dissolved"];

/** Every pond (seed plus created here) with the user's own ponds first. */
export function PondsList() {
  const hydrated = useDemoHydrated();
  const { session, pondMemberships } = useDemoStore();
  const local = useLocalPonds();
  const [city, setCity] = useState(ALL);
  const [status, setStatus] = useState(ALL);

  const ponds = useMemo(
    () =>
      allPondRecords(local).map((p) =>
        effectivePond(p, { local, session, memberships: pondMemberships }),
      ),
    [local, session, pondMemberships],
  );

  const filtered = ponds.filter(
    (p) => (city === ALL || p.citySlug === city) && (status === ALL || p.status === status),
  );
  const mine = session ? filtered.filter((p) => isUsersPond(p, session.userId)) : [];
  const others = session ? filtered.filter((p) => !isUsersPond(p, session.userId)) : filtered;

  const cityOptions = [
    { value: ALL, label: "All cities" },
    ...launchCities().map((c) => ({ value: c.slug, label: c.name })),
  ];
  const statusOptions = [
    { value: ALL, label: "Any status" },
    ...STATUSES.map((s) => ({ value: s, label: POND_STATUS_LABEL[s] })),
  ];

  return (
    <section aria-labelledby="ponds-list-heading" className="container-site py-16 md:py-20">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Open ponds</p>
          <h2 id="ponds-list-heading" className="mt-2 font-display text-display-md">
            Ponds forming now
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 md:w-[26rem]">
          <Field label="City">
            {(control) => (
              <Select {...control} options={cityOptions} value={city} onValueChange={setCity} />
            )}
          </Field>
          <Field label="Status">
            {(control) => (
              <Select
                {...control}
                options={statusOptions}
                value={status}
                onValueChange={setStatus}
              />
            )}
          </Field>
        </div>
      </div>

      <div className="mt-10 min-h-[20rem]" aria-busy={!hydrated}>
        {hydrated && session && mine.length > 0 ? (
          <PondGrid
            title="Your ponds"
            ponds={mine}
            viewerId={session.userId}
            testId="your-ponds"
            className="mb-14"
          />
        ) : null}
        {hydrated && others.length > 0 ? (
          <PondGrid
            title={session && mine.length > 0 ? "Other ponds" : undefined}
            ponds={others}
            viewerId={session?.userId ?? null}
            testId="all-ponds"
          />
        ) : null}
        {hydrated && filtered.length === 0 ? (
          <EmptyState
            title="No ponds match those filters."
            body="Try another city or status, or start a pond for your own dates."
          />
        ) : null}
      </div>
    </section>
  );
}

function PondGrid({
  title,
  ponds,
  viewerId,
  testId,
  className,
}: {
  title?: string;
  ponds: PondRecord[];
  viewerId: string | null;
  testId: string;
  className?: string;
}) {
  return (
    <div className={className} data-testid={testId}>
      {title ? <h3 className="mb-5 font-display text-display-sm">{title}</h3> : null}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ponds.map((p, i) => {
          const me = viewerId ? memberOf(p, viewerId) : undefined;
          return (
            <li key={p.id}>
              <ClipReveal immediate delay={(i % 3) * STAGGER.cards} className="h-full">
                <PondCard
                  pond={p}
                  viewerStatus={me?.status}
                  viewerIsLead={viewerId ? isLead(p, viewerId) : false}
                />
              </ClipReveal>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
