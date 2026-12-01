import { relations, sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps } from "./_shared";
import {
  disputeStatusEnum,
  paymentKindEnum,
  paymentStatusEnum,
  payoutStatusEnum,
  webhookStatusEnum,
} from "./enums";
import { bookings, bookingShares } from "./bookings";
import { users } from "./users";

/**
 * One Stripe PaymentIntent per charge we make. Status follows the state
 * machine in docs/payments.md and is only advanced by webhook handlers or
 * admin actions, never directly from the client.
 */
export const paymentIntents = pgTable(
  "payment_intents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "restrict" }),
    bookingShareId: uuid("booking_share_id").references(() => bookingShares.id, {
      onDelete: "restrict",
    }),
    /** Who is paying: the tenant, or the employer account owner for stipend_funding. */
    payerId: uuid("payer_id").references(() => users.id, { onDelete: "set null" }),
    kind: paymentKindEnum("kind").notNull(),
    status: paymentStatusEnum("status").notNull().default("pending"),
    currency: text("currency").notNull().default("usd"),

    /** What the tenant owes for this period before fees or stipends (cents). */
    baseAmountCents: integer("base_amount_cents").notNull(),
    /** Platform fee charged on top of base (cents). */
    platformFeeCents: integer("platform_fee_cents").notNull().default(0),
    /** Portion covered by an employer stipend (cents). */
    stipendAppliedCents: integer("stipend_applied_cents").notNull().default(0),
    /** Amount actually charged to the payer's card = base + fee - stipend. */
    chargedAmountCents: integer("charged_amount_cents").notNull(),
    /** Amount transferred to the host on release = base (Stripe fees come out of the platform fee). */
    hostAmountCents: integer("host_amount_cents").notNull(),
    refundedCents: integer("refunded_cents").notNull().default(0),

    /** Rent period this intent covers (null for deposit). */
    periodStart: date("period_start"),
    periodEnd: date("period_end"),

    stripePaymentIntentId: text("stripe_payment_intent_id"),
    stripeChargeId: text("stripe_charge_id"),
    stripeCustomerId: text("stripe_customer_id"),
    /** Idempotency key sent to Stripe. Deterministic: `${kind}:${bookingShareId}:${periodStart}`. */
    idempotencyKey: text("idempotency_key").notNull(),
    failureCode: text("failure_code"),
    failureMessage: text("failure_message"),

    authorizedAt: timestamp("authorized_at", { withTimezone: true }),
    heldAt: timestamp("held_at", { withTimezone: true }),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    /** Scheduled charge time for recurring_rent intents. */
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("payment_intents_idempotency_idx").on(t.idempotencyKey),
    uniqueIndex("payment_intents_stripe_pi_idx").on(t.stripePaymentIntentId),
    index("payment_intents_booking_idx").on(t.bookingId),
    index("payment_intents_share_idx").on(t.bookingShareId),
    index("payment_intents_payer_idx").on(t.payerId),
    index("payment_intents_status_idx").on(t.status),
    index("payment_intents_scheduled_idx").on(t.scheduledFor),
    check(
      "payment_intents_amounts_nonneg",
      sql`${t.baseAmountCents} >= 0 and ${t.chargedAmountCents} >= 0`,
    ),
  ],
);

/** A transfer of released funds to a host's Connect account. */
export const payouts = pgTable(
  "payouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    paymentIntentId: uuid("payment_intent_id").references(() => paymentIntents.id, {
      onDelete: "restrict",
    }),
    hostId: uuid("host_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: payoutStatusEnum("status").notNull().default("scheduled"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    stripeTransferId: text("stripe_transfer_id"),
    stripeConnectAccountId: text("stripe_connect_account_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    failureReason: text("failure_reason"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("payouts_idempotency_idx").on(t.idempotencyKey),
    uniqueIndex("payouts_stripe_transfer_idx").on(t.stripeTransferId),
    index("payouts_booking_idx").on(t.bookingId),
    index("payouts_host_idx").on(t.hostId),
    index("payouts_status_idx").on(t.status),
  ],
);

/**
 * Every Stripe webhook event we have seen, keyed by Stripe's event id. Insert
 * first, then process; a conflict means we already handled it (idempotency).
 */
export const webhookEvents = pgTable(
  "webhook_events",
  {
    /** Stripe event id, e.g. evt_1ABC... */
    id: text("id").primaryKey(),
    provider: text("provider").notNull().default("stripe"),
    type: text("type").notNull(),
    status: webhookStatusEnum("status").notNull().default("received"),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    error: text("error"),
    receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [
    index("webhook_events_type_idx").on(t.type),
    index("webhook_events_status_idx").on(t.status),
  ],
);

export const disputes = pgTable(
  "disputes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    paymentIntentId: uuid("payment_intent_id").references(() => paymentIntents.id, {
      onDelete: "set null",
    }),
    openedBy: uuid("opened_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    againstUserId: uuid("against_user_id").references(() => users.id, { onDelete: "set null" }),
    status: disputeStatusEnum("status").notNull().default("open"),
    /** e.g. "not_as_described", "could_not_access", "host_cancelled", "damage", "other" */
    reason: text("reason").notNull(),
    description: text("description").notNull(),
    /** Storage paths of evidence photos in the `dispute-evidence` bucket. */
    evidencePaths: text("evidence_paths").array().notNull().default([]),
    assignedAdminId: uuid("assigned_admin_id").references(() => users.id, { onDelete: "set null" }),
    resolution: text("resolution"),
    /** Cents refunded to tenant as part of resolution. */
    refundCents: integer("refund_cents").notNull().default(0),
    /** Cents released to host as part of resolution. */
    releaseCents: integer("release_cents").notNull().default(0),
    openedAt: timestamp("opened_at", { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("disputes_booking_idx").on(t.bookingId), index("disputes_status_idx").on(t.status)],
);

export const paymentIntentsRelations = relations(paymentIntents, ({ one, many }) => ({
  booking: one(bookings, { fields: [paymentIntents.bookingId], references: [bookings.id] }),
  bookingShare: one(bookingShares, {
    fields: [paymentIntents.bookingShareId],
    references: [bookingShares.id],
  }),
  payer: one(users, { fields: [paymentIntents.payerId], references: [users.id] }),
  payouts: many(payouts),
  disputes: many(disputes),
}));

export const payoutsRelations = relations(payouts, ({ one }) => ({
  booking: one(bookings, { fields: [payouts.bookingId], references: [bookings.id] }),
  paymentIntent: one(paymentIntents, {
    fields: [payouts.paymentIntentId],
    references: [paymentIntents.id],
  }),
  host: one(users, { fields: [payouts.hostId], references: [users.id] }),
}));

export const disputesRelations = relations(disputes, ({ one }) => ({
  booking: one(bookings, { fields: [disputes.bookingId], references: [bookings.id] }),
  paymentIntent: one(paymentIntents, {
    fields: [disputes.paymentIntentId],
    references: [paymentIntents.id],
  }),
  openedByUser: one(users, {
    fields: [disputes.openedBy],
    references: [users.id],
    relationName: "disputeOpener",
  }),
  againstUser: one(users, {
    fields: [disputes.againstUserId],
    references: [users.id],
    relationName: "disputeAgainst",
  }),
  assignedAdmin: one(users, {
    fields: [disputes.assignedAdminId],
    references: [users.id],
    relationName: "disputeAdmin",
  }),
}));
