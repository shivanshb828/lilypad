import { describe, expect, it } from "vitest";
import {
  FORMING_TTL_DAYS,
  MIN_POND_SIZE,
  POND_TRANSITIONS,
  REPLACEMENT_WINDOW_HOURS,
  canLock,
  canTransition,
  formingExpiresAt,
  isExpired,
  onMemberLeft,
  onReplacementWindowExpired,
} from "./lifecycle";
import { ana, ben, candidate, chloe, listing, pond, workedExampleListing } from "./test-fixtures";
import type { PondStatus } from "./types";

const ALL: PondStatus[] = ["forming", "locked", "reserved", "booked", "dissolved"];
const NOW = "2027-05-01T10:00:00.000Z";
const ctx = (overrides: Partial<Parameters<typeof onMemberLeft>[3]> = {}) => ({
  leavingUserId: "chloe",
  leaverWasLead: false,
  listing: workedExampleListing,
  now: NOW,
  ...overrides,
});

describe("POND_TRANSITIONS and canTransition", () => {
  it("matches the transition table in docs/matching.md", () => {
    expect(POND_TRANSITIONS).toEqual({
      forming: ["locked", "dissolved"],
      locked: ["forming", "reserved", "dissolved"],
      reserved: ["locked", "forming", "booked", "dissolved"],
      booked: ["dissolved"],
      dissolved: [],
    });
  });

  it("never allows a self-transition or leaving dissolved", () => {
    for (const s of ALL) expect(canTransition(s, s)).toBe(false);
    for (const s of ALL) expect(canTransition("dissolved", s)).toBe(false);
  });

  it("allows only forward moves through the happy path and the documented unwinds", () => {
    expect(canTransition("forming", "locked")).toBe(true);
    expect(canTransition("locked", "reserved")).toBe(true);
    expect(canTransition("reserved", "booked")).toBe(true);
    expect(canTransition("locked", "forming")).toBe(true);
    expect(canTransition("reserved", "locked")).toBe(true);
    expect(canTransition("forming", "reserved")).toBe(false);
    expect(canTransition("forming", "booked")).toBe(false);
    expect(canTransition("booked", "reserved")).toBe(false);
    expect(canTransition("booked", "forming")).toBe(false);
  });
});

describe("canLock", () => {
  it("requires at least MIN_POND_SIZE members", () => {
    expect(MIN_POND_SIZE).toBe(2);
    const result = canLock([ana], null);
    expect(result).toEqual({ ok: false, reasons: ["below_minimum:1<2"] });
  });

  it("requires hard constraints to pass and reports them", () => {
    const smoker = candidate({ userId: "smoker", smoking: "ok" });
    expect(canLock([ana, smoker], null)).toEqual({ ok: false, reasons: ["smoking_conflict"] });
  });

  it("returns null shares without a listing and computed shares with one", () => {
    expect(canLock([ana, ben, chloe], null)).toEqual({ ok: true, shares: null });
    expect(canLock([ana, ben, chloe], workedExampleListing)).toEqual({
      ok: true,
      shares: { ana: 180_000, ben: 180_000, chloe: 180_000 },
    });
  });
});

describe("expiry", () => {
  it("computes the forming deadline from createdAt", () => {
    expect(FORMING_TTL_DAYS).toBe(21);
    expect(formingExpiresAt("2027-03-01T00:00:00.000Z")).toBe("2027-03-22T00:00:00.000Z");
  });

  it("expires only forming ponds, using expiresAt when set", () => {
    const p = pond({ createdAt: "2027-03-01T00:00:00.000Z", expiresAt: null });
    expect(isExpired(p, "2027-03-21T23:59:59.000Z")).toBe(false);
    expect(isExpired(p, "2027-03-22T00:00:01.000Z")).toBe(true);
    expect(
      isExpired(pond({ ...p, expiresAt: "2027-04-01T00:00:00.000Z" }), "2027-03-25T00:00:00.000Z"),
    ).toBe(false);
    for (const status of ["locked", "reserved", "booked", "dissolved"] as const) {
      expect(isExpired(pond({ ...p, status }), "2028-01-01T00:00:00.000Z")).toBe(false);
    }
  });
});

