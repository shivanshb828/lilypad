import { relations, sql } from "drizzle-orm";
import { check, date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_shared";
import { bookingStatusEnum } from "./enums";
import { listings } from "./listings";
import { ponds } from "./ponds";
import { users } from "./users";
import { paymentIntents } from "./payments";

/**
 * A stay. For a solo tenant there is one booking_share (the tenant). For a
 * pond booking there is one booking_share per accepted pond member and
 * `tenantId` is the pond lead. Money is tracked in payment_intents, which
 * always point at a booking_share.
 */
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "restrict" }),
    hostId: uuid("host_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    /** Primary tenant (or pond lead). */
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    pondId: uuid("pond_id").references(() => ponds.id, { onDelete: "set null" }),
    status: bookingStatusEnum("status").notNull().default("requested"),
    checkIn: date("check_in").notNull(),
    checkOut: date("check_out").notNull(),

    // Money snapshot at booking time (cents). Never recompute from the listing.
    monthlyRentCents: integer("monthly_rent_cents").notNull(),
    depositCents: integer("deposit_cents").notNull().default(0),
    /** Platform fee in basis points charged to the tenant side, e.g. 600 = 6%. */
    platformFeeBps: integer("platform_fee_bps").notNull().default(600),
    currency: text("currency").notNull().default("usd"),

    /** Tenant message to host with the request. */
    requestMessage: text("request_message"),
    hostRespondedAt: timestamp("host_responded_at", { withTimezone: true }),
    /** Deadline for the tenant to pay after host accepts. */
    paymentDueAt: timestamp("payment_due_at", { withTimezone: true }),
    /** Set when the tenant taps "I moved in" or the 48h window elapses. */
    moveInConfirmedAt: timestamp("move_in_confirmed_at", { withTimezone: true }),
    /** checkIn + 48h. A cron releases held funds at this time if no dispute is open. */
    autoReleaseAt: timestamp("auto_release_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledBy: uuid("cancelled_by").references(() => users.id, { onDelete: "set null" }),
    cancelReason: text("cancel_reason"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("bookings_listing_idx").on(t.listingId),
    index("bookings_tenant_idx").on(t.tenantId),
    index("bookings_host_idx").on(t.hostId),
    index("bookings_pond_idx").on(t.pondId),
    index("bookings_status_idx").on(t.status),
    index("bookings_auto_release_idx").on(t.autoReleaseAt),
    check("bookings_dates_ordered", sql`${t.checkOut} > ${t.checkIn}`),
    check("bookings_fee_bps_range", sql`${t.platformFeeBps} >= 0 and ${t.platformFeeBps} <= 2000`),
  ],
);

/** One payer's slice of a booking. Solo bookings have exactly one share at 100%. */
export const bookingShares = pgTable(
  "booking_shares",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    /** Share of monthly rent this person owes, in cents. Sum of shares = monthlyRentCents. */
    monthlyShareCents: integer("monthly_share_cents").notNull(),
    depositShareCents: integer("deposit_share_cents").notNull().default(0),
    /** Which bedroom this member takes, when the pond assigned rooms. */
    roomLabel: text("room_label"),
    ...timestamps,
  },
  (t) => [
    index("booking_shares_booking_idx").on(t.bookingId),
    index("booking_shares_user_idx").on(t.userId),
  ],
);

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  listing: one(listings, { fields: [bookings.listingId], references: [listings.id] }),
  host: one(users, {
    fields: [bookings.hostId],
    references: [users.id],
    relationName: "bookingHost",
  }),
  tenant: one(users, {
    fields: [bookings.tenantId],
    references: [users.id],
    relationName: "bookingTenant",
  }),
  pond: one(ponds, { fields: [bookings.pondId], references: [ponds.id] }),
  shares: many(bookingShares),
  paymentIntents: many(paymentIntents),
}));

export const bookingSharesRelations = relations(bookingShares, ({ one, many }) => ({
  booking: one(bookings, { fields: [bookingShares.bookingId], references: [bookings.id] }),
  user: one(users, { fields: [bookingShares.userId], references: [users.id] }),
  paymentIntents: many(paymentIntents),
}));
