import type Stripe from "stripe";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import {
  HANDLED_EVENT_TYPES,
  defaultHandlers,
  handleStripeEvent,
  isHandledEventType,
  type HandlerContext,
  type HandlerRegistry,
} from "./webhooks";

/**
 * Minimal fake of the two Drizzle call chains webhooks.ts uses:
 *   db.insert(t).values(v).onConflictDoNothing(c).returning(r)
 *   db.update(t).set(v).where(w)
 * It records what was written so tests can assert the webhook_events row.
 */
interface InsertCall {
  values: Record<string, unknown>;
}
interface UpdateCall {
  set: Record<string, unknown>;
}

function makeFakeDb(opts: { duplicate?: boolean } = {}) {
  const inserts: InsertCall[] = [];
  const updates: UpdateCall[] = [];
  const db = {
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        inserts.push({ values });
        return {
          onConflictDoNothing: () => ({
            returning: async () => (opts.duplicate ? [] : [{ id: values.id }]),
          }),
        };
      },
    }),
    update: () => ({
      set: (set: Record<string, unknown>) => {
        updates.push({ set });
        return { where: async () => undefined };
      },
    }),
  };
  return { db: db as unknown as Db, inserts, updates };
}

function makeEvent<T extends Stripe.Event["type"]>(
  type: T,
  object: Record<string, unknown>,
  extra: Partial<Pick<Stripe.Event, "account" | "id">> = {},
): Extract<Stripe.Event, { type: T }> {
  return {
    id: extra.id ?? `evt_${type.replace(/\./g, "_")}`,
    object: "event",
    api_version: "2026-11-18.endive",
    created: 1_780_000_000,
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type,
    data: { object },
    ...(extra.account ? { account: extra.account } : {}),
  } as unknown as Extract<Stripe.Event, { type: T }>;
}

const fixedNow = () => new Date("2026-06-15T12:00:00.000Z");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("HANDLED_EVENT_TYPES / isHandledEventType", () => {
  it("lists exactly the events documented in docs/payments.md", () => {
    expect([...HANDLED_EVENT_TYPES].sort()).toEqual(
      [
        "payment_intent.succeeded",
        "payment_intent.payment_failed",
        "payment_intent.canceled",
        "charge.refunded",
        "charge.dispute.created",
        "charge.dispute.closed",
        "transfer.created",
        "transfer.reversed",
        "account.updated",
        "payout.paid",
        "payout.failed",
      ].sort(),
    );
  });

  it("has a default handler for every handled type", () => {
    for (const type of HANDLED_EVENT_TYPES) {
      expect(typeof defaultHandlers[type]).toBe("function");
    }
  });

  it("recognises handled types and rejects others", () => {
    expect(isHandledEventType("payment_intent.succeeded")).toBe(true);
    expect(isHandledEventType("customer.created")).toBe(false);
    expect(isHandledEventType("")).toBe(false);
  });
});

