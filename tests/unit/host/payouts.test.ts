import { describe, expect, it } from "vitest";
import type { DemoBooking } from "@/lib/demo/store";
import {
  payoutLinesForBooking,
  payoutTotals,
  releaseDate,
  releaseTimestamp,
} from "@/lib/host/payouts";
import { bookingMoneyLines, protectionTimeline, tenantRentRows } from "@/lib/host/booking-view";
import { bookingFromRequest, hostListings, hostRequests } from "@/lib/host/dashboard";

const booking: DemoBooking = {
  id: "bk_1",
  listingSlug: "sunny-3-bed-kelton-ave-westwood",
  pondId: null,
  status: "confirmed",
  checkIn: "2027-06-12",
  checkOut: "2027-08-27",
  monthlyRentCents: 660000,
  depositCents: 330000,
  platformFeeCents: 39600,
  stipendAppliedCents: 0,
  chargedCents: 1029600,
  createdAt: "2027-05-01T00:00:00.000Z",
  paidAt: "2027-05-02T00:00:00.000Z",
  moveInConfirmedAt: null,
};

describe("payout ledger", () => {
  it("holds deposit and first month until 48 hours after check-in, then schedules later months", () => {
    const lines = payoutLinesForBooking(booking, new Date("2027-06-01T00:00:00Z"));
    expect(lines.map((l) => l.kind)).toEqual([
      "deposit",
      "first_month",
      "recurring_rent",
      "recurring_rent",
    ]);
    expect(lines[0]?.releaseAt).toBe("2027-06-14T00:00:00.000Z");
    expect(lines[0]?.status).toBe("held");
    expect(lines[2]?.periodStart).toBe("2027-07-12");
    expect(lines[2]?.status).toBe("scheduled");
    expect(lines[3]?.label).toBe("Rent (prorated)");
    const totals = payoutTotals(lines);
    expect(totals.heldCents).toBe(990000);
    expect(totals.paidCents).toBe(0);
  });

  it("marks lines paid once their release time has passed", () => {
    const lines = payoutLinesForBooking(booking, new Date("2027-07-20T00:00:00Z"));
    expect(lines.map((l) => l.status)).toEqual(["paid", "paid", "paid", "scheduled"]);
  });

  it("uses the tenant's confirmation time when present", () => {
    const lines = payoutLinesForBooking(
      { ...booking, status: "active", moveInConfirmedAt: "2027-06-12T18:00:00.000Z" },
      new Date("2027-06-12T19:00:00Z"),
    );
    expect(lines[0]?.status).toBe("paid");
  });

  it("shows accepted bookings as awaiting payment and ignores requests", () => {
    expect(payoutLinesForBooking({ ...booking, status: "accepted" }, new Date())[0]?.status).toBe(
      "awaiting_payment",
    );
    expect(payoutLinesForBooking({ ...booking, status: "requested" }, new Date())).toEqual([]);
  });

  it("formats release dates", () => {
    expect(releaseDate("2027-06-12")).toBe("2027-06-14");
    expect(releaseTimestamp("2027-06-12")).toBe("2027-06-14T00:00:00.000Z");
  });
});

describe("tenant booking view", () => {
  it("moves the timeline with status", () => {
    expect(protectionTimeline({ ...booking, status: "requested" }).map((s) => s.state)).toEqual([
      "current",
      "todo",
      "todo",
    ]);
    expect(protectionTimeline(booking).map((s) => s.state)).toEqual(["done", "current", "todo"]);
    expect(protectionTimeline(booking)[2]?.label).toBe("Released to host on 2027-06-14");
    expect(
      protectionTimeline({
        ...booking,
        status: "active",
        moveInConfirmedAt: "2027-06-12T18:00:00.000Z",
      })[2],
    ).toEqual({ label: "Released to host on 2027-06-12", state: "done" });
  });

  it("totals the money lines and shows stipends as a credit", () => {
    const { lines, total } = bookingMoneyLines(booking);
    expect(lines).toHaveLength(3);
    expect(total).toBe(1029600);
    const withStipend = bookingMoneyLines({
      ...booking,
      stipendAppliedCents: 150000,
      chargedCents: 879600,
    });
    expect(withStipend.lines[3]?.cents).toBe(-150000);
    expect(withStipend.total).toBe(879600);
  });

  it("builds rent rows with the first month paid", () => {
    const rows = tenantRentRows(booking);
    expect(rows[0]?.status).toBe("Paid");
    expect(rows[1]?.status).toBe("Scheduled");
    expect(rows[1]?.scheduledFor).toBe("2027-07-09");
  });
});

describe("host dashboard data", () => {
  it("merges store copies over seed listings by slug", () => {
    const rows = hostListings("maya_chen", [
      {
        ...hostListings("maya_chen", [])[0]!,
        title: "Edited title",
        createdAt: "2026-11-30T00:00:00.000Z",
        status: "paused",
      },
    ]);
    const seedCount = hostListings("maya_chen", []).length;
    expect(rows).toHaveLength(seedCount);
    expect(rows[0]?.title).toBe("Edited title");
    expect(rows[0]?.status).toBe("paused");
    expect(rows[0]?.isSeed).toBe(false);
    expect(rows[1]?.isSeed).toBe(true);
    expect(rows[0]?.cityName).toBe("Los Angeles");
  });

  it("gives seed hosts two sample requests and hides them once acted on", () => {
    const listings = hostListings("maya_chen", []);
    const reqs = hostRequests("maya_chen", listings, []);
    expect(reqs.filter((r) => r.isSample)).toHaveLength(2);
    const sample = reqs[0]!;
    const stored: DemoBooking = {
      ...bookingFromRequest(sample, "accepted"),
      id: "bk_2",
      createdAt: "2026-11-30T00:00:00.000Z",
    };
    const after = hostRequests("maya_chen", listings, [stored]);
    expect(after.filter((r) => r.isSample)).toHaveLength(1);
    expect(after.find((r) => r.bookingId === "bk_2")?.status).toBe("accepted");
    expect(stored.platformFeeCents).toBe(Math.round(sample.monthlyRentCents * 0.06));
  });

  it("gives new hosts no sample requests", () => {
    expect(hostRequests("brand_new_host", [], [])).toEqual([]);
  });
});
