import { describe, expect, it } from "vitest";
import { buildRentSchedule, totalRentCents } from "./schedule";

describe("buildRentSchedule", () => {
  it("builds whole months for an exact 3-month stay", () => {
    const s = buildRentSchedule({
      checkIn: "2026-06-15",
      checkOut: "2026-09-15",
      monthlyCents: 150_000,
      chargeLeadDays: 5,
    });
    expect(s).toEqual([
      {
        index: 0,
        kind: "first_month",
        periodStart: "2026-06-15",
        periodEnd: "2026-07-15",
        days: 30,
        prorated: false,
        amountCents: 150_000,
        scheduledFor: null,
      },
      {
        index: 1,
        kind: "recurring_rent",
        periodStart: "2026-07-15",
        periodEnd: "2026-08-15",
        days: 31,
        prorated: false,
        amountCents: 150_000,
        scheduledFor: "2026-07-10",
      },
      {
        index: 2,
        kind: "recurring_rent",
        periodStart: "2026-08-15",
        periodEnd: "2026-09-15",
        days: 31,
        prorated: false,
        amountCents: 150_000,
        scheduledFor: "2026-08-10",
      },
    ]);
    expect(totalRentCents(s)).toBe(450_000);
  });

  it("prorates a short last period by days against the natural month", () => {
    // Jun 1 -> Aug 11: June full (30d), July full (31d), Aug 1-11 = 10 of 31 days.
    const s = buildRentSchedule({
      checkIn: "2026-06-01",
      checkOut: "2026-08-11",
      monthlyCents: 155_000,
      chargeLeadDays: 3,
    });
    expect(s).toHaveLength(3);
    expect(s[2]).toEqual({
      index: 2,
      kind: "recurring_rent",
      periodStart: "2026-08-01",
      periodEnd: "2026-08-11",
      days: 10,
      prorated: true,
      amountCents: 50_000,
      scheduledFor: "2026-07-29",
    });
    expect(totalRentCents(s)).toBe(360_000);
  });

  it("rounds the prorated amount half up", () => {
    // Period 1 is June (30 days). 1 of 30 days of $1,000.01: 3333.37 -> 3333
    const a = buildRentSchedule({
      checkIn: "2026-05-01",
      checkOut: "2026-06-02",
      monthlyCents: 100_001,
      chargeLeadDays: 0,
    });
    expect(a[1]).toMatchObject({
      periodStart: "2026-06-01",
      periodEnd: "2026-06-02",
      days: 1,
      amountCents: 3_333,
    });
    // 15 of 30 days of 1 cent: 0.5 -> 1
    const b = buildRentSchedule({
      checkIn: "2026-05-01",
      checkOut: "2026-06-16",
      monthlyCents: 1,
      chargeLeadDays: 0,
    });
    expect(b[1]?.amountCents).toBe(1);
    // Period 1 in July (31 days): 1 of 31 days of $1,000.01: 3225.84 -> 3226
    const c = buildRentSchedule({
      checkIn: "2026-06-01",
      checkOut: "2026-07-02",
      monthlyCents: 100_001,
      chargeLeadDays: 0,
    });
    expect(c[1]?.amountCents).toBe(3_226);
  });

  it("produces a single prorated first_month period for stays shorter than a month", () => {
    const s = buildRentSchedule({
      checkIn: "2026-06-10",
      checkOut: "2026-06-25",
      monthlyCents: 150_000,
      chargeLeadDays: 5,
    });
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({
      kind: "first_month",
      periodStart: "2026-06-10",
      periodEnd: "2026-06-25",
      days: 15,
      prorated: true,
      amountCents: 75_000, // 15 of 30 days (Jun 10 -> Jul 10)
      scheduledFor: null,
    });
  });

  it("handles a one-day stay", () => {
    const s = buildRentSchedule({
      checkIn: "2026-06-10",
      checkOut: "2026-06-11",
      monthlyCents: 30_000,
      chargeLeadDays: 5,
    });
    expect(s).toHaveLength(1);
    expect(s[0]?.amountCents).toBe(1_000);
  });

  it("anchors periods to the check-in day and clamps short months without drifting", () => {
    const s = buildRentSchedule({
      checkIn: "2026-01-31",
      checkOut: "2026-05-31",
      monthlyCents: 100_000,
      chargeLeadDays: 2,
    });
    expect(s.map((p) => [p.periodStart, p.periodEnd])).toEqual([
      ["2026-01-31", "2026-02-28"],
      ["2026-02-28", "2026-03-31"],
      ["2026-03-31", "2026-04-30"],
      ["2026-04-30", "2026-05-31"],
    ]);
    expect(s.every((p) => !p.prorated && p.amountCents === 100_000)).toBe(true);
    expect(s.map((p) => p.scheduledFor)).toEqual([null, "2026-02-26", "2026-03-29", "2026-04-28"]);
  });

  it("schedules recurring charges exactly chargeLeadDays before each period, across month boundaries", () => {
    const s = buildRentSchedule({
      checkIn: "2026-06-02",
      checkOut: "2026-09-02",
      monthlyCents: 1,
      chargeLeadDays: 7,
    });
    expect(s.map((p) => p.scheduledFor)).toEqual([null, "2026-06-25", "2026-07-26"]);
  });

  it("supports zero lead days (charge on the period start)", () => {
    const s = buildRentSchedule({
      checkIn: "2026-06-01",
      checkOut: "2026-08-01",
      monthlyCents: 1,
      chargeLeadDays: 0,
    });
    expect(s[1]?.scheduledFor).toBe("2026-07-01");
  });

  it("is deterministic", () => {
    const input = {
      checkIn: "2026-06-03",
      checkOut: "2026-08-20",
      monthlyCents: 212_345,
      chargeLeadDays: 4,
    };
    expect(buildRentSchedule(input)).toEqual(buildRentSchedule(input));
  });

  it("every period is contiguous and the last ends on checkOut", () => {
    const s = buildRentSchedule({
      checkIn: "2026-05-20",
      checkOut: "2026-09-07",
      monthlyCents: 180_000,
      chargeLeadDays: 5,
    });
    expect(s[0]?.periodStart).toBe("2026-05-20");
    for (let i = 1; i < s.length; i++) {
      expect(s[i]?.periodStart).toBe(s[i - 1]?.periodEnd);
      expect(s[i]?.index).toBe(i);
    }
    expect(s.at(-1)?.periodEnd).toBe("2026-09-07");
    expect(s.filter((p) => p.prorated)).toHaveLength(1);
  });

  it("rejects invalid input", () => {
    expect(() =>
      buildRentSchedule({
        checkIn: "2026-06-01",
        checkOut: "2026-06-01",
        monthlyCents: 1,
        chargeLeadDays: 1,
      }),
    ).toThrow(RangeError);
    expect(() =>
      buildRentSchedule({
        checkIn: "2026-07-01",
        checkOut: "2026-06-01",
        monthlyCents: 1,
        chargeLeadDays: 1,
      }),
    ).toThrow(RangeError);
    expect(() =>
      buildRentSchedule({
        checkIn: "2026-06-01",
        checkOut: "2026-07-01",
        monthlyCents: -1,
        chargeLeadDays: 1,
      }),
    ).toThrow(RangeError);
    expect(() =>
      buildRentSchedule({
        checkIn: "2026-06-01",
        checkOut: "2026-07-01",
        monthlyCents: 1.5,
        chargeLeadDays: 1,
      }),
    ).toThrow(RangeError);
    expect(() =>
      buildRentSchedule({
        checkIn: "2026-06-01",
        checkOut: "2026-07-01",
        monthlyCents: 1,
        chargeLeadDays: -1,
      }),
    ).toThrow(RangeError);
    expect(() =>
      buildRentSchedule({
        checkIn: "2026-06-31",
        checkOut: "2026-07-01",
        monthlyCents: 1,
        chargeLeadDays: 1,
      }),
    ).toThrow(RangeError);
  });
});
