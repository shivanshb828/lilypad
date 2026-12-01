"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RequireSession } from "@/components/demo/require-session";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { useDemoStore, type DemoSession } from "@/lib/demo/store";
import { formatCents } from "@/lib/format";
import { hostListings, hostRequests } from "@/lib/host/dashboard";
import { payoutLinesForBooking, payoutTotals } from "@/lib/host/payouts";
import { ListingsTab } from "./listings-tab";
import { PayoutsTab } from "./payouts-tab";
import { RequestsTab } from "./requests-tab";
import { StatsRow } from "./stats-row";

export function HostDashboard() {
  return (
    <RequireSession roles={["host"]} next="/host/dashboard">
      {(session) => <HostDashboardBody session={session} />}
    </RequireSession>
  );
}

function HostDashboardBody({ session }: { session: DemoSession }) {
  const { createdListings, bookings } = useDemoStore();

  const listings = useMemo(
    () => hostListings(session.userId, createdListings),
    [session.userId, createdListings],
  );
  const requests = useMemo(
    () => hostRequests(session.userId, listings, bookings),
    [session.userId, listings, bookings],
  );
  const { lines, totals } = useMemo(() => {
    // Client-only: this body renders after hydration, so the clock is safe here.
    const now = new Date();
    const slugs = new Set(listings.map((l) => l.slug));
    const all = bookings
      .filter((b) => slugs.has(b.listingSlug))
      .flatMap((b) => payoutLinesForBooking(b, now));
    return { lines: all, totals: payoutTotals(all) };
  }, [bookings, listings]);

  const pending = requests.filter((r) => r.status === "requested").length;
  const firstName = session.fullName.split(" ")[0] ?? session.fullName;

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Host dashboard</p>
          <h1 className="mt-2 font-display text-display-lg">
            {listings.length === 0 ? `Welcome, ${firstName}.` : `Your places, ${firstName}.`}
          </h1>
        </div>
        <Link href="/host/listings/new" className={buttonClassName("primary")}>
          List your place
        </Link>
      </div>

      <StatsRow
        stats={[
          {
            label: "Listings",
            value: String(listings.length),
            note: `${listings.filter((l) => l.status === "active").length} active`,
          },
          { label: "Requests", value: String(pending), note: "waiting on you" },
          {
            label: "Held",
            value: formatCents(totals.heldCents),
            note: "releases 48h after move-in",
          },
          { label: "Paid out", value: formatCents(totals.paidCents), note: "via Stripe" },
        ]}
      />

      <Tabs defaultValue="listings" className="mt-10">
        <TabsList aria-label="Dashboard sections">
          <TabsTrigger value="listings">Listings</TabsTrigger>
          <TabsTrigger value="requests">
            Requests
            {pending > 0 ? (
              <span className="ml-1.5 text-caption tabular-nums">{pending}</span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
        </TabsList>
        <TabsContent value="listings">
          <ListingsTab listings={listings} />
        </TabsContent>
        <TabsContent value="requests">
          <RequestsTab requests={requests} />
        </TabsContent>
        <TabsContent value="payouts">
          <PayoutsTab lines={lines} totals={totals} listings={listings} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
