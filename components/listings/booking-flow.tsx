"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Route } from "next";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RequireSession } from "@/components/demo/require-session";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClassName } from "@/components/ui/button";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MoneyBreakdown } from "@/components/ui/money-breakdown";
import { Stepper } from "@/components/ui/stepper";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { getListing, type ListingView } from "@/lib/demo/data";
import { demo, useDemoStore, type DemoSession } from "@/lib/demo/store";
import { formatCents, formatCentsExact, formatDateRange } from "@/lib/format";
import { unsplash } from "@/lib/images";
import { buildRentSchedule, totalRentCents } from "@/lib/payments/schedule";
import { cardSchema, formatCardNumber, formatExpiry, type CardInput } from "./checkout.schema";
import { estimateBooking, estimateLines, stipendForSession } from "./listing-estimate";

const STEPS = ["Review", "Payment", "Confirmation"];
const CHARGE_LEAD_DAYS = 3;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function toDate(iso: string) {
  return new Date(`${iso}T00:00:00`);
}

export function BookingFlow({ slug }: { slug: string }) {
  return (
    <RequireSession roles={["tenant"]} next={`/listings/${slug}/book`}>
      {(session) => <BookingFlowInner slug={slug} session={session} />}
    </RequireSession>
  );
}

function BookingFlowInner({ slug, session }: { slug: string; session: DemoSession }) {
  const params = useSearchParams();
  const { createdListings } = useDemoStore();
  const listing = useMemo(() => getListing(slug, createdListings), [slug, createdListings]);

  const fromParam = params.get("from");
  const toParam = params.get("to");
  const [range, setRange] = useState<DateRange | undefined>(() => {
    if (!listing) return undefined;
    const from = fromParam && ISO.test(fromParam) ? fromParam : listing.availableFrom;
    const to = toParam && ISO.test(toParam) ? toParam : listing.availableTo;
    return { from: toDate(from), to: toDate(to) };
  });
  const [step, setStep] = useState(0);
  const [bookingId, setBookingId] = useState<string | null>(null);

  if (!listing) {
    return (
      <div className="container-site py-24">
        <EmptyState
          eyebrow="Not found"
          title="This listing is not here."
          action={
            <Link href="/search" className={buttonClassName("primary", "md")}>
              Browse listings
            </Link>
          }
        />
      </div>
    );
  }

  const checkIn = range?.from ? format(range.from, "yyyy-MM-dd") : listing.availableFrom;
  const checkOut = range?.to ? format(range.to, "yyyy-MM-dd") : listing.availableTo;
  const datesValid = checkIn < checkOut;

  return (
    <div className="container-site py-10 md:py-14">
      <Link
        href={`/listings/${listing.slug}`}
        className="text-sm text-water-iris underline-offset-4 hover:underline"
      >
        Back to listing
      </Link>
      <h1 className="mt-4 font-display text-display-md">
        {step === 2 ? "Request sent and payment held." : "Request to book"}
      </h1>
      <Stepper steps={STEPS} current={step} className="mt-6" />

      <div className="mt-10">
        {step === 0 ? (
          <ReviewStep
            listing={listing}
            session={session}
            range={range}
            onRange={setRange}
            datesValid={datesValid}
            onNext={() => setStep(1)}
          />
        ) : null}
        {step === 1 ? (
          <PaymentStep
            listing={listing}
            session={session}
            checkIn={checkIn}
            checkOut={checkOut}
            onBack={() => setStep(0)}
            onPaid={(id) => {
              setBookingId(id);
              setStep(2);
            }}
          />
        ) : null}
        {step === 2 && bookingId ? (
          <ConfirmationStep
            listing={listing}
            bookingId={bookingId}
            checkIn={checkIn}
            checkOut={checkOut}
          />
        ) : null}
      </div>
    </div>
  );
}

