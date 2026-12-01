/**
 * Payment and booking state machines. Pure data plus two guards.
 *
 * Statuses are only advanced by webhook handlers, cron, or admin actions in
 * lib/payments, never from a client-submitted value. The transition tables
 * are documented in docs/payments.md; keep the two in sync.
 */

import { bookingStatusEnum, paymentStatusEnum } from "@/db/schema/enums";

export type PaymentStatus = (typeof paymentStatusEnum.enumValues)[number];
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];

export const PAYMENT_STATUSES: readonly PaymentStatus[] = paymentStatusEnum.enumValues;
export const BOOKING_STATUSES: readonly BookingStatus[] = bookingStatusEnum.enumValues;

export type TransitionMap<S extends string> = Readonly<Record<S, readonly S[]>>;

/**
 * from -> allowed next statuses. An empty list is a terminal state.
 *
 * - pending: PaymentIntent created, not yet confirmed by the payer.
 * - authorized: card authorized (manual capture) or paid, not yet captured/held.
 * - held: funds captured into the platform balance, waiting for move-in.
 * - released: Transfer to the host created.
 * - partially_refunded / refunded: Refund(s) issued; refunded is terminal.
 * - disputed: a Lilypad dispute or a Stripe chargeback is open; resolution
 *   moves it back to held/released or on to a refund state.
 * - failed: charge declined; a retry re-enters pending.
 * - cancelled: PaymentIntent cancelled before capture (terminal).
 */
export const PAYMENT_TRANSITIONS: TransitionMap<PaymentStatus> = {
  pending: ["authorized", "held", "failed", "cancelled"],
  authorized: ["held", "failed", "cancelled"],
  held: ["released", "partially_refunded", "refunded", "disputed"],
  released: ["partially_refunded", "refunded", "disputed"],
  partially_refunded: ["refunded", "disputed"],
  disputed: ["held", "released", "partially_refunded", "refunded"],
  refunded: [],
  failed: ["pending", "cancelled"],
  cancelled: [],
};

/**
 * Booking lifecycle. `disputed` is a parking state while a dispute is open;
 * resolution returns the booking to active/completed or cancels it.
 */
export const BOOKING_TRANSITIONS: TransitionMap<BookingStatus> = {
  requested: ["accepted", "cancelled"],
  accepted: ["awaiting_payment", "cancelled"],
  awaiting_payment: ["confirmed", "cancelled"],
  confirmed: ["active", "disputed", "cancelled"],
  active: ["completed", "disputed", "cancelled"],
  disputed: ["active", "completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export type TransitionEntity = "payment" | "booking";

export class InvalidTransitionError<S extends string = string> extends Error {
  override readonly name = "InvalidTransitionError";
  constructor(
    readonly entity: TransitionEntity,
    readonly from: S,
    readonly to: S,
  ) {
    super(`Invalid ${entity} transition: ${from} -> ${to}`);
  }
}

function canTransitionIn<S extends string>(map: TransitionMap<S>, from: S, to: S): boolean {
  const allowed: readonly S[] | undefined = map[from];
  return allowed !== undefined && allowed.includes(to);
}

export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return canTransitionIn(PAYMENT_TRANSITIONS, from, to);
}

export function assertTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransition(from, to)) throw new InvalidTransitionError("payment", from, to);
}

export function canBookingTransition(from: BookingStatus, to: BookingStatus): boolean {
  return canTransitionIn(BOOKING_TRANSITIONS, from, to);
}

export function assertBookingTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canBookingTransition(from, to)) throw new InvalidTransitionError("booking", from, to);
}

export function isTerminalPaymentStatus(status: PaymentStatus): boolean {
  return PAYMENT_TRANSITIONS[status].length === 0;
}

export function isTerminalBookingStatus(status: BookingStatus): boolean {
  return BOOKING_TRANSITIONS[status].length === 0;
}
