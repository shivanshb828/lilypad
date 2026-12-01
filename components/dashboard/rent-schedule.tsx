import { Tag } from "@/components/ui";
import type { DemoBooking } from "@/lib/demo/store";
import { formatCentsExact } from "@/lib/format";
import { tenantRentRows } from "@/lib/host/booking-view";
import { calculatePlatformFee } from "@/lib/payments/fees";
import { PLATFORM_FEE_BPS } from "@/lib/host/dashboard";

export function RentSchedule({
  bookings,
  titles,
}: {
  bookings: DemoBooking[];
  titles: Map<string, string>;
}) {
  return (
    <div className="grid gap-8">
      {bookings.map((b) => (
        <section
          key={b.id}
          aria-label={`Rent schedule for ${titles.get(b.listingSlug) ?? b.listingSlug}`}
        >
          {bookings.length > 1 ? (
            <h3 className="font-display text-display-sm">
              {titles.get(b.listingSlug) ?? b.listingSlug}
            </h3>
          ) : null}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th scope="col" className="eyebrow py-2 pr-4 font-medium">
                    Period
                  </th>
                  <th scope="col" className="eyebrow py-2 pr-4 text-right font-medium">
                    Rent
                  </th>
                  <th scope="col" className="eyebrow py-2 pr-4 text-right font-medium">
                    Fee
                  </th>
                  <th scope="col" className="eyebrow py-2 pr-4 font-medium">
                    Charge date
                  </th>
                  <th scope="col" className="eyebrow py-2 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {tenantRentRows(b).map((p) => (
                  <tr key={p.index} className="border-b border-border">
                    <td className="py-2.5 pr-4 text-pond-ink">
                      {p.periodStart} to {p.periodEnd}
                      {p.prorated ? (
                        <span className="block text-caption text-muted">
                          {p.days} days, prorated
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">
                      {formatCentsExact(p.amountCents)}
                    </td>
                    <td className="py-2.5 pr-4 text-right text-muted tabular-nums">
                      {formatCentsExact(calculatePlatformFee(p.amountCents, PLATFORM_FEE_BPS))}
                    </td>
                    <td className="py-2.5 pr-4 text-muted">{p.scheduledFor ?? "At booking"}</td>
                    <td className="py-2.5">
                      <Tag tone={p.status === "Paid" ? "green" : "neutral"}>{p.status}</Tag>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
