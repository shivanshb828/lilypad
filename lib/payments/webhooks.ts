/**
 * Stripe webhook dispatcher.
 *
 * Idempotency rule (docs/payments.md, "Webhooks"): insert the event into
 * `webhook_events` keyed by Stripe's event id BEFORE doing anything else. A
 * conflict means a previous delivery already claimed it, so we return
 * "skipped" without touching money state. After the handler runs we mark the
 * row processed or failed; a failed row is retried by Stripe (we return 500).
 *
 * Per-event handlers below are typed stubs. The payments agent implements the
 * real mutations against payment_intents / payouts / bookings / disputes using
 * lib/payments/state-machine to guard every status change.
 */

import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import type { Db } from "@/db";
import { webhookEvents } from "@/db/schema/payments";

export const HANDLED_EVENT_TYPES = [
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
] as const;

export type HandledEventType = (typeof HANDLED_EVENT_TYPES)[number];
export type HandledEvent = Extract<Stripe.Event, { type: HandledEventType }>;

export function isHandledEventType(type: string): type is HandledEventType {
  return (HANDLED_EVENT_TYPES as readonly string[]).includes(type);
}

export interface HandlerContext {
  db: Db;
  /** Set for events delivered from a connected account (Connect endpoint). */
  connectedAccountId: string | null;
  /** Injectable clock for tests and deterministic timestamps. */
  now: () => Date;
}

export type EventHandler<T extends HandledEvent> = (event: T, ctx: HandlerContext) => Promise<void>;

export type HandleStripeEventResult =
  | { status: "processed"; handled: boolean }
  | { status: "skipped"; reason: "duplicate" }
  | { status: "failed"; error: string };

/** One handler per event type we act on, each receiving the narrowed event. */
export type HandlerRegistry = {
  [K in HandledEventType]: EventHandler<Extract<Stripe.Event, { type: K }>>;
};

export interface HandleStripeEventOptions {
  now?: () => Date;
  /** Override individual handlers (tests, or wiring real implementations). */
  handlers?: Partial<HandlerRegistry>;
}

