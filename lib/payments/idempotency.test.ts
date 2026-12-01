import { describe, expect, it } from "vitest";
import {
  idempotencyKeyForPayment,
  idempotencyKeyForPayout,
  idempotencyKeyForRefund,
  transferGroupForBooking,
} from "./idempotency";

const share = "0f3a1c2e-6b7d-4e8f-9a0b-1c2d3e4f5a6b";

describe("idempotencyKeyForPayment", () => {
  it("formats `${kind}:${bookingShareId}:${periodStart}` for rent", () => {
    expect(idempotencyKeyForPayment("first_month", share, "2026-06-15")).toBe(
      `first_month:${share}:2026-06-15`,
    );
    expect(idempotencyKeyForPayment("recurring_rent", share, "2026-07-15")).toBe(
      `recurring_rent:${share}:2026-07-15`,
    );
  });

  it("uses `none` for deposits with no period", () => {
    expect(idempotencyKeyForPayment("deposit", share, null)).toBe(`deposit:${share}:none`);
  });

  it("differs per kind and per period so retries cannot collide across charges", () => {
    const keys = new Set([
      idempotencyKeyForPayment("deposit", share, null),
      idempotencyKeyForPayment("first_month", share, "2026-06-15"),
      idempotencyKeyForPayment("recurring_rent", share, "2026-07-15"),
      idempotencyKeyForPayment("recurring_rent", share, "2026-08-15"),
    ]);
    expect(keys.size).toBe(4);
  });

  it("is stable across calls", () => {
    expect(idempotencyKeyForPayment("recurring_rent", share, "2026-07-15")).toBe(
      idempotencyKeyForPayment("recurring_rent", share, "2026-07-15"),
    );
  });

  it("rejects an empty scope id", () => {
    expect(() => idempotencyKeyForPayment("deposit", "", null)).toThrow(RangeError);
  });
});

describe("idempotencyKeyForPayout", () => {
  it("formats `payout:${paymentIntentId}`", () => {
    expect(idempotencyKeyForPayout("abc")).toBe("payout:abc");
  });

  it("rejects an empty id", () => {
    expect(() => idempotencyKeyForPayout("")).toThrow(RangeError);
  });
});

describe("idempotencyKeyForRefund", () => {
  it("includes the 1-based sequence", () => {
    expect(idempotencyKeyForRefund("abc", 1)).toBe("refund:abc:1");
    expect(idempotencyKeyForRefund("abc", 2)).toBe("refund:abc:2");
  });

  it("rejects bad sequences or ids", () => {
    expect(() => idempotencyKeyForRefund("abc", 0)).toThrow(RangeError);
    expect(() => idempotencyKeyForRefund("abc", 1.5)).toThrow(RangeError);
    expect(() => idempotencyKeyForRefund("", 1)).toThrow(RangeError);
  });
});

describe("transferGroupForBooking", () => {
  it("formats `booking:${id}`", () => {
    expect(transferGroupForBooking("b1")).toBe("booking:b1");
    expect(() => transferGroupForBooking("")).toThrow(RangeError);
  });
});
