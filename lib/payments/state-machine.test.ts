import { describe, expect, it } from "vitest";
import {
  BOOKING_STATUSES,
  BOOKING_TRANSITIONS,
  InvalidTransitionError,
  PAYMENT_STATUSES,
  PAYMENT_TRANSITIONS,
  assertBookingTransition,
  assertTransition,
  canBookingTransition,
  canTransition,
  isTerminalBookingStatus,
  isTerminalPaymentStatus,
  type BookingStatus,
  type PaymentStatus,
} from "./state-machine";

describe("PAYMENT_TRANSITIONS", () => {
  it("covers every payment status from the DB enum exactly once", () => {
    expect(Object.keys(PAYMENT_TRANSITIONS).sort()).toEqual([...PAYMENT_STATUSES].sort());
  });

  it("only points at valid statuses and never at itself", () => {
    for (const [from, targets] of Object.entries(PAYMENT_TRANSITIONS)) {
      for (const to of targets) {
        expect(PAYMENT_STATUSES).toContain(to);
        expect(to).not.toBe(from);
      }
      expect(new Set(targets).size).toBe(targets.length);
    }
  });

  it("allows every documented transition", () => {
    const allowed: Array<[PaymentStatus, PaymentStatus]> = [
      ["pending", "authorized"],
      ["pending", "held"],
      ["pending", "failed"],
      ["pending", "cancelled"],
      ["authorized", "held"],
      ["authorized", "failed"],
      ["authorized", "cancelled"],
      ["held", "released"],
      ["held", "partially_refunded"],
      ["held", "refunded"],
      ["held", "disputed"],
      ["released", "partially_refunded"],
      ["released", "refunded"],
      ["released", "disputed"],
      ["partially_refunded", "refunded"],
      ["partially_refunded", "disputed"],
      ["disputed", "held"],
      ["disputed", "released"],
      ["disputed", "partially_refunded"],
      ["disputed", "refunded"],
      ["failed", "pending"],
      ["failed", "cancelled"],
    ];
    for (const [from, to] of allowed) {
      expect(canTransition(from, to), `${from} -> ${to}`).toBe(true);
      expect(() => assertTransition(from, to)).not.toThrow();
    }
    // The table above is the complete allowed set.
    const total = Object.values(PAYMENT_TRANSITIONS).reduce((n, t) => n + t.length, 0);
    expect(total).toBe(allowed.length);
  });

  it("rejects a sample of disallowed transitions", () => {
    const disallowed: Array<[PaymentStatus, PaymentStatus]> = [
      ["pending", "released"],
      ["pending", "refunded"],
      ["authorized", "released"],
      ["held", "pending"],
      ["held", "authorized"],
      ["released", "held"],
      ["released", "pending"],
      ["refunded", "held"],
      ["refunded", "released"],
      ["cancelled", "pending"],
      ["cancelled", "held"],
      ["failed", "held"],
      ["failed", "released"],
      ["partially_refunded", "held"],
      ["disputed", "pending"],
      ["disputed", "cancelled"],
    ];
    for (const [from, to] of disallowed) {
      expect(canTransition(from, to), `${from} -> ${to}`).toBe(false);
    }
  });

  it("never allows a self-transition", () => {
    for (const s of PAYMENT_STATUSES) expect(canTransition(s, s)).toBe(false);
  });

  it("marks refunded and cancelled as terminal", () => {
    expect(PAYMENT_STATUSES.filter(isTerminalPaymentStatus).sort()).toEqual([
      "cancelled",
      "refunded",
    ]);
  });
});

describe("assertTransition", () => {
  it("throws a typed InvalidTransitionError with context", () => {
    let caught: unknown;
    try {
      assertTransition("released", "held");
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(InvalidTransitionError);
    expect(caught).toBeInstanceOf(Error);
    const err = caught as InvalidTransitionError;
    expect(err.name).toBe("InvalidTransitionError");
    expect(err.entity).toBe("payment");
    expect(err.from).toBe("released");
    expect(err.to).toBe("held");
    expect(err.message).toBe("Invalid payment transition: released -> held");
  });
});

describe("BOOKING_TRANSITIONS", () => {
  it("covers every booking status from the DB enum exactly once", () => {
    expect(Object.keys(BOOKING_TRANSITIONS).sort()).toEqual([...BOOKING_STATUSES].sort());
  });

  it("only points at valid statuses and never at itself", () => {
    for (const [from, targets] of Object.entries(BOOKING_TRANSITIONS)) {
      for (const to of targets) {
        expect(BOOKING_STATUSES).toContain(to);
        expect(to).not.toBe(from);
      }
    }
  });

  it("allows the happy path and every documented branch", () => {
    const allowed: Array<[BookingStatus, BookingStatus]> = [
      ["requested", "accepted"],
      ["requested", "cancelled"],
      ["accepted", "awaiting_payment"],
      ["accepted", "cancelled"],
      ["awaiting_payment", "confirmed"],
      ["awaiting_payment", "cancelled"],
      ["confirmed", "active"],
      ["confirmed", "disputed"],
      ["confirmed", "cancelled"],
      ["active", "completed"],
      ["active", "disputed"],
      ["active", "cancelled"],
      ["disputed", "active"],
      ["disputed", "completed"],
      ["disputed", "cancelled"],
    ];
    for (const [from, to] of allowed) {
      expect(canBookingTransition(from, to), `${from} -> ${to}`).toBe(true);
      expect(() => assertBookingTransition(from, to)).not.toThrow();
    }
    const total = Object.values(BOOKING_TRANSITIONS).reduce((n, t) => n + t.length, 0);
    expect(total).toBe(allowed.length);
  });

  it("rejects a sample of disallowed transitions", () => {
    const disallowed: Array<[BookingStatus, BookingStatus]> = [
      ["requested", "confirmed"],
      ["requested", "active"],
      ["accepted", "confirmed"],
      ["awaiting_payment", "active"],
      ["confirmed", "requested"],
      ["confirmed", "completed"],
      ["active", "confirmed"],
      ["completed", "active"],
      ["completed", "disputed"],
      ["cancelled", "requested"],
      ["cancelled", "active"],
      ["disputed", "requested"],
    ];
    for (const [from, to] of disallowed) {
      expect(canBookingTransition(from, to), `${from} -> ${to}`).toBe(false);
    }
  });

  it("throws a booking-scoped InvalidTransitionError", () => {
    expect(() => assertBookingTransition("completed", "active")).toThrow(InvalidTransitionError);
    try {
      assertBookingTransition("completed", "active");
    } catch (e) {
      expect((e as InvalidTransitionError).entity).toBe("booking");
      expect((e as InvalidTransitionError).message).toBe(
        "Invalid booking transition: completed -> active",
      );
    }
  });

  it("marks completed and cancelled as terminal", () => {
    expect(BOOKING_STATUSES.filter(isTerminalBookingStatus).sort()).toEqual([
      "cancelled",
      "completed",
    ]);
  });
});