function ListingSummary({ listing }: { listing: ListingView }) {
  const cover = listing.photos[0];
  return (
    <div className="flex gap-4">
      {cover ? (
        <div className="relative aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-sm bg-moss-100">
          <Image
            src={unsplash(cover.id, { w: 400 })}
            alt={cover.alt}
            fill
            sizes="8rem"
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="min-w-0">
        <p className="text-caption text-muted">
          {listing.neighborhood}, {listing.city.name}
        </p>
        <p className="mt-0.5 font-display text-[1.2rem] leading-snug">{listing.title}</p>
        <p className="mt-1 text-sm text-muted">
          {formatCents(listing.priceCents)} per month, {formatCents(listing.depositCents)} deposit
        </p>
      </div>
    </div>
  );
}

function ReviewStep({
  listing,
  session,
  range,
  onRange,
  datesValid,
  onNext,
}: {
  listing: ListingView;
  session: DemoSession;
  range: DateRange | undefined;
  onRange: (r: DateRange | undefined) => void;
  datesValid: boolean;
  onNext: () => void;
}) {
  const host = listing.host;
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <section className="rounded-md border border-border bg-white p-6">
          <h2 className="eyebrow">Place</h2>
          <div className="mt-4">
            <ListingSummary listing={listing} />
          </div>
        </section>

        <section className="mt-6 rounded-md border border-border bg-white p-6">
          <h2 className="eyebrow">Dates</h2>
          <label htmlFor="review-dates" className="mt-4 block text-sm font-medium text-pond-ink">
            Check-in to check-out
          </label>
          <DateRangePicker
            id="review-dates"
            className="mt-1.5 max-w-sm"
            value={range}
            onChange={onRange}
            min={toDate(listing.availableFrom)}
            max={toDate(listing.availableTo)}
            numberOfMonths={1}
          />
          {!datesValid ? (
            <p role="alert" className="mt-2 text-caption text-danger">
              Pick a check-out date after check-in.
            </p>
          ) : (
            <p className="mt-2 text-caption text-muted">
              The host listed {formatDateRange(listing.availableFrom, listing.availableTo)}.
            </p>
          )}
        </section>

        {host ? (
          <section className="mt-6 rounded-md border border-border bg-white p-6">
            <h2 className="eyebrow">Host</h2>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={host.fullName} />
              <div>
                <p className="text-pond-ink">{host.fullName}</p>
                <p className="text-caption text-muted">
                  {listing.hostUniversityName ? `${listing.hostUniversityName} student` : "Host"}
                  {host.isEduVerified ? ", verified" : ""}
                </p>
              </div>
            </div>
          </section>
        ) : null}
      </div>

      <div className="lg:col-span-5">
        <section className="rounded-md border border-border bg-white p-6">
          <h2 className="eyebrow">You</h2>
          <p className="mt-3 text-pond-ink">{session.fullName}</p>
          <p className="text-caption text-muted">{session.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {session.isEduVerified ? <Tag tone="green">Verified student</Tag> : null}
            {session.isInternVerified ? <Tag tone="green">Verified intern</Tag> : null}
          </div>
          <Button size="lg" className="mt-6 w-full" onClick={onNext} disabled={!datesValid}>
            Continue to payment
          </Button>
          <p className="mt-3 text-caption text-muted">
            Nothing is charged on this step. The host sees your request and your verification, never
            your card.
          </p>
        </section>
      </div>
    </div>
  );
}

function PaymentStep({
  listing,
  session,
  checkIn,
  checkOut,
  onBack,
  onPaid,
}: {
  listing: ListingView;
  session: DemoSession;
  checkIn: string;
  checkOut: string;
  onBack: () => void;
  onPaid: (bookingId: string) => void;
}) {
  const { toast } = useToast();
  const stipend = stipendForSession(session);
  const estimate = estimateBooking(listing, stipend);
  const schedule = useMemo(
    () =>
      buildRentSchedule({
        checkIn,
        checkOut,
        monthlyCents: listing.priceCents,
        chargeLeadDays: CHARGE_LEAD_DAYS,
      }),
    [checkIn, checkOut, listing.priceCents],
  );
  const later = schedule.filter((p) => p.kind === "recurring_rent");

  const form = useForm<CardInput>({
    resolver: zodResolver(cardSchema),
    defaultValues: { name: session.fullName, number: "", expiry: "", cvc: "" },
    mode: "onTouched",
  });
  const { errors, isSubmitting } = form.formState;

  function pay() {
    const id = demo.addBooking({
      listingSlug: listing.slug,
      pondId: null,
      status: "confirmed",
      checkIn,
      checkOut,
      monthlyRentCents: listing.priceCents,
      depositCents: listing.depositCents,
      platformFeeCents: estimate.platformFeeCents,
      stipendAppliedCents: estimate.stipendAppliedCents,
      chargedCents: estimate.dueTodayCents,
      paidAt: new Date().toISOString(),
      moveInConfirmedAt: null,
    });
    toast({
      title: "Payment held",
      description: `${formatCentsExact(estimate.dueTodayCents)} is with Lilypad until you confirm move-in.`,
      variant: "success",
    });
    onPaid(id);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <form
          onSubmit={form.handleSubmit(pay)}
          noValidate
          className="rounded-md border border-border bg-white p-6"
          aria-labelledby="card-heading"
        >
          <h2 id="card-heading" className="eyebrow">
            Card
          </h2>
          <p className="mt-2 text-caption text-muted">
            Processed by Stripe. Lilypad never sees or stores your card number.
          </p>
          <div className="mt-5 grid gap-5">
            <Field label="Name on card" required error={errors.name?.message}>
              {(ctl) => <Input {...ctl} {...form.register("name")} autoComplete="cc-name" />}
            </Field>
            <Field label="Card number" required error={errors.number?.message}>
              {(ctl) => (
                <Input
                  {...ctl}
                  {...form.register("number", {
                    onChange: (e) =>
                      form.setValue("number", formatCardNumber(e.target.value), {
                        shouldDirty: true,
                      }),
                  })}
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="4242 4242 4242 4242"
                />
              )}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Expiry" required error={errors.expiry?.message} hint="MM/YY">
                {(ctl) => (
                  <Input
                    {...ctl}
                    {...form.register("expiry", {
                      onChange: (e) =>
                        form.setValue("expiry", formatExpiry(e.target.value), {
                          shouldDirty: true,
                        }),
                    })}
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="06/29"
                  />
                )}
              </Field>
              <Field label="CVC" required error={errors.cvc?.message}>
                {(ctl) => (
                  <Input
                    {...ctl}
                    {...form.register("cvc")}
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    placeholder="123"
                  />
                )}
              </Field>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button type="submit" size="lg" disabled={isSubmitting}>
              Pay {formatCentsExact(estimate.dueTodayCents)}
            </Button>
            <Button type="button" variant="link" onClick={onBack}>
              Back to review
            </Button>
          </div>
          <p className="mt-4 text-caption leading-relaxed text-muted">
            Lilypad holds the deposit and first month until you confirm move-in or 48 hours pass.
            The host is paid after that; cancel 14 or more days before check-in for a full refund.
          </p>
        </form>

        {later.length ? (
          <section
            className="mt-6 rounded-md border border-border bg-white p-6"
            aria-labelledby="schedule-heading"
          >
            <h2 id="schedule-heading" className="eyebrow">
              Later months
            </h2>
            <p className="mt-2 text-sm text-muted">
              Charged to this card {CHARGE_LEAD_DAYS} days before each period starts, plus the 6%
              fee. The last month is prorated by the day. Total rent for the stay:{" "}
              {formatCentsExact(totalRentCents(schedule))}.
            </p>
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-caption text-muted">
                  <th scope="col" className="pb-2 font-medium">
                    Period
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Charged on
                  </th>
                  <th scope="col" className="pb-2 text-right font-medium">
                    Rent
                  </th>
                </tr>
              </thead>
              <tbody>
                {later.map((p) => (
                  <tr key={p.index} className="border-t border-border">
                    <td className="py-2">
                      {formatDateRange(p.periodStart, p.periodEnd)}
                      {p.prorated ? (
                        <span className="ml-2 text-caption text-muted">{p.days} days</span>
                      ) : null}
                    </td>
                    <td className="py-2 text-muted">
                      {p.scheduledFor ? format(toDate(p.scheduledFor), "MMM d, yyyy") : ""}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {formatCentsExact(p.amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </div>

      <div className="lg:col-span-5">
        <section className="rounded-md border border-border bg-white p-6 lg:sticky lg:top-24">
          <ListingSummary listing={listing} />
          <p className="mt-4 text-sm text-pond-ink">{formatDateRange(checkIn, checkOut)}</p>
          <MoneyBreakdown
            className="mt-4 border-t border-border pt-2"
            lines={estimateLines(estimate)}
            total={estimate.dueTodayCents}
          />
          {stipend > 0 ? (
            <p className="mt-2 text-caption text-muted">
              Employer stipend available: {formatCents(stipend)}. It is applied to rent and the fee
              first; the deposit is always yours.
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function ConfirmationStep({
  listing,
  bookingId,
  checkIn,
  checkOut,
}: {
  listing: ListingView;
  bookingId: string;
  checkIn: string;
  checkOut: string;
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-12" data-testid="booking-confirmation">
      <div className="lg:col-span-7">
        <section className="rounded-md border border-border bg-white p-6">
          <p className="eyebrow">Booking</p>
          <p className="mt-2 font-mono text-sm text-pond-ink" data-testid="booking-id">
            {bookingId}
          </p>
          <div className="mt-5">
            <ListingSummary listing={listing} />
          </div>
          <p className="mt-4 text-sm text-pond-ink">{formatDateRange(checkIn, checkOut)}</p>
        </section>

        <section className="mt-6 rounded-md border border-border bg-white p-6">
          <h2 className="eyebrow">What happens next</h2>
          <ol className="mt-4 grid gap-3 text-sm leading-relaxed text-pond-ink">
            <li>
              <span className="font-medium">1. The host accepts.</span> Most hosts reply within a
              day. The street address appears on your dashboard once they do.
            </li>
            <li>
              <span className="font-medium">2. Your payment is held.</span> The deposit and first
              month stay with Lilypad, not the host, until you confirm you have moved in.
            </li>
            <li>
              <span className="font-medium">3. Move in and confirm.</span> Tap confirm on check-in
              day, or do nothing and the hold releases 48 hours after check-in.
            </li>
          </ol>
        </section>
      </div>
      <div className="lg:col-span-5">
        <section className="rounded-md border border-border bg-white p-6">
          <Link href={"/dashboard" as Route} className={buttonClassName("primary", "lg", "w-full")}>
            Go to your dashboard
          </Link>
          <Link
            href={`/inbox?listing=${listing.slug}` as Route}
            className={buttonClassName("secondary", "lg", "mt-2 w-full")}
          >
            Message {listing.host?.fullName.split(" ")[0] ?? "the host"}
          </Link>
          <p className="mt-4 text-caption text-muted">
            Your receipt and the host&apos;s reply both land in your inbox.
          </p>
        </section>
      </div>
    </div>
  );
}