describe("handleStripeEvent", () => {
  it("claims the event row, dispatches, and marks it processed", async () => {
    const { db, inserts, updates } = makeFakeDb();
    const handler = vi.fn<HandlerRegistry["payment_intent.succeeded"]>(async () => undefined);
    const event = makeEvent(
      "payment_intent.succeeded",
      { id: "pi_1", object: "payment_intent" },
      { id: "evt_1" },
    );

    const result = await handleStripeEvent(event, db, {
      now: fixedNow,
      handlers: { "payment_intent.succeeded": handler },
    });

    expect(result).toEqual({ status: "processed", handled: true });
    expect(inserts).toHaveLength(1);
    expect(inserts[0]?.values).toMatchObject({
      id: "evt_1",
      provider: "stripe",
      type: "payment_intent.succeeded",
      status: "received",
      receivedAt: fixedNow(),
    });
    expect(inserts[0]?.values.payload).toBe(event);
    expect(updates).toHaveLength(1);
    expect(updates[0]?.set).toEqual({ status: "processed", processedAt: fixedNow(), error: null });
    expect(handler).toHaveBeenCalledTimes(1);
    const [calledEvent, ctx] = handler.mock.calls[0] as [
      Stripe.PaymentIntentSucceededEvent,
      HandlerContext,
    ];
    expect(calledEvent).toBe(event);
    expect(ctx.db).toBe(db);
    expect(ctx.connectedAccountId).toBeNull();
    expect(ctx.now()).toEqual(fixedNow());
  });

  it("skips a duplicate delivery without dispatching or updating", async () => {
    const { db, inserts, updates } = makeFakeDb({ duplicate: true });
    const handler = vi.fn<HandlerRegistry["charge.refunded"]>(async () => undefined);
    const event = makeEvent("charge.refunded", { id: "ch_1", object: "charge" });

    const result = await handleStripeEvent(event, db, { handlers: { "charge.refunded": handler } });

    expect(result).toEqual({ status: "skipped", reason: "duplicate" });
    expect(inserts).toHaveLength(1);
    expect(updates).toHaveLength(0);
    expect(handler).not.toHaveBeenCalled();
  });

  it("marks unhandled event types processed with handled=false", async () => {
    const { db, updates } = makeFakeDb();
    const event = makeEvent("customer.created", { id: "cus_1", object: "customer" });

    const result = await handleStripeEvent(event, db, { now: fixedNow });

    expect(result).toEqual({ status: "processed", handled: false });
    expect(updates[0]?.set).toMatchObject({ status: "processed" });
  });

  it("marks the row failed and returns the error when a handler throws", async () => {
    const { db, updates } = makeFakeDb();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const handler = vi.fn<HandlerRegistry["transfer.created"]>(async () => {
      throw new Error("payout row not found");
    });
    const event = makeEvent(
      "transfer.created",
      { id: "tr_1", object: "transfer" },
      { id: "evt_fail" },
    );

    const result = await handleStripeEvent(event, db, {
      now: fixedNow,
      handlers: { "transfer.created": handler },
    });

    expect(result).toEqual({ status: "failed", error: "payout row not found" });
    expect(updates).toHaveLength(1);
    expect(updates[0]?.set).toEqual({
      status: "failed",
      processedAt: fixedNow(),
      error: "payout row not found",
    });
    expect(consoleError).toHaveBeenCalledWith(
      "[payments] webhook handler failed",
      expect.objectContaining({
        eventId: "evt_fail",
        type: "transfer.created",
        error: "payout row not found",
      }),
    );
  });

  it("stringifies non-Error throwables", async () => {
    const { db } = makeFakeDb();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const event = makeEvent("payout.failed", { id: "po_1", object: "payout" });

    const result = await handleStripeEvent(event, db, {
      handlers: {
        "payout.failed": async () => {
          throw "boom";
        },
      },
    });

    expect(result).toEqual({ status: "failed", error: "boom" });
  });

  it("passes the connected account id through for Connect events", async () => {
    const { db } = makeFakeDb();
    const handler = vi.fn<HandlerRegistry["account.updated"]>(async () => undefined);
    const event = makeEvent(
      "account.updated",
      { id: "acct_42", object: "account" },
      { account: "acct_42" },
    );

    await handleStripeEvent(event, db, { handlers: { "account.updated": handler } });

    const [, ctx] = handler.mock.calls[0] as [Stripe.AccountUpdatedEvent, HandlerContext];
    expect(ctx.connectedAccountId).toBe("acct_42");
  });

  it("routes every handled type to its own handler and nothing else", async () => {
    for (const type of HANDLED_EVENT_TYPES) {
      const { db } = makeFakeDb();
      const calls: string[] = [];
      const handlers = Object.fromEntries(
        HANDLED_EVENT_TYPES.map((t) => [t, async () => void calls.push(t)]),
      ) as unknown as HandlerRegistry;
      const event = makeEvent(type, { id: "obj", object: "x" }, { id: `evt_${type}` });

      const result = await handleStripeEvent(event, db, { handlers });

      expect(result).toEqual({ status: "processed", handled: true });
      expect(calls).toEqual([type]);
    }
  });

  it("default stubs resolve without touching the db", async () => {
    const { db, updates } = makeFakeDb();
    for (const type of HANDLED_EVENT_TYPES) {
      const event = makeEvent(type, { id: "obj", object: "x" }, { id: `evt_${type}` });
      const result = await handleStripeEvent(event, db, { now: fixedNow });
      expect(result).toEqual({ status: "processed", handled: true });
    }
    // One "processed" update per event, nothing else.
    expect(updates).toHaveLength(HANDLED_EVENT_TYPES.length);
    expect(updates.every((u) => u.set.status === "processed")).toBe(true);
  });
});
