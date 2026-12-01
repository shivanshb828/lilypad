import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps } from "./_shared";
import {
  bedroomPreferenceEnum,
  commuteModeEnum,
  genderEnum,
  genderRestrictionEnum,
  pondMemberRoleEnum,
  pondMemberStatusEnum,
  pondStatusEnum,
  sleepScheduleEnum,
  smokingPreferenceEnum,
} from "./enums";
import { cities } from "./places";
import { companies, offices } from "./companies";
import { listings } from "./listings";
import { users } from "./users";

/**
 * A pond is a group of interns who want to rent a multi-bedroom unit
 * together. Lifecycle and scoring are described in docs/matching.md.
 */
export const ponds = pgTable(
  "ponds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: pondStatusEnum("status").notNull().default("forming"),
    cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
    /** Target unit once the pond has picked one. */
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "set null" }),
    targetSize: smallint("target_size").notNull().default(3),
    checkIn: date("check_in").notNull(),
    checkOut: date("check_out").notNull(),
    /** Per-person monthly budget window agreed by the group (cents). */
    budgetMinCents: integer("budget_min_cents").notNull(),
    budgetMaxCents: integer("budget_max_cents").notNull(),
    genderPreference: genderRestrictionEnum("gender_preference").notNull().default("any"),
    isOpen: boolean("is_open").notNull().default(true),
    /** Whether the matching engine may auto-suggest members. */
    acceptsSuggestions: boolean("accepts_suggestions").notNull().default(true),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    reservedAt: timestamp("reserved_at", { withTimezone: true }),
    dissolvedAt: timestamp("dissolved_at", { withTimezone: true }),
    /** Forming ponds expire if they never lock. */
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("ponds_city_idx").on(t.cityId),
    index("ponds_listing_idx").on(t.listingId),
    index("ponds_status_idx").on(t.status),
    index("ponds_dates_idx").on(t.checkIn, t.checkOut),
    check("ponds_dates_ordered", sql`${t.checkOut} > ${t.checkIn}`),
    check("ponds_budget_ordered", sql`${t.budgetMaxCents} >= ${t.budgetMinCents}`),
    check("ponds_size_range", sql`${t.targetSize} between 2 and 6`),
  ],
);

export const pondMembers = pgTable(
  "pond_members",
  {
    pondId: uuid("pond_id")
      .notNull()
      .references(() => ponds.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: pondMemberRoleEnum("role").notNull().default("member"),
    status: pondMemberStatusEnum("status").notNull().default("applied"),
    /** Match score at the time of suggestion/application, 0-100. */
    matchScore: smallint("match_score"),
    /** Agreed share of rent once the pond locks (cents). */
    shareCents: integer("share_cents"),
    roomLabel: text("room_label"),
    joinedAt: timestamp("joined_at", { withTimezone: true }),
    leftAt: timestamp("left_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.pondId, t.userId] }),
    index("pond_members_user_idx").on(t.userId),
  ],
);

/** What an intern wants. One row per user; drives the matching engine. */
export const matchingPreferences = pgTable(
  "matching_preferences",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
    checkIn: date("check_in"),
    checkOut: date("check_out"),
    /** How many days either side of the dates the user can flex. */
    dateFlexDays: smallint("date_flex_days").notNull().default(7),
    budgetMinCents: integer("budget_min_cents"),
    budgetMaxCents: integer("budget_max_cents"),
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "set null" }),
    officeId: uuid("office_id").references(() => offices.id, { onDelete: "set null" }),
    maxCommuteMinutes: smallint("max_commute_minutes").notNull().default(45),
    commuteMode: commuteModeEnum("commute_mode").notNull().default("transit"),
    gender: genderEnum("gender"),
    genderPreference: genderRestrictionEnum("gender_preference").notNull().default("any"),
    bedroomPreference: bedroomPreferenceEnum("bedroom_preference")
      .notNull()
      .default("private_only"),
    sleepSchedule: sleepScheduleEnum("sleep_schedule").notNull().default("flexible"),
    /** 1 = relaxed, 5 = very tidy. */
    cleanliness: smallint("cleanliness").notNull().default(3),
    /** 1 = rarely has guests, 5 = often. */
    guests: smallint("guests").notNull().default(2),
    smoking: smokingPreferenceEnum("smoking").notNull().default("never"),
    /** Opt-in: show me in match suggestions for others. */
    isDiscoverable: boolean("is_discoverable").notNull().default(true),
    introduction: text("introduction"),
    ...timestamps,
  },
  (t) => [
    index("matching_preferences_city_idx").on(t.cityId),
    index("matching_preferences_company_idx").on(t.companyId),
    check("matching_preferences_cleanliness_range", sql`${t.cleanliness} between 1 and 5`),
    check("matching_preferences_guests_range", sql`${t.guests} between 1 and 5`),
  ],
);

export const pondsRelations = relations(ponds, ({ one, many }) => ({
  creator: one(users, { fields: [ponds.createdBy], references: [users.id] }),
  city: one(cities, { fields: [ponds.cityId], references: [cities.id] }),
  listing: one(listings, { fields: [ponds.listingId], references: [listings.id] }),
  members: many(pondMembers),
}));

export const pondMembersRelations = relations(pondMembers, ({ one }) => ({
  pond: one(ponds, { fields: [pondMembers.pondId], references: [ponds.id] }),
  user: one(users, { fields: [pondMembers.userId], references: [users.id] }),
}));

export const matchingPreferencesRelations = relations(matchingPreferences, ({ one }) => ({
  user: one(users, { fields: [matchingPreferences.userId], references: [users.id] }),
  city: one(cities, { fields: [matchingPreferences.cityId], references: [cities.id] }),
  company: one(companies, { fields: [matchingPreferences.companyId], references: [companies.id] }),
  office: one(offices, { fields: [matchingPreferences.officeId], references: [offices.id] }),
}));
