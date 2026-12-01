import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers, timestamps } from "./_shared";
import { genderEnum, userRoleEnum, verificationStatusEnum, verificationTypeEnum } from "./enums";
import { companies } from "./companies";
import { universities } from "./places";

/**
 * Public profile for every Supabase auth user. A row is created by the
 * `handle_new_user` trigger (see db/migrations/0001_rls_and_triggers.sql).
 * `id` always equals `auth.users.id`.
 */
export const users = pgTable(
  "users",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    username: text("username"),
    fullName: text("full_name"),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    phone: text("phone"),
    gender: genderEnum("gender"),
    role: userRoleEnum("role").notNull().default("tenant"),
    universityId: uuid("university_id").references(() => universities.id, { onDelete: "set null" }),
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "set null" }),
    /** Cached verification flags so lists and cards never need a join. */
    isEduVerified: boolean("is_edu_verified").notNull().default(false),
    isInternVerified: boolean("is_intern_verified").notNull().default(false),
    isIdentityVerified: boolean("is_identity_verified").notNull().default(false),
    /** Stripe Customer (tenants paying rent). */
    stripeCustomerId: text("stripe_customer_id"),
    /** Stripe Connect Express account (hosts receiving payouts). */
    stripeConnectAccountId: text("stripe_connect_account_id"),
    stripeConnectOnboarded: boolean("stripe_connect_onboarded").notNull().default(false),
    onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    deactivatedAt: timestamp("deactivated_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("users_email_idx").on(t.email),
    uniqueIndex("users_username_idx").on(t.username),
    uniqueIndex("users_stripe_customer_idx").on(t.stripeCustomerId),
    uniqueIndex("users_stripe_connect_idx").on(t.stripeConnectAccountId),
    index("users_university_idx").on(t.universityId),
    index("users_company_idx").on(t.companyId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: verificationTypeEnum("type").notNull(),
    status: verificationStatusEnum("status").notNull().default("pending"),
    /** The .edu address used for edu_email verification (may differ from login email). */
    email: text("email"),
    universityId: uuid("university_id").references(() => universities.id, { onDelete: "set null" }),
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "set null" }),
    /** Supabase Storage path for an uploaded offer letter or ID (private bucket). */
    documentPath: text("document_path"),
    /** Internship dates as extracted from offer letter or invite. */
    startDate: date("start_date"),
    endDate: date("end_date"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    index("verifications_user_idx").on(t.userId),
    index("verifications_status_idx").on(t.status),
  ],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  university: one(universities, { fields: [users.universityId], references: [universities.id] }),
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
  verifications: many(verifications),
}));

export const verificationsRelations = relations(verifications, ({ one }) => ({
  user: one(users, { fields: [verifications.userId], references: [users.id] }),
  university: one(universities, {
    fields: [verifications.universityId],
    references: [universities.id],
  }),
  company: one(companies, { fields: [verifications.companyId], references: [companies.id] }),
}));
