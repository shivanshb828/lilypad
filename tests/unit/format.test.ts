import { describe, expect, it } from "vitest";
import {
  discountPercent,
  formatCents,
  formatCentsExact,
  formatDateRange,
  pluralize,
} from "@/lib/format";

describe("formatCents", () => {
  it("formats whole dollars without cents", () => {
    expect(formatCents(185000)).toBe("$1,850");
    expect(formatCents(0)).toBe("$0");
  });
  it("formats exact amounts with cents", () => {
    expect(formatCentsExact(185050)).toBe("$1,850.50");
  });
});

describe("discountPercent", () => {
  it("returns the rounded percent saved", () => {
    expect(discountPercent(200000, 150000)).toBe(25);
    expect(discountPercent(220000, 185000)).toBe(16);
  });
  it("returns null when there is no discount", () => {
    expect(discountPercent(null, 150000)).toBeNull();
    expect(discountPercent(150000, 150000)).toBeNull();
    expect(discountPercent(100000, 150000)).toBeNull();
  });
});

describe("formatDateRange", () => {
  it("collapses same-month ranges", () => {
    expect(formatDateRange("2027-06-10", "2027-06-22")).toBe("Jun 10 to 22");
  });
  it("shows both months within a year", () => {
    expect(formatDateRange("2027-06-10", "2027-08-22")).toBe("Jun 10 to Aug 22");
  });
  it("shows years when they differ", () => {
    expect(formatDateRange("2026-12-20", "2027-01-04")).toBe("Dec 20, 2026 to Jan 4, 2027");
  });
});

describe("pluralize", () => {
  it("handles singular and plural", () => {
    expect(pluralize(1, "listing")).toBe("1 listing");
    expect(pluralize(3, "listing")).toBe("3 listings");
  });
});
