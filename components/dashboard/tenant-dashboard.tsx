"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RequireSession } from "@/components/demo/require-session";
import { ListingCard } from "@/components/listings/listing-card";
import { Card, CardBody, CardTitle, EmptyState, Tag } from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { allPonds, getListing } from "@/lib/demo/data";
import { useDemoStore, type DemoSession } from "@/lib/demo/store";
import { BookingItem } from "./booking-item";
import { RentSchedule } from "./rent-schedule";
import { VerificationCard } from "./verification-card";

export function TenantDashboard() {
  return (
    <RequireSession roles={["tenant"]} next="/dashboard">
      {(session) => <TenantDashboardBody session={session} />}
    </RequireSession>
  );
}

const POND_STATUS_LABEL = { applied: "Applied", accepted: "Member", left: "Left" } as const;

function TenantDashboardBody({ session }: { session: DemoSession }) {
  const { bookings, savedSlugs, createdListings, pondMemberships } = useDemoStore();

  const ordered = useMemo(() => [...bookings].reverse(), [bookings]);
  const listingFor = (slug: string) => getListing(slug, createdListings);
  const titles = new Map(
    ordered.map((b) => [b.listingSlug, listingFor(b.listingSlug)?.title ?? b.listingSlug]),
  );
  const scheduled = ordered.filter((b) => b.status === "confirmed" || b.status === "active");
  const saved = savedSlugs
    .map((s) => listingFor(s))
    .filter((l): l is NonNullable<typeof l> => Boolean(l));
  const ponds = allPonds();
  const memberships = pondMemberships
    .filter((m) => m.status !== "left")
    .map((m) => ({ membership: m, pond: ponds.find((p) => p.id === m.pondId) }))
    .filter((x) => x.pond);
  const needsConfirm = ordered.find((b) => b.status === "confirmed");
  const firstName = session.fullName.split(" ")[0] ?? session.fullName;

  return (
    <div className="grid gap-16 [&>*]:min-w-0">
      <div>
        <p className="eyebrow">Your dashboard</p>
        <h1 className="mt-2 font-display text-display-lg">
          {needsConfirm ? `Moved in, ${firstName}? Confirm below.` : `Hello, ${firstName}.`}
        </h1>
        {needsConfirm ? (
          <p className="mt-3 max-w-xl text-muted">
            Your deposit and first month are held by Lilypad. Confirm move-in to release them to
            your host, or they release on their own 48 hours after check-in.
          </p>
        ) : null}
      </div>

      <section aria-labelledby="bookings-heading">
        <h2 id="bookings-heading" className="font-display text-display-md">
          Your bookings
        </h2>
        {ordered.length === 0 ? (
          <EmptyState
            className="mt-6"
            eyebrow="No bookings"
            title="You have not requested a place yet."
            body="Find a verified sublet near your office. Nothing is charged until the host accepts."
            action={
              <Link href="/search" className={buttonClassName("primary")}>
                Find housing
              </Link>
            }
          />
        ) : (
          <div className="mt-6 border-b border-border">
            {ordered.map((b) => (
              <BookingItem key={b.id} booking={b} listing={listingFor(b.listingSlug)} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="rent-heading">
        <h2 id="rent-heading" className="font-display text-display-md">
          Rent schedule
        </h2>
        <p className="mt-2 max-w-xl text-muted">
          Later months are charged to your saved card 3 days before each period and released to the
          host on the period start.
        </p>
        {scheduled.length === 0 ? (
          <EmptyState
            className="mt-6"
            title="No rent scheduled."
            body="The schedule appears once a booking is paid."
          />
        ) : (
          <div className="mt-6">
            <RentSchedule bookings={scheduled} titles={titles} />
          </div>
        )}
      </section>

      <section aria-labelledby="saved-heading">
        <h2 id="saved-heading" className="font-display text-display-md">
          Saved listings
        </h2>
        {saved.length === 0 ? (
          <EmptyState
            className="mt-6"
            title="Nothing saved yet."
            body="Save places from search to compare them here."
            action={
              <Link href="/search" className={buttonClassName("secondary")}>
                Browse listings
              </Link>
            }
          />
        ) : (
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((l, i) => (
              <ListingCard key={l.slug} listing={{ ...l, cityName: l.city.name }} index={i} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <VerificationCard session={session} />
        <Card>
          <CardBody>
            <CardTitle>Your pond</CardTitle>
            {memberships.length === 0 ? (
              <>
                <p className="mt-3 text-sm text-muted">
                  A pond is a group of interns booking a multi-bedroom place together and splitting
                  the rent. You are not in one yet.
                </p>
                <Link href="/ponds" className={buttonClassName("secondary", "sm", "mt-4")}>
                  Browse ponds
                </Link>
              </>
            ) : (
              <ul className="mt-4 divide-y divide-border text-sm">
                {memberships.map(({ membership, pond }) => (
                  <li
                    key={membership.pondId}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div>
                      <Link
                        href="/ponds"
                        className="text-pond-ink underline-offset-4 hover:underline"
                      >
                        {pond?.name}
                      </Link>
                      <p className="text-caption text-muted">
                        {pond?.city?.name}. {pond?.members.length} of {pond?.targetSize} members.
                      </p>
                    </div>
                    <Tag tone={membership.status === "accepted" ? "green" : "neutral"}>
                      {POND_STATUS_LABEL[membership.status]}
                    </Tag>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
