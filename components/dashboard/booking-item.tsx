"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Button,
  Modal,
  MoneyBreakdown,
  RadioGroup,
  Tag,
  Textarea,
  useToast,
} from "@/components/ui";
import { Field } from "@/components/ui/field";
import { demo, type DemoBooking } from "@/lib/demo/store";
import type { ListingView } from "@/lib/demo/data";
import { formatCents, formatDateRange } from "@/lib/format";
import {
  BOOKING_STATUS_LABEL,
  bookingMoneyLines,
  protectionTimeline,
} from "@/lib/host/booking-view";
import { unsplash } from "@/lib/images";
import { cn } from "@/lib/utils";

const DISPUTE_REASONS = [
  { value: "not_as_listed", label: "The place is not as listed" },
  { value: "no_access", label: "I could not get in" },
  { value: "unsafe", label: "Unsafe or uninhabitable" },
  { value: "other", label: "Something else" },
];

const TONE: Record<DemoBooking["status"], "green" | "neutral" | "pink"> = {
  requested: "neutral",
  accepted: "neutral",
  confirmed: "green",
  active: "green",
  completed: "neutral",
  cancelled: "pink",
};

export function BookingItem({
  booking,
  listing,
}: {
  booking: DemoBooking;
  listing: ListingView | undefined;
}) {
  const { toast } = useToast();
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [disputeError, setDisputeError] = useState<string | null>(null);

  const { lines, total } = bookingMoneyLines(booking);
  const timeline = protectionTimeline(booking);
  const cover = listing?.photos[0];
  const paid =
    booking.status !== "requested" &&
    booking.status !== "accepted" &&
    booking.status !== "cancelled";

  function confirmMoveIn() {
    demo.updateBooking(booking.id, {
      status: "active",
      moveInConfirmedAt: new Date().toISOString(),
    });
    toast({
      title: "Funds released to your host",
      description: "Thanks for confirming. Your deposit is still held until check-out.",
      variant: "success",
    });
  }

  function cancelRequest() {
    demo.updateBooking(booking.id, { status: "cancelled" });
    toast({ title: "Request cancelled", description: "Nothing was charged." });
  }

  function submitDispute() {
    if (!reason) {
      setDisputeError("Pick a reason");
      return;
    }
    if (details.trim().length < 20) {
      setDisputeError("Tell us what happened in at least 20 characters");
      return;
    }
    setDisputeOpen(false);
    setReason("");
    setDetails("");
    setDisputeError(null);
    toast({
      title: "Dispute opened",
      description: "Funds stay held. An admin reads the thread and replies within 2 business days.",
    });
  }

  return (
    <article
      className="grid gap-6 border-t border-border py-8 md:grid-cols-12 md:gap-10"
      data-testid="booking"
      data-status={booking.status}
    >
      <div className="md:col-span-4">
        <Link
          href={`/listings/${booking.listingSlug}`}
          className="block rounded-sm focus-visible:outline-2 focus-visible:outline-pad"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-moss-100">
            {cover ? (
              <Image
                src={unsplash(cover.id, { w: 800 })}
                alt={cover.alt}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover"
              />
            ) : null}
          </div>
          <h3 className="mt-3 font-display text-[1.25rem] leading-snug text-pond-ink underline-offset-4 hover:underline">
            {listing?.title ?? booking.listingSlug}
          </h3>
        </Link>
        <p className="mt-1 text-caption text-muted">
          {listing ? `${listing.neighborhood}, ${listing.city.name}. ` : ""}
          {formatDateRange(booking.checkIn, booking.checkOut)}
        </p>
        <div className="mt-3">
          <Tag tone={TONE[booking.status]}>{BOOKING_STATUS_LABEL[booking.status]}</Tag>
        </div>
      </div>

      <div className="md:col-span-4">
        <p className="eyebrow">{paid ? "What you paid" : "Due when the host accepts"}</p>
        <MoneyBreakdown
          className="mt-2"
          lines={lines}
          total={total}
          totalLabel={paid ? "Paid" : "Total"}
        />
        <p className="mt-3 text-caption text-muted">
          Later months are {formatCents(booking.monthlyRentCents)} plus the 6% fee, charged 3 days
          before each period.
        </p>
      </div>

      <div className="md:col-span-4">
        <p className="eyebrow">Payment protection</p>
        <ol className="mt-3 grid gap-3" aria-label="Payment protection timeline">
          {timeline.map((s, i) => (
            <li
              key={s.label}
              aria-current={s.state === "current" ? "step" : undefined}
              className="flex items-start gap-3 text-sm"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium",
                  s.state === "done" && "border-pad-deep bg-pad-deep text-white",
                  s.state === "current" && "border-transparent bg-leap-lime text-pond-ink",
                  s.state === "todo" && "border-border-strong text-muted",
                )}
              >
                {i + 1}
              </span>
              <span
                className={cn(
                  s.state === "todo" ? "text-muted" : "text-pond-ink",
                  s.state === "current" && "font-medium",
                )}
              >
                {s.label}
                {s.state === "current" ? <span className="sr-only"> (current step)</span> : null}
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex flex-wrap gap-2">
          {booking.status === "confirmed" ? (
            <Button size="sm" onClick={confirmMoveIn}>
              Confirm move-in
            </Button>
          ) : null}
          {booking.status === "requested" ? (
            <Button size="sm" variant="secondary" onClick={cancelRequest}>
              Cancel request
            </Button>
          ) : null}
          {booking.status === "confirmed" || booking.status === "active" ? (
            <Button size="sm" variant="ghost" onClick={() => setDisputeOpen(true)}>
              Open a dispute
            </Button>
          ) : null}
        </div>
        {booking.status === "confirmed" ? (
          <p className="mt-3 text-caption text-muted">
            If you do nothing, the deposit and first month release to the host 48 hours after
            check-in.
          </p>
        ) : null}
      </div>

      <Modal
        open={disputeOpen}
        onOpenChange={(open) => {
          setDisputeOpen(open);
          if (!open) setDisputeError(null);
        }}
        title="Open a dispute"
        description="Funds stay held while an admin reviews. Nothing moves until it is resolved."
        // animate-none: the Modal's pop-in keyframes also translate(-50%,-50%), which stacks on
        // the Tailwind translate utilities and pushes tall dialogs above the viewport. See
        // .context/requests/host-agent.md; drop this once the Modal keyframes only scale.
        className="max-h-[calc(100svh-2rem)] overflow-y-auto data-[state=open]:animate-none!"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDisputeOpen(false)}>
              Back
            </Button>
            <Button onClick={submitDispute}>Submit dispute</Button>
          </>
        }
      >
        <div className="grid gap-5">
          <fieldset>
            <legend className="text-sm font-medium text-pond-ink">What went wrong</legend>
            <RadioGroup
              className="mt-3"
              aria-label="Dispute reason"
              options={DISPUTE_REASONS}
              value={reason}
              onValueChange={setReason}
            />
          </fieldset>
          <Field
            label="What happened"
            required
            hint="Dates, what you saw, what the host said."
            error={disputeError}
          >
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            )}
          </Field>
        </div>
      </Modal>
    </article>
  );
}
