import { relations } from "drizzle-orm";
import {
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps } from "./_shared";
import { employerMemberRoleEnum, inviteStatusEnum, stipendStatusEnum } from "./enums";
import { cities } from "./places";
import { users } from "./users";
import { paymentIntents } from "./payments";

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** Email domains that count as this company for offer-letter checks, e.g. ["stripe.com"]. */
    emailDomains: text("email_domains").array().notNull().default([]),
    logoUrl: text("logo_url"),
    website: text("website"),
    ...timestamps,
  },
  (t) => [uniqueIndex("companies_slug_idx").on(t.slug)],
);

/** Office locations used for commute scoring in pond matching. */
export const offices = pgTable(
  "offices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    addressLine1: text("address_line1"),
    cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
    city: text("city").notNull(),
    state: text("state").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    ...timestamps,
  },
  (t) => [index("offices_company_idx").on(t.companyId), index("offices_city_idx").on(t.cityId)],
);

/**
 * An employer's Lilypad account (B2B). One company can have several, e.g. one
 * per summer program, but usually one.
 */
export const employerAccounts = pgTable(
  "employer_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    billingEmail: text("billing_email").notNull(),
    stripeCustomerId: text("stripe_customer_id"),
    /** Default stipend amount offered to each invited intern, in cents. */
    defaultStipendCents: integer("default_stipend_cents").notNull().default(0),
    programStartDate: date("program_start_date"),
    programEndDate: date("program_end_date"),
    settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    index("employer_accounts_company_idx").on(t.companyId),
    uniqueIndex("employer_accounts_stripe_customer_idx").on(t.stripeCustomerId),
  ],
);

export const employerMembers = pgTable(
  "employer_members",
  {
    employerAccountId: uuid("employer_account_id")
      .notNull()
      .references(() => employerAccounts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: employerMemberRoleEnum("role").notNull().default("admin"),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.employerAccountId, t.userId] }),
    index("employer_members_user_idx").on(t.userId),
  ],
);

export const internInvites = pgTable(
  "intern_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    employerAccountId: uuid("employer_account_id")
      .notNull()
      .references(() => employerAccounts.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    /** Short human-typeable code, also embedded in the invite link. */
    code: text("code").notNull(),
    status: inviteStatusEnum("status").notNull().default("pending"),
    cohort: text("cohort"),
    officeId: uuid("office_id").references(() => offices.id, { onDelete: "set null" }),
    startDate: date("start_date"),
    endDate: date("end_date"),
    stipendCents: integer("stipend_cents").notNull().default(0),
    invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
    internUserId: uuid("intern_user_id").references(() => users.id, { onDelete: "set null" }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("intern_invites_code_idx").on(t.code),
    index("intern_invites_employer_idx").on(t.employerAccountId),
    index("intern_invites_email_idx").on(t.email),
  ],
);

/**
 * Employer-funded housing money attached to one intern. Funded into the
 * platform balance via a `stipend_funding` payment intent, then applied to the
 * intern's bookings via stipend_allocations. See docs/payments.md.
 */
export const stipends = pgTable(
  "stipends",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    employerAccountId: uuid("employer_account_id")
      .notNull()
      .references(() => employerAccounts.id, { onDelete: "restrict" }),
    internUserId: uuid("intern_user_id").references(() => users.id, { onDelete: "set null" }),
    inviteId: uuid("invite_id").references(() => internInvites.id, { onDelete: "set null" }),
    status: stipendStatusEnum("status").notNull().default("pledged"),
    amountCents: integer("amount_cents").notNull(),
    remainingCents: integer("remaining_cents").notNull(),
    fundingPaymentIntentId: uuid("funding_payment_intent_id").references(() => paymentIntents.id, {
      onDelete: "set null",
    }),
    fundedAt: timestamp("funded_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** e.g. { "applies_to": ["deposit", "first_month", "recurring_rent"] } */
    restrictions: jsonb("restrictions").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    index("stipends_employer_idx").on(t.employerAccountId),
    index("stipends_intern_idx").on(t.internUserId),
  ],
);

/** Ledger of stipend money applied to a specific tenant payment. */
export const stipendAllocations = pgTable(
  "stipend_allocations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    stipendId: uuid("stipend_id")
      .notNull()
      .references(() => stipends.id, { onDelete: "restrict" }),
    paymentIntentId: uuid("payment_intent_id")
      .notNull()
      .references(() => paymentIntents.id, { onDelete: "restrict" }),
    amountCents: integer("amount_cents").notNull(),
    reversedAt: timestamp("reversed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("stipend_allocations_stipend_idx").on(t.stipendId),
    index("stipend_allocations_pi_idx").on(t.paymentIntentId),
  ],
);

export const companiesRelations = relations(companies, ({ many }) => ({
  offices: many(offices),
  employerAccounts: many(employerAccounts),
}));

export const officesRelations = relations(offices, ({ one }) => ({
  company: one(companies, { fields: [offices.companyId], references: [companies.id] }),
  city: one(cities, { fields: [offices.cityId], references: [cities.id] }),
}));

export const employerAccountsRelations = relations(employerAccounts, ({ one, many }) => ({
  company: one(companies, { fields: [employerAccounts.companyId], references: [companies.id] }),
  members: many(employerMembers),
  invites: many(internInvites),
  stipends: many(stipends),
}));

export const employerMembersRelations = relations(employerMembers, ({ one }) => ({
  employerAccount: one(employerAccounts, {
    fields: [employerMembers.employerAccountId],
    references: [employerAccounts.id],
  }),
  user: one(users, { fields: [employerMembers.userId], references: [users.id] }),
}));

export const internInvitesRelations = relations(internInvites, ({ one }) => ({
  employerAccount: one(employerAccounts, {
    fields: [internInvites.employerAccountId],
    references: [employerAccounts.id],
  }),
  office: one(offices, { fields: [internInvites.officeId], references: [offices.id] }),
  intern: one(users, { fields: [internInvites.internUserId], references: [users.id] }),
}));

export const stipendsRelations = relations(stipends, ({ one, many }) => ({
  employerAccount: one(employerAccounts, {
    fields: [stipends.employerAccountId],
    references: [employerAccounts.id],
  }),
  intern: one(users, { fields: [stipends.internUserId], references: [users.id] }),
  invite: one(internInvites, { fields: [stipends.inviteId], references: [internInvites.id] }),
  allocations: many(stipendAllocations),
}));

export const stipendAllocationsRelations = relations(stipendAllocations, ({ one }) => ({
  stipend: one(stipends, { fields: [stipendAllocations.stipendId], references: [stipends.id] }),
  paymentIntent: one(paymentIntents, {
    fields: [stipendAllocations.paymentIntentId],
    references: [paymentIntents.id],
  }),
}));
