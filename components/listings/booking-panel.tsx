"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useState } from "react";
import { format } from "date-fns";
import { buttonClassName, Button } from "@/components/ui/button";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import { MoneyBreakdown } from "@/components/ui/money-breakdown";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import type { ListingView } from "@/lib/demo/data";
import { demo, useDemoStore, type DemoSession } from "@/lib/demo/store";
import { formatCents } from "@/lib/format";
import { estimateBooking, estimateLines, stipendForSession } from "./listing-estimate";

function toDate(iso: string) {
  return new Date(`${iso}T00:00:00`);
}

/**
 * Sticky estimate: dates, first month, deposit, 6% fee, stipend if the
 * signed-in intern has one, and the three actions.
 */
export function BookingPanel({
  listing,
  session,
}: {
  listing: ListingView;
  session: DemoSession | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { savedSlugs } = useDemoStore();
  const saved = savedSlugs.includes(listing.slug);

  const [range, setRange] = useState<DateRange | undefined>({
    from: toDate(listing.availableFrom),
    to: toDate(listing.availableTo),
  });

  const stipend = stipendForSession(session);
  const estimate = estimateBooking(listing, stipend);

  const from = range?.from ? format(range.from, "yyyy-MM-dd") : listing.availableFrom;
  const to = range?.to ? format(range.to, "yyyy-MM-dd") : listing.availableTo;
  const bookHref = `/listings/${listing.slug}/book?from=${from}&to=${to}`;
  const loginNext = `/login?next=${encodeURIComponent(`/listings/${listing.slug}`)}`;

  function toggleSave() {
    if (!session) {
      router.push(loginNext as Route);
      return;
    }
    demo.toggleSaved(listing.slug);
    toast({
      title: saved ? "Removed from saved" : "Saved",
      description: saved ? listing.title : "Find it again under Saved.",
    });
  }

  return (
    <aside
      className="rounded-md border border-border bg-white p-6"
      aria-labelledby="booking-panel-heading"
      data-testid="booking-panel"
    >
      <div className="flex items-baseline justify-between gap-4">
        <p id="booking-panel-heading" className="text-[1.5rem] font-medium text-pond-ink">
          {formatCents(listing.priceCents)}
          <span className="text-base font-normal text-muted"> per month</span>
        </p>
        {listing.originalPriceCents && listing.discount ? (
          <p className="text-caption text-muted">
            <s>{formatCents(listing.originalPriceCents)}</s>{" "}
            <span className="text-lotus-deep">{listing.discount}% less</span>
          </p>
        ) : null}
      </div>

      <label htmlFor="booking-dates" className="mt-5 block text-sm font-medium text-pond-ink">
        Dates
      </label>
      <DateRangePicker
        id="booking-dates"
        className="mt-1.5"
        value={range}
        onChange={setRange}
        min={toDate(listing.availableFrom)}
        max={toDate(listing.availableTo)}
        numberOfMonths={1}
      />
      <p className="mt-1.5 text-caption text-muted">
        Available {format(toDate(listing.availableFrom), "MMM d")} to{" "}
        {format(toDate(listing.availableTo), "MMM d, yyyy")}.
      </p>

      <MoneyBreakdown
        className="mt-5"
        lines={estimateLines(estimate)}
        total={estimate.dueTodayCents}
      />
      {stipend > 0 ? (
        <p className="mt-2 text-caption text-muted">
          Your employer stipend of {formatCents(stipend)} covers rent and the fee first.
        </p>
      ) : null}

      <div className="mt-6 grid gap-2">
        <Link href={bookHref as Route} className={buttonClassName("primary", "lg", "w-full")}>
          Request to book
        </Link>
        <Link
          href={`/inbox?listing=${listing.slug}` as Route}
          className={buttonClassName("secondary", "lg", "w-full")}
        >
          Message host
        </Link>
        <Button
          variant="ghost"
          size="md"
          onClick={toggleSave}
          aria-pressed={saved}
          className="w-full justify-between"
        >
          <span>{saved ? "Saved" : "Save"}</span>
          {saved ? (
            <Tag tone="pink" className="border-lotus-pink bg-lotus-pink text-pond-ink">
              In your list
            </Tag>
          ) : (
            <span className="text-caption text-muted">Keep for later</span>
          )}
        </Button>
      </div>

      <p className="mt-5 text-caption leading-relaxed text-muted">
        Your deposit and first month stay with Lilypad until you confirm you have moved in, or 48
        hours after check-in.
      </p>
    </aside>
  );
}
