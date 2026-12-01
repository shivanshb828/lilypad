"use client";

import { Avatar, Button, EmptyState, Tag, useToast } from "@/components/ui";
import { demo } from "@/lib/demo/store";
import { getCompany } from "@/lib/demo/data";
import { formatCents, formatDateRange } from "@/lib/format";
import { bookingFromRequest, type HostRequest } from "@/lib/host/dashboard";
import { BOOKING_STATUS_LABEL } from "@/lib/host/booking-view";

export function RequestsTab({ requests }: { requests: HostRequest[] }) {
  const { toast } = useToast();

  function decide(r: HostRequest, status: "accepted" | "cancelled") {
    if (r.bookingId) demo.updateBooking(r.bookingId, { status });
    else demo.addBooking(bookingFromRequest(r, status));
    toast({
      title:
        status === "accepted" ? `Accepted ${r.tenant.fullName}` : `Declined ${r.tenant.fullName}`,
      description:
        status === "accepted"
          ? "They have 48 hours to pay the deposit and first month. Your address is shared once they do."
          : "They are notified and the dates stay open.",
      variant: status === "accepted" ? "success" : "default",
    });
  }

  if (requests.length === 0) {
    return (
      <EmptyState
        eyebrow="No requests"
        title="Nothing to review yet."
        body="Requests from verified tenants show up here with their dates and school or employer. You have 48 hours to answer each one."
      />
    );
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {requests.map((r) => {
        const company = r.tenant.companySlug ? getCompany(r.tenant.companySlug) : undefined;
        const pending = r.status === "requested";
        return (
          <li
            key={r.id}
            className="grid gap-4 py-5 md:grid-cols-12 md:items-center"
            data-testid="host-request"
          >
            <div className="flex items-start gap-3 md:col-span-4">
              <Avatar name={r.tenant.fullName} />
              <div className="min-w-0">
                <p className="font-medium text-pond-ink">{r.tenant.fullName}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {r.tenant.isInternVerified ? <Tag tone="green">Verified intern</Tag> : null}
                  {r.tenant.isEduVerified ? <Tag tone="green">Verified .edu</Tag> : null}
                  {company ? <Tag>{company.name}</Tag> : null}
                </div>
              </div>
            </div>
            <div className="text-sm md:col-span-4">
              <p className="text-pond-ink">{r.listingTitle}</p>
              <p className="mt-1 text-muted">
                {formatDateRange(r.checkIn, r.checkOut)}. {formatCents(r.monthlyRentCents)}/mo plus{" "}
                {formatCents(r.depositCents)} deposit.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 md:col-span-4 md:justify-end">
              {pending ? (
                <>
                  <Button size="sm" onClick={() => decide(r, "accepted")}>
                    Accept<span className="sr-only"> {r.tenant.fullName}</span>
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => decide(r, "cancelled")}>
                    Decline<span className="sr-only"> {r.tenant.fullName}</span>
                  </Button>
                </>
              ) : (
                <Tag tone={r.status === "cancelled" ? "neutral" : "green"}>
                  {BOOKING_STATUS_LABEL[r.status]}
                </Tag>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
