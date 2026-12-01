"use client";

import {
  Button,
  Card,
  CardBody,
  CardTitle,
  EmptyState,
  MoneyBreakdown,
  Tag,
} from "@/components/ui";
import { formatCents, formatCentsExact } from "@/lib/format";
import type { PayoutLine, PayoutTotals } from "@/lib/host/payouts";
import type { HostListingRow } from "@/lib/host/dashboard";

const STATUS_LABEL: Record<PayoutLine["status"], string> = {
  awaiting_payment: "Awaiting tenant payment",
  held: "Held by Lilypad",
  scheduled: "Scheduled",
  paid: "Paid out",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function PayoutsTab({
  lines,
  totals,
  listings,
}: {
  lines: PayoutLine[];
  totals: PayoutTotals;
  listings: HostListingRow[];
}) {
  const titleBySlug = new Map(listings.map((l) => [l.slug, l.title]));
  const byBooking = new Map<string, PayoutLine[]>();
  for (const l of lines) byBooking.set(l.bookingId, [...(byBooking.get(l.bookingId) ?? []), l]);

  return (
    <div className="grid gap-10 md:grid-cols-12 [&>*]:min-w-0">
      <div className="overflow-x-auto md:col-span-7">
        {lines.length === 0 ? (
          <EmptyState
            eyebrow="No payouts yet"
            title="Nothing held or scheduled."
            body="Once you accept a request and the tenant pays, the deposit and first month show here as held, with the date they release to you."
          />
        ) : (
          <div className="grid gap-8 [&>*]:min-w-0">
            {[...byBooking.entries()].map(([bookingId, items]) => (
              <section
                key={bookingId}
                aria-label={titleBySlug.get(items[0]?.listingSlug ?? "") ?? "Booking"}
              >
                <h3 className="font-display text-display-sm">
                  {titleBySlug.get(items[0]?.listingSlug ?? "") ?? items[0]?.listingSlug}
                </h3>
                <table className="mt-3 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="eyebrow py-2 pr-4 font-medium">
                        Item
                      </th>
                      <th scope="col" className="eyebrow py-2 pr-4 font-medium">
                        Reaches you
                      </th>
                      <th scope="col" className="eyebrow py-2 pr-4 font-medium">
                        Status
                      </th>
                      <th scope="col" className="eyebrow py-2 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((l) => (
                      <tr key={`${l.kind}-${l.periodStart}`} className="border-b border-border">
                        <td className="py-2.5 pr-4 text-pond-ink">
                          {l.label}
                          <span className="block text-caption text-muted">
                            {l.kind === "deposit"
                              ? "Returned to the tenant after check-out"
                              : `${l.periodStart} to ${l.periodEnd}`}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-muted">{fmtDate(l.releaseAt)}</td>
                        <td className="py-2.5 pr-4">
                          <Tag tone={l.status === "paid" ? "green" : "neutral"}>
                            {STATUS_LABEL[l.status]}
                          </Tag>
                        </td>
                        <td className="py-2.5 text-right text-pond-ink tabular-nums">
                          {formatCentsExact(l.amountCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        )}
      </div>
      <div className="grid content-start gap-6 md:col-span-5">
        <Card>
          <CardBody>
            <CardTitle>Totals</CardTitle>
            <MoneyBreakdown
              className="mt-4"
              lines={[
                {
                  label: "Held by Lilypad",
                  cents: totals.heldCents,
                  note: "releases 48h after move-in",
                },
                { label: "Scheduled", cents: totals.scheduledCents, note: "later months" },
                { label: "Paid out", cents: totals.paidCents, muted: true },
              ]}
              total={totals.heldCents + totals.scheduledCents}
              totalLabel="Still to come"
            />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <CardTitle>Set up payouts with Stripe</CardTitle>
            <p className="mt-3 text-sm text-muted">
              Payouts are set up through Stripe once your first booking is accepted. Setup takes a
              few minutes: identity, a bank account, and tax details. Until it is done, money stays
              held and this page shows what is waiting (
              {formatCents(totals.heldCents + totals.scheduledCents)}).
            </p>
            <Button className="mt-5" disabled aria-describedby="stripe-note">
              Set up payouts with Stripe
            </Button>
            <p id="stripe-note" className="mt-2 text-caption text-muted">
              Available after your first accepted booking.
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