describe("onMemberLeft", () => {
  it("forming: removes the member, promotes a lead if needed, dissolves when empty", () => {
    expect(onMemberLeft(pond(), [ana, ben], "forming", ctx())).toEqual({
      type: "remove_member",
      newLeadUserId: null,
    });
    expect(
      onMemberLeft(
        pond(),
        [ben, chloe],
        "forming",
        ctx({ leavingUserId: "ana", leaverWasLead: true }),
      ),
    ).toEqual({
      type: "remove_member",
      newLeadUserId: "ben",
    });
    expect(onMemberLeft(pond(), [], "forming", ctx({ leaverWasLead: true }))).toEqual({
      type: "dissolve",
      reason: "no_members",
    });
  });

  it("locked: unlocks below the minimum and reopens suggestions", () => {
    expect(onMemberLeft(pond({ status: "locked" }), [ana], "locked", ctx())).toEqual({
      type: "unlock",
      reason: "below_minimum",
      reopenSuggestions: true,
      newLeadUserId: null,
    });
  });

  it("locked: recomputes shares when the remaining members can still afford the unit", () => {
    const cheap = listing({ priceCents: 380_000 });
    expect(
      onMemberLeft(pond({ status: "locked" }), [ana, ben], "locked", ctx({ listing: cheap })),
    ).toEqual({
      type: "recompute_shares",
      shares: { ana: 190_000, ben: 190_000 },
      newLeadUserId: null,
    });
    expect(
      onMemberLeft(pond({ status: "locked" }), [ana, ben], "locked", ctx({ listing: null })),
    ).toEqual({
      type: "recompute_shares",
      shares: null,
      newLeadUserId: null,
    });
  });

  it("locked: unlocks when the new shares exceed a budget", () => {
    // 540000 / 2 = 270000, above both maximums.
    expect(onMemberLeft(pond({ status: "locked" }), [ana, ben], "locked", ctx())).toEqual({
      type: "unlock",
      reason: "shares_over_budget",
      reopenSuggestions: true,
      newLeadUserId: null,
    });
  });

  it("reserved: opens a 48 hour replacement window from now", () => {
    expect(REPLACEMENT_WINDOW_HOURS).toBe(48);
    expect(onMemberLeft(pond({ status: "reserved" }), [ana, ben], "reserved", ctx())).toEqual({
      type: "open_replacement_window",
      deadline: "2027-05-03T10:00:00.000Z",
      newLeadUserId: null,
    });
  });

  it("booked: keeps the share obligation until the host approves a replacement", () => {
    expect(
      onMemberLeft(
        pond({ status: "booked" }),
        [ben, chloe],
        "booked",
        ctx({ leavingUserId: "ana", leaverWasLead: true }),
      ),
    ).toEqual({
      type: "hold_share_obligation",
      userId: "ana",
      requiresHostApproval: true,
      newLeadUserId: "ben",
    });
  });

  it("dissolved: no-op", () => {
    expect(onMemberLeft(pond({ status: "dissolved" }), [], "dissolved", ctx())).toEqual({
      type: "noop",
    });
  });
});

describe("onReplacementWindowExpired", () => {
  it("absorbs the share when every remaining member stays within budget", () => {
    const cheap = listing({ priceCents: 380_000 });
    expect(onReplacementWindowExpired([ana, ben], cheap)).toEqual({
      type: "absorb_share",
      shares: { ana: 190_000, ben: 190_000 },
      nextStatus: "reserved",
    });
  });

  it("withdraws the booking request and returns to locked when shares are over budget", () => {
    expect(onReplacementWindowExpired([ana, ben], workedExampleListing)).toEqual({
      type: "withdraw_booking_request",
      nextStatus: "locked",
    });
  });

  it("withdraws and returns to forming when below the minimum size", () => {
    expect(onReplacementWindowExpired([ana], listing({ priceCents: 180_000 }))).toEqual({
      type: "withdraw_booking_request",
      nextStatus: "forming",
    });
  });
});