function toJsonRecord(event: Stripe.Event): Record<string, unknown> {
  return event as unknown as Record<string, unknown>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Entry point called by app/api/webhooks/stripe/route.ts after signature
 * verification. Never throws for handler errors; returns `failed` instead so
 * the route can answer 500 and Stripe retries.
 */
export async function handleStripeEvent(
  event: Stripe.Event,
  db: Db,
  options: HandleStripeEventOptions = {},
): Promise<HandleStripeEventResult> {
  const now = options.now ?? (() => new Date());

  const claimed = await db
    .insert(webhookEvents)
    .values({
      id: event.id,
      provider: "stripe",
      type: event.type,
      status: "received",
      payload: toJsonRecord(event),
      receivedAt: now(),
    })
    .onConflictDoNothing({ target: webhookEvents.id })
    .returning({ id: webhookEvents.id });

  if (claimed.length === 0) {
    return { status: "skipped", reason: "duplicate" };
  }

  const ctx: HandlerContext = { db, connectedAccountId: event.account ?? null, now };
  const handlers: HandlerRegistry = { ...defaultHandlers, ...options.handlers };

  try {
    const handled = await dispatch(event, ctx, handlers);
    await db
      .update(webhookEvents)
      .set({ status: "processed", processedAt: now(), error: null })
      .where(eq(webhookEvents.id, event.id));
    return { status: "processed", handled };
  } catch (error) {
    const message = errorMessage(error);
    console.error("[payments] webhook handler failed", {
      eventId: event.id,
      type: event.type,
      error: message,
    });
    await db
      .update(webhookEvents)
      .set({ status: "failed", processedAt: now(), error: message })
      .where(eq(webhookEvents.id, event.id));
    return { status: "failed", error: message };
  }
}

/**
 * Routes an event to its handler. Returns false for event types we do not act
 * on. The switch (rather than a dynamic lookup) is what narrows `event` to the
 * right Stripe type for each handler.
 */
async function dispatch(
  event: Stripe.Event,
  ctx: HandlerContext,
  handlers: HandlerRegistry,
): Promise<boolean> {
  switch (event.type) {
    case "payment_intent.succeeded":
      await handlers["payment_intent.succeeded"](event, ctx);
      return true;
    case "payment_intent.payment_failed":
      await handlers["payment_intent.payment_failed"](event, ctx);
      return true;
    case "payment_intent.canceled":
      await handlers["payment_intent.canceled"](event, ctx);
      return true;
    case "charge.refunded":
      await handlers["charge.refunded"](event, ctx);
      return true;
    case "charge.dispute.created":
      await handlers["charge.dispute.created"](event, ctx);
      return true;
    case "charge.dispute.closed":
      await handlers["charge.dispute.closed"](event, ctx);
      return true;
    case "transfer.created":
      await handlers["transfer.created"](event, ctx);
      return true;
    case "transfer.reversed":
      await handlers["transfer.reversed"](event, ctx);
      return true;
    case "account.updated":
      await handlers["account.updated"](event, ctx);
      return true;
    case "payout.paid":
      await handlers["payout.paid"](event, ctx);
      return true;
    case "payout.failed":
      await handlers["payout.failed"](event, ctx);
      return true;
    default:
      return false;
  }
}

/*
 * ---- Per-event handlers ---------------------------------------------------
 * Each stub documents the exact mutation it must perform. Look up our row by
 * the Stripe id first; a missing row is a hard error (the event is for an
 * object we did not create), so throw and let the row be marked failed.
 */

/**
 * TODO(payments): look up payment_intents by stripe_payment_intent_id.
 * - kind deposit / first_month / recurring_rent: assertTransition(status, "held"),
 *   set heldAt, stripeChargeId = pi.latest_charge; if every share of the
 *   booking is held, move the booking awaiting_payment -> confirmed and set
 *   autoReleaseAt = checkIn + MOVE_IN_DISPUTE_WINDOW_HOURS.
 * - kind stipend_funding: mark the stipend funded, remainingCents = amountCents.
 */
export const onPaymentIntentSucceeded: EventHandler<Stripe.PaymentIntentSucceededEvent> = async (
  event,
  _ctx,
) => {
  void event.data.object.id;
};

/**
 * TODO(payments): assertTransition(status, "failed"); store
 * last_payment_error.code/message in failureCode/failureMessage. For
 * recurring_rent schedule the next retry (see docs/payments.md "Recurring
 * rent": +1d, +3d, +5d) and notify the tenant; after the last retry notify the
 * host and open the grace period.
 */
export const onPaymentIntentPaymentFailed: EventHandler<
  Stripe.PaymentIntentPaymentFailedEvent
> = async (event, _ctx) => {
  void event.data.object.id;
};

/**
 * TODO(payments): assertTransition(status, "cancelled"). If the booking is
 * awaiting_payment and the cancellation came from our pre-move-in
 * cancellation flow, leave the booking as-is (the action already moved it).
 */
export const onPaymentIntentCanceled: EventHandler<Stripe.PaymentIntentCanceledEvent> = async (
  event,
  _ctx,
) => {
  void event.data.object.id;
};

/**
 * TODO(payments): find payment_intents by stripe_charge_id; set
 * refundedCents = charge.amount_refunded; transition to refunded when
 * amount_refunded === amount, else partially_refunded. Reverse the matching
 * stipend_allocations (set reversedAt, add back to stipends.remainingCents)
 * before crediting any tenant portion.
 */
export const onChargeRefunded: EventHandler<Stripe.ChargeRefundedEvent> = async (event, _ctx) => {
  void event.data.object.id;
};

/**
 * TODO(payments): a card chargeback. Find the intent by stripe_charge_id,
 * assertTransition(status, "disputed"), insert a disputes row with reason
 * "chargeback" opened by the tenant, move the booking to disputed, and notify
 * admin. If a Transfer already went out, nothing is reversed yet; wait for
 * closed.
 */
export const onChargeDisputeCreated: EventHandler<Stripe.ChargeDisputeCreatedEvent> = async (
  event,
  _ctx,
) => {
  void event.data.object.id;
};

/**
 * TODO(payments): dispute.status "won" -> transition back to the pre-dispute
 * status (held or released); "lost" -> refunded, and if a payout exists create
 * a Transfer reversal for hostAmountCents. Resolve the disputes row.
 */
export const onChargeDisputeClosed: EventHandler<Stripe.ChargeDisputeClosedEvent> = async (
  event,
  _ctx,
) => {
  void event.data.object.id;
};

/**
 * TODO(payments): find payouts by stripe_transfer_id (or by transfer_group +
 * metadata.paymentIntentId if the row was created in the same request);
 * status scheduled -> processing; set the parent intent released with
 * releasedAt.
 */
export const onTransferCreated: EventHandler<Stripe.TransferCreatedEvent> = async (event, _ctx) => {
  void event.data.object.id;
};

/**
 * TODO(payments): payouts.status -> reversed, failureReason from the reversal;
 * only expected after a lost chargeback or an admin dispute resolution.
 */
export const onTransferReversed: EventHandler<Stripe.TransferReversedEvent> = async (
  event,
  _ctx,
) => {
  void event.data.object.id;
};

/**
 * TODO(payments): Connect account onboarding. Update the host's
 * stripe_connect_account_id row with charges_enabled / payouts_enabled /
 * requirements.currently_due so the host dashboard can show what is missing.
 */
export const onAccountUpdated: EventHandler<Stripe.AccountUpdatedEvent> = async (event, _ctx) => {
  void event.data.object.id;
};

/**
 * TODO(payments): Connect-account payout to the host's bank. Mark payouts rows
 * whose Transfer landed in this payout as paid (paidAt). Informational for
 * the host dashboard; our ledger already moved on transfer.created.
 */
export const onPayoutPaid: EventHandler<Stripe.PayoutPaidEvent> = async (event, _ctx) => {
  void event.data.object.id;
};

/**
 * TODO(payments): Connect-account payout failed (bad bank details). Set
 * payouts.status failed with failure_message and email the host to fix their
 * account; funds remain in the connected account balance.
 */
export const onPayoutFailed: EventHandler<Stripe.PayoutFailedEvent> = async (event, _ctx) => {
  void event.data.object.id;
};

/** Default wiring. Defined last so every handler const above is initialised. */
export const defaultHandlers: HandlerRegistry = {
  "payment_intent.succeeded": onPaymentIntentSucceeded,
  "payment_intent.payment_failed": onPaymentIntentPaymentFailed,
  "payment_intent.canceled": onPaymentIntentCanceled,
  "charge.refunded": onChargeRefunded,
  "charge.dispute.created": onChargeDisputeCreated,
  "charge.dispute.closed": onChargeDisputeClosed,
  "transfer.created": onTransferCreated,
  "transfer.reversed": onTransferReversed,
  "account.updated": onAccountUpdated,
  "payout.paid": onPayoutPaid,
  "payout.failed": onPayoutFailed,
};
