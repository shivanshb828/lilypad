import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonthsClamped,
  daysBetween,
  daysInMonth,
  isBefore,
  minIsoDate,
  parseIsoDate,
  toIsoDate,
} from "./dates";

describe("parseIsoDate / toIsoDate", () => {
  it("round-trips a date in UTC", () => {
    expect(toIsoDate(parseIsoDate("2026-06-15"))).toBe("2026-06-15");
    expect(parseIsoDate("2026-06-15").toISOString()).toBe("2026-06-15T00:00:00.000Z");
  });

  it("rejects malformed strings", () => {
    expect(() => parseIsoDate("2026-6-15")).toThrow(RangeError);
    expect(() => parseIsoDate("2026/06/15")).toThrow(RangeError);
    expect(() => parseIsoDate("")).toThrow(RangeError);
  });

  it("rejects impossible calendar dates", () => {
    expect(() => parseIsoDate("2026-02-30")).toThrow(RangeError);
    expect(() => parseIsoDate("2025-02-29")).toThrow(RangeError);
    expect(() => parseIsoDate("2026-13-01")).toThrow(RangeError);
  });

  it("accepts leap day in leap years", () => {
    expect(toIsoDate(parseIsoDate("2028-02-29"))).toBe("2028-02-29");
  });
});

describe("daysBetween", () => {
  it("counts whole days, end exclusive semantics left to callers", () => {
    expect(daysBetween("2026-06-01", "2026-07-01")).toBe(30);
    expect(daysBetween("2026-02-01", "2026-03-01")).toBe(28);
    expect(daysBetween("2028-02-01", "2028-03-01")).toBe(29);
  });

  it("is zero for the same day and negative when reversed", () => {
    expect(daysBetween("2026-06-01", "2026-06-01")).toBe(0);
    expect(daysBetween("2026-06-10", "2026-06-01")).toBe(-9);
  });

  it("is unaffected by DST boundaries", () => {
    expect(daysBetween("2026-03-01", "2026-04-01")).toBe(31);
    expect(daysBetween("2026-11-01", "2026-12-01")).toBe(30);
  });
});

describe("addDays", () => {
  it("adds and subtracts across month and year boundaries", () => {
    expect(addDays("2026-06-30", 1)).toBe("2026-07-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDays("2026-06-15", 0)).toBe("2026-06-15");
  });

  it("rejects non-integers", () => {
    expect(() => addDays("2026-06-15", 1.5)).toThrow(RangeError);
  });
});

describe("daysInMonth", () => {
  it("knows month lengths including leap February", () => {
    expect(daysInMonth(2026, 0)).toBe(31);
    expect(daysInMonth(2026, 1)).toBe(28);
    expect(daysInMonth(2028, 1)).toBe(29);
    expect(daysInMonth(2026, 3)).toBe(30);
  });
});

describe("addMonthsClamped", () => {
  it("keeps the day when it exists in the target month", () => {
    expect(addMonthsClamped("2026-06-15", 1)).toBe("2026-07-15");
    expect(addMonthsClamped("2026-06-15", 3)).toBe("2026-09-15");
  });

  it("clamps to the last day of shorter months", () => {
    expect(addMonthsClamped("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsClamped("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonthsClamped("2026-05-31", 1)).toBe("2026-06-30");
  });

  it("anchors to the original day rather than drifting", () => {
    // Jan 31 + 2 months is Mar 31, not Mar 28.
    expect(addMonthsClamped("2026-01-31", 2)).toBe("2026-03-31");
  });

  it("crosses year boundaries in both directions", () => {
    expect(addMonthsClamped("2026-11-15", 2)).toBe("2027-01-15");
    expect(addMonthsClamped("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonthsClamped("2026-06-15", 0)).toBe("2026-06-15");
  });

  it("rejects non-integers", () => {
    expect(() => addMonthsClamped("2026-06-15", 0.5)).toThrow(RangeError);
  });
});

describe("minIsoDate / isBefore", () => {
  it("picks the earlier date", () => {
    expect(minIsoDate("2026-06-01", "2026-07-01")).toBe("2026-06-01");
    expect(minIsoDate("2026-07-01", "2026-06-01")).toBe("2026-06-01");
    expect(minIsoDate("2026-06-01", "2026-06-01")).toBe("2026-06-01");
  });

  it("isBefore is strict", () => {
    expect(isBefore("2026-06-01", "2026-06-02")).toBe(true);
    expect(isBefore("2026-06-02", "2026-06-02")).toBe(false);
    expect(isBefore("2026-06-03", "2026-06-02")).toBe(false);
  });
});
