/**
 * Lilypad seed loader.
 *
 *   pnpm db:seed            upsert all seed data (idempotent; safe to re-run)
 *   pnpm db:seed --reset    delete seeded rows and auth users first, then seed
 *
 * Reads .env.local (then .env) for DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL,
 * SUPABASE_SECRET_KEY, and the optional SEED_PASSWORD used for every seed
 * account (default "lilypad-dev-2026").
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { and, eq, inArray, like, sql, type Column } from "drizzle-orm";
import { unsplash } from "@/lib/images";
import type { Db } from "../index";
import * as schema from "../schema";
import {
  SEED_AMENITIES,
  SEED_CITIES,
  SEED_COMPANIES,
  SEED_LISTINGS,
  SEED_MATCHING_PREFERENCES,
  SEED_PONDS,
  SEED_UNIVERSITIES,
  SEED_USERS,
  type SeedListing,
  type SeedPond,
} from "./data";

const SEED_PASSWORD = process.env.SEED_PASSWORD ?? "lilypad-dev-2026";
const PUBLIC_JITTER_DEGREES = 0.0012;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function log(step: string, detail: string | number) {
  console.log(`[seed] ${step.padEnd(24)} ${detail}`);
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(`${name} is not set. Copy .env.example to .env.local and fill it in.`);
  return value;
}

/** FNV-1a 32-bit hash; deterministic across runs so jitter and codes are stable. */
function hash32(input: string): number {
  let h = 0x811c9dc5;
  for (const ch of input) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Map a hash to [-1, 1]. */
function unit(h: number): number {
  return (h / 0xffffffff) * 2 - 1;
}

function publicCoords(slug: string, lat: number, lng: number) {
  return {
    publicLat: Number((lat + unit(hash32(`${slug}:lat`)) * PUBLIC_JITTER_DEGREES).toFixed(6)),
    publicLng: Number((lng + unit(hash32(`${slug}:lng`)) * PUBLIC_JITTER_DEGREES).toFixed(6)),
  };
}

function inviteCode(companySlug: string, email: string): string {
  const prefix = companySlug.replace(/-/g, "").slice(0, 3).toUpperCase();
  const body = hash32(`${companySlug}:${email.toLowerCase()}`)
    .toString(36)
    .toUpperCase()
    .padStart(7, "0")
    .slice(0, 6);
  return `${prefix}-${body}`;
}

function daysAgo(days: number, hourOffset = 0): Date {
  return new Date(Date.now() - days * DAY_MS + hourOffset * HOUR_MS);
}

function isoToDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

/** `excluded.<column>` for ON CONFLICT DO UPDATE set clauses. */
function excluded(column: Column) {
  return sql.raw(`excluded.${column.name}`);
}

function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Seed reference missing: ${what}`);
  return value;
}

/** Split an amount into n integer shares; the first share absorbs the remainder. */
function splitCents(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  const remainder = total - base * parts;
  return Array.from({ length: parts }, (_, i) => (i === 0 ? base + remainder : base));
}

// ---------------------------------------------------------------------------
// Supabase Auth
// ---------------------------------------------------------------------------

function createAdminClient(): SupabaseClient {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** email (lowercase) -> auth user id, across every page of auth.users. */
async function listAuthUsersByEmail(supabase: SupabaseClient): Promise<Map<string, string>> {
  const byEmail = new Map<string, string>();
  const perPage = 1000;
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`listUsers failed: ${error.message}`);
    for (const user of data.users) {
      if (user.email) byEmail.set(user.email.toLowerCase(), user.id);
    }
    if (data.users.length < perPage) break;
  }
  return byEmail;
}

async function ensureAuthUser(
  supabase: SupabaseClient,
  existing: Map<string, string>,
  input: { email: string; fullName: string },
): Promise<{ id: string; created: boolean }> {
  const key = input.email.toLowerCase();
  const known = existing.get(key);
  if (known) return { id: known, created: false };

  const { data, error } = await supabase.auth.admin.createUser({
    email: input.email,
    password: SEED_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: input.fullName },
  });
  if (error) {
    if (error.code === "email_exists" || /already/i.test(error.message)) {
      // Raced or paginated past it; re-list and reuse.
      const refreshed = await listAuthUsersByEmail(supabase);
      const id = refreshed.get(key);
      if (id) {
        existing.set(key, id);
        return { id, created: false };
      }
    }
    throw new Error(`createUser(${input.email}) failed: ${error.message}`);
  }
  if (!data.user) throw new Error(`createUser(${input.email}) returned no user`);
  existing.set(key, data.user.id);
  return { id: data.user.id, created: true };
}

// ---------------------------------------------------------------------------
// Seed context (ids resolved as we go)
// ---------------------------------------------------------------------------

type Ctx = {
  db: Db;
  supabase: SupabaseClient;
  cityIds: Map<string, string>;
  universityIds: Map<string, string>;
  amenityIds: Map<string, string>;
  companyIds: Map<string, string>;
  /** `${companySlug}/${officeName}` -> office id */
  officeIds: Map<string, string>;
  employerAccountIds: Map<string, string>;
  /** invite email (lowercase) -> invite id */
  inviteIds: Map<string, string>;
  userIds: Map<string, string>;
  listingIds: Map<string, string>;
  pondIds: Map<string, string>;
};

const userByEmail = new Map(SEED_USERS.map((u) => [u.email.toLowerCase(), u]));
const listingBySlug = new Map(SEED_LISTINGS.map((l) => [l.slug, l]));

function officeKey(companySlug: string, officeName: string) {
  return `${companySlug}/${officeName}`;
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

async function seedCities(ctx: Ctx) {
  const rows = await ctx.db
    .insert(schema.cities)
    .values(
      SEED_CITIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        neighborhood: c.neighborhood,
        state: c.state,
        lat: c.lat,
        lng: c.lng,
        zoom: c.zoom,
        description: c.description,
        isLaunchCity: c.isLaunchCity,
        sortOrder: c.sortOrder,
      })),
    )
    .onConflictDoUpdate({
      target: schema.cities.slug,
      set: {
        name: excluded(schema.cities.name),
        neighborhood: excluded(schema.cities.neighborhood),
        state: excluded(schema.cities.state),
        lat: excluded(schema.cities.lat),
        lng: excluded(schema.cities.lng),
        zoom: excluded(schema.cities.zoom),
        description: excluded(schema.cities.description),
        isLaunchCity: excluded(schema.cities.isLaunchCity),
        sortOrder: excluded(schema.cities.sortOrder),
      },
    })
    .returning({ id: schema.cities.id, slug: schema.cities.slug });
  for (const row of rows) ctx.cityIds.set(row.slug, row.id);
  log("cities", rows.length);
}

async function seedUniversities(ctx: Ctx) {
  const rows = await ctx.db
    .insert(schema.universities)
    .values(
      SEED_UNIVERSITIES.map((u) => ({
        slug: u.slug,
        name: u.name,
        shortName: u.shortName,
        emailDomains: u.emailDomains,
        cityId: u.citySlug ? must(ctx.cityIds.get(u.citySlug), `city ${u.citySlug}`) : null,
        city: u.city,
        state: u.state,
        lat: u.lat,
        lng: u.lng,
      })),
    )
    .onConflictDoUpdate({
      target: schema.universities.slug,
      set: {
        name: excluded(schema.universities.name),
        shortName: excluded(schema.universities.shortName),
        emailDomains: excluded(schema.universities.emailDomains),
        cityId: excluded(schema.universities.cityId),
        city: excluded(schema.universities.city),
        state: excluded(schema.universities.state),
        lat: excluded(schema.universities.lat),
        lng: excluded(schema.universities.lng),
      },
    })
    .returning({ id: schema.universities.id, slug: schema.universities.slug });
  for (const row of rows) ctx.universityIds.set(row.slug, row.id);
  log("universities", rows.length);
}

async function seedAmenities(ctx: Ctx) {
  const rows = await ctx.db
    .insert(schema.amenities)
    .values(
      SEED_AMENITIES.map((a) => ({
        slug: a.slug,
        label: a.label,
        category: a.category,
        sortOrder: a.sortOrder,
      })),
    )
    .onConflictDoUpdate({
      target: schema.amenities.slug,
      set: {
        label: excluded(schema.amenities.label),
        category: excluded(schema.amenities.category),
        sortOrder: excluded(schema.amenities.sortOrder),
      },
    })
    .returning({ id: schema.amenities.id, slug: schema.amenities.slug });
  for (const row of rows) ctx.amenityIds.set(row.slug, row.id);
  log("amenities", rows.length);
}

async function seedCompanies(ctx: Ctx) {
  const rows = await ctx.db
    .insert(schema.companies)
    .values(
      SEED_COMPANIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        emailDomains: c.emailDomains,
        website: c.website,
      })),
    )
    .onConflictDoUpdate({
      target: schema.companies.slug,
      set: {
        name: excluded(schema.companies.name),
        emailDomains: excluded(schema.companies.emailDomains),
        website: excluded(schema.companies.website),
      },
    })
    .returning({ id: schema.companies.id, slug: schema.companies.slug });
  for (const row of rows) ctx.companyIds.set(row.slug, row.id);
  log("companies", rows.length);

  let officeCount = 0;
  for (const company of SEED_COMPANIES) {
    const companyId = must(ctx.companyIds.get(company.slug), `company ${company.slug}`);
    for (const office of company.offices) {
      const values = {
        companyId,
        name: office.name,
        addressLine1: office.addressLine1,
        cityId: must(ctx.cityIds.get(office.citySlug), `city ${office.citySlug}`),
        city: office.city,
        state: office.state,
        lat: office.lat,
        lng: office.lng,
      };
      const existing = await ctx.db
        .select({ id: schema.offices.id })
        .from(schema.offices)
        .where(and(eq(schema.offices.companyId, companyId), eq(schema.offices.name, office.name)))
        .limit(1);
      const found = existing[0];
      let id: string;
      if (found) {
        await ctx.db.update(schema.offices).set(values).where(eq(schema.offices.id, found.id));
        id = found.id;
      } else {
        const inserted = await ctx.db
          .insert(schema.offices)
          .values(values)
          .returning({ id: schema.offices.id });
        id = must(inserted[0], "inserted office").id;
      }
      ctx.officeIds.set(officeKey(company.slug, office.name), id);
      officeCount += 1;
    }
  }
  log("offices", officeCount);
}

async function seedUsers(ctx: Ctx) {
  const existingAuth = await listAuthUsersByEmail(ctx.supabase);
  let created = 0;
  let verificationCount = 0;

  for (const user of SEED_USERS) {
    const auth = await ensureAuthUser(ctx.supabase, existingAuth, {
      email: user.email,
      fullName: user.fullName,
    });
    if (auth.created) created += 1;
    ctx.userIds.set(user.username, auth.id);

    const profile = {
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      bio: user.bio,
      gender: user.gender,
      role: user.role,
      universityId: user.universitySlug
        ? must(ctx.universityIds.get(user.universitySlug), `university ${user.universitySlug}`)
        : null,
      companyId: user.companySlug
        ? must(ctx.companyIds.get(user.companySlug), `company ${user.companySlug}`)
        : null,
      isEduVerified: user.isEduVerified,
      isInternVerified: user.isInternVerified,
      onboardingCompletedAt: daysAgo(30),
    };
    // The handle_new_user trigger normally creates this row; the upsert covers
    // databases where the trigger is missing and updates everything else.
    await ctx.db
      .insert(schema.users)
      .values({ id: auth.id, ...profile })
      .onConflictDoUpdate({ target: schema.users.id, set: profile });

    const wanted: { type: "edu_email" | "employer_invite"; companySlug: string | null }[] = [];
    if (user.isEduVerified) wanted.push({ type: "edu_email", companySlug: null });
    if (user.isInternVerified)
      wanted.push({ type: "employer_invite", companySlug: user.companySlug });
    for (const v of wanted) {
      const existing = await ctx.db
        .select({ id: schema.verifications.id })
        .from(schema.verifications)
        .where(and(eq(schema.verifications.userId, auth.id), eq(schema.verifications.type, v.type)))
        .limit(1);
      if (existing[0]) continue;
      await ctx.db.insert(schema.verifications).values({
        userId: auth.id,
        type: v.type,
        status: "verified",
        email: v.type === "edu_email" ? user.email : null,
        universityId: v.type === "edu_email" ? profile.universityId : null,
        companyId: v.companySlug
          ? must(ctx.companyIds.get(v.companySlug), `company ${v.companySlug}`)
          : null,
        reviewedAt: daysAgo(29),
        metadata: { seed: true },
      });
      verificationCount += 1;
    }
  }
  log("auth users", `${SEED_USERS.length} (${created} created)`);
  log("verifications", verificationCount);
}

async function seedEmployers(ctx: Ctx) {
  let members = 0;
  let invites = 0;
  let stipends = 0;

  for (const company of SEED_COMPANIES) {
    const companyId = must(ctx.companyIds.get(company.slug), `company ${company.slug}`);
    const account = company.employerAccount;
    const accountValues = {
      companyId,
      name: account.name,
      billingEmail: account.billingEmail,
      defaultStipendCents: account.defaultStipendCents,
      programStartDate: account.programStartDate,
      programEndDate: account.programEndDate,
      settings: { seed: true },
    };
    const existingAccount = await ctx.db
      .select({ id: schema.employerAccounts.id })
      .from(schema.employerAccounts)
      .where(eq(schema.employerAccounts.companyId, companyId))
      .limit(1);
    let accountId: string;
    const foundAccount = existingAccount[0];
    if (foundAccount) {
      await ctx.db
        .update(schema.employerAccounts)
        .set(accountValues)
        .where(eq(schema.employerAccounts.id, foundAccount.id));
      accountId = foundAccount.id;
    } else {
      const inserted = await ctx.db
        .insert(schema.employerAccounts)
        .values(accountValues)
        .returning({ id: schema.employerAccounts.id });
      accountId = must(inserted[0], "inserted employer account").id;
    }
    ctx.employerAccountIds.set(company.slug, accountId);

    for (const [index, username] of account.adminUsernames.entries()) {
      const userId = must(ctx.userIds.get(username), `user ${username}`);
      const role = index === 0 ? "owner" : "admin";
      await ctx.db
        .insert(schema.employerMembers)
        .values({ employerAccountId: accountId, userId, role })
        .onConflictDoUpdate({
          target: [schema.employerMembers.employerAccountId, schema.employerMembers.userId],
          set: { role },
        });
      members += 1;
    }

    const invitedBy = account.adminUsernames[0]
      ? (ctx.userIds.get(account.adminUsernames[0]) ?? null)
      : null;
    for (const invite of company.invites) {
      const intern = userByEmail.get(invite.email.toLowerCase());
      const internUserId = intern
        ? must(ctx.userIds.get(intern.username), `user ${intern.username}`)
        : null;
      const accepted = Boolean(intern?.isInternVerified && intern.companySlug === company.slug);
      const inviteValues = {
        employerAccountId: accountId,
        email: invite.email,
        code: inviteCode(company.slug, invite.email),
        status: accepted ? ("accepted" as const) : ("pending" as const),
        cohort: invite.cohort,
        officeId: must(
          ctx.officeIds.get(officeKey(company.slug, invite.officeName)),
          `office ${invite.officeName}`,
        ),
        startDate: invite.startDate,
        endDate: invite.endDate,
        stipendCents: invite.stipendCents,
        invitedBy,
        internUserId: accepted ? internUserId : null,
        acceptedAt: accepted ? daysAgo(21) : null,
        expiresAt: isoToDate("2027-06-30"),
      };
      const rows = await ctx.db
        .insert(schema.internInvites)
        .values(inviteValues)
        .onConflictDoUpdate({
          target: schema.internInvites.code,
          set: {
            employerAccountId: inviteValues.employerAccountId,
            email: inviteValues.email,
            status: inviteValues.status,
            cohort: inviteValues.cohort,
            officeId: inviteValues.officeId,
            startDate: inviteValues.startDate,
            endDate: inviteValues.endDate,
            stipendCents: inviteValues.stipendCents,
            invitedBy: inviteValues.invitedBy,
            internUserId: inviteValues.internUserId,
            acceptedAt: inviteValues.acceptedAt,
            expiresAt: inviteValues.expiresAt,
          },
        })
        .returning({ id: schema.internInvites.id });
      const inviteId = must(rows[0], "upserted invite").id;
      ctx.inviteIds.set(invite.email.toLowerCase(), inviteId);
      invites += 1;

      if (!accepted || !internUserId) continue;
      const stipendValues = {
        employerAccountId: accountId,
        internUserId,
        inviteId,
        status: "pledged" as const,
        amountCents: invite.stipendCents,
        remainingCents: invite.stipendCents,
        expiresAt: isoToDate("2027-09-30"),
        restrictions: { applies_to: ["deposit", "first_month", "recurring_rent"] },
      };
      const existingStipend = await ctx.db
        .select({ id: schema.stipends.id })
        .from(schema.stipends)
        .where(eq(schema.stipends.inviteId, inviteId))
        .limit(1);
      const foundStipend = existingStipend[0];
      if (foundStipend) {
        await ctx.db
          .update(schema.stipends)
          .set(stipendValues)
          .where(eq(schema.stipends.id, foundStipend.id));
      } else {
        await ctx.db.insert(schema.stipends).values(stipendValues);
      }
      stipends += 1;
    }
  }
  log("employer accounts", SEED_COMPANIES.length);
  log("employer members", members);
  log("intern invites", invites);
  log("stipends (pledged)", stipends);
}

function listingRow(ctx: Ctx, listing: SeedListing) {
  const city = must(
    SEED_CITIES.find((c) => c.slug === listing.citySlug),
    `city ${listing.citySlug}`,
  );
  return {
    hostId: must(ctx.userIds.get(listing.hostUsername), `host ${listing.hostUsername}`),
    slug: listing.slug,
    title: listing.title,
    description: listing.description,
    status: "active" as const,
    addressLine1: listing.addressLine1,
    cityId: must(ctx.cityIds.get(listing.citySlug), `city ${listing.citySlug}`),
    city: city.name,
    state: city.state,
    postalCode: listing.postalCode,
    neighborhood: listing.neighborhood,
    lat: listing.lat,
    lng: listing.lng,
    ...publicCoords(listing.slug, listing.lat, listing.lng),
    nearestUniversityId: listing.nearestUniversitySlug
      ? must(
          ctx.universityIds.get(listing.nearestUniversitySlug),
          `university ${listing.nearestUniversitySlug}`,
        )
      : null,
    roomType: listing.roomType,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    bedsAvailable: listing.bedsAvailable,
    maxOccupants: listing.maxOccupants,
    furnished: listing.furnished,
    originalPriceCents: listing.originalPriceCents,
    priceCents: listing.priceCents,
    depositCents: listing.depositCents,
    utilitiesIncluded: listing.utilitiesIncluded,
    availableFrom: listing.availableFrom,
    availableTo: listing.availableTo,
    minStayDays: 30,
    terms: listing.terms,
    genderRestriction: listing.genderRestriction,
    houseRules: listing.houseRules,
    petsAllowed: listing.petsAllowed,
    smokingAllowed: listing.smokingAllowed,
    allowsGroups: listing.allowsGroups,
    isAddressVerified: true,
    leaseAllowsSublet: true,
    publishedAt: daysAgo(14 + (hash32(listing.slug) % 40)),
  };
}

async function seedListings(ctx: Ctx) {
  let photoCount = 0;
  let amenityCount = 0;

  for (const listing of SEED_LISTINGS) {
    const row = listingRow(ctx, listing);
    const { slug: _slug, publishedAt: _publishedAt, ...updatable } = row;
    const rows = await ctx.db
      .insert(schema.listings)
      .values(row)
      .onConflictDoUpdate({ target: schema.listings.slug, set: updatable })
      .returning({ id: schema.listings.id });
    const listingId = must(rows[0], `upserted listing ${listing.slug}`).id;
    ctx.listingIds.set(listing.slug, listingId);

    await ctx.db.delete(schema.listingPhotos).where(eq(schema.listingPhotos.listingId, listingId));
    await ctx.db.insert(schema.listingPhotos).values(
      listing.photos.map((photo, index) => ({
        listingId,
        storagePath: null,
        url: unsplash(photo.id, { w: 1600 }),
        alt: photo.alt,
        width: 1600,
        height: 1067,
        sortOrder: index,
        isCover: index === 0,
      })),
    );
    photoCount += listing.photos.length;

    await ctx.db
      .delete(schema.listingAmenities)
      .where(eq(schema.listingAmenities.listingId, listingId));
    await ctx.db.insert(schema.listingAmenities).values(
      listing.amenities.map((slug) => ({
        listingId,
        amenityId: must(ctx.amenityIds.get(slug), `amenity ${slug}`),
      })),
    );
    amenityCount += listing.amenities.length;
  }
  log("listings (active)", SEED_LISTINGS.length);
  log("listing photos", photoCount);
  log("listing amenities", amenityCount);
}

async function seedPonds(ctx: Ctx) {
  let memberCount = 0;
  for (const pond of SEED_PONDS) {
    const createdBy = must(
      ctx.userIds.get(pond.createdByUsername),
      `user ${pond.createdByUsername}`,
    );
    const values = {
      name: pond.name,
      createdBy,
      status: pond.status,
      cityId: must(ctx.cityIds.get(pond.citySlug), `city ${pond.citySlug}`),
      listingId: pond.listingSlug
        ? must(ctx.listingIds.get(pond.listingSlug), `listing ${pond.listingSlug}`)
        : null,
      targetSize: pond.targetSize,
      checkIn: pond.checkIn,
      checkOut: pond.checkOut,
      budgetMinCents: pond.budgetMinCents,
      budgetMaxCents: pond.budgetMaxCents,
      genderPreference: pond.genderPreference,
      isOpen: pond.status === "forming",
      acceptsSuggestions: pond.status === "forming",
      lockedAt: pond.status === "forming" ? null : daysAgo(10),
      reservedAt: pond.status === "reserved" ? daysAgo(6) : null,
      expiresAt: pond.status === "forming" ? isoToDate("2027-05-31") : null,
    };
    const existing = await ctx.db
      .select({ id: schema.ponds.id })
      .from(schema.ponds)
      .where(and(eq(schema.ponds.name, pond.name), eq(schema.ponds.createdBy, createdBy)))
      .limit(1);
    const found = existing[0];
    let pondId: string;
    if (found) {
      await ctx.db.update(schema.ponds).set(values).where(eq(schema.ponds.id, found.id));
      pondId = found.id;
    } else {
      const inserted = await ctx.db
        .insert(schema.ponds)
        .values(values)
        .returning({ id: schema.ponds.id });
      pondId = must(inserted[0], `inserted pond ${pond.name}`).id;
    }
    ctx.pondIds.set(pond.name, pondId);

    const listing = pond.listingSlug ? listingBySlug.get(pond.listingSlug) : undefined;
    const shares = listing ? splitCents(listing.priceCents, pond.targetSize) : null;
    for (const [index, member] of pond.members.entries()) {
      const memberValues = {
        role: member.role,
        status: member.status,
        matchScore: 70 + (hash32(`${pond.name}:${member.username}`) % 28),
        shareCents: shares && member.status === "accepted" ? (shares[index] ?? null) : null,
        roomLabel: shares && member.status === "accepted" ? `Bedroom ${index + 1}` : null,
        joinedAt: member.status === "accepted" ? daysAgo(20 - index) : null,
      };
      await ctx.db
        .insert(schema.pondMembers)
        .values({
          pondId,
          userId: must(ctx.userIds.get(member.username), `user ${member.username}`),
          ...memberValues,
        })
        .onConflictDoUpdate({
          target: [schema.pondMembers.pondId, schema.pondMembers.userId],
          set: memberValues,
        });
      memberCount += 1;
    }
  }
  log("ponds", SEED_PONDS.length);
  log("pond members", memberCount);
}

async function seedMatchingPreferences(ctx: Ctx) {
  for (const pref of SEED_MATCHING_PREFERENCES) {
    const values = {
      cityId: must(ctx.cityIds.get(pref.citySlug), `city ${pref.citySlug}`),
      checkIn: pref.checkIn,
      checkOut: pref.checkOut,
      dateFlexDays: pref.dateFlexDays,
      budgetMinCents: pref.budgetMinCents,
      budgetMaxCents: pref.budgetMaxCents,
      companyId: pref.companySlug
        ? must(ctx.companyIds.get(pref.companySlug), `company ${pref.companySlug}`)
        : null,
      officeId:
        pref.companySlug && pref.officeName
          ? must(
              ctx.officeIds.get(officeKey(pref.companySlug, pref.officeName)),
              `office ${pref.officeName}`,
            )
          : null,
      maxCommuteMinutes: pref.maxCommuteMinutes,
      commuteMode: pref.commuteMode,
      gender: pref.gender,
      genderPreference: pref.genderPreference,
      bedroomPreference: pref.bedroomPreference,
      sleepSchedule: pref.sleepSchedule,
      cleanliness: pref.cleanliness,
      guests: pref.guests,
      smoking: pref.smoking,
      isDiscoverable: true,
      introduction: pref.introduction,
    };
    await ctx.db
      .insert(schema.matchingPreferences)
      .values({ userId: must(ctx.userIds.get(pref.username), `user ${pref.username}`), ...values })
      .onConflictDoUpdate({ target: schema.matchingPreferences.userId, set: values });
  }
  log("matching preferences", SEED_MATCHING_PREFERENCES.length);
}

const SEED_SAVED: { username: string; listingSlug: string }[] = [
  { username: "arjun_mehta", listingSlug: "sunny-3-bed-kelton-ave-westwood" },
  { username: "arjun_mehta", listingSlug: "4-bed-house-midvale-ave-westwood" },
  { username: "chloe_dubois", listingSlug: "sunny-3-bed-kelton-ave-westwood" },
  { username: "chloe_dubois", listingSlug: "2-bed-landfair-ave-westwood-balcony" },
  { username: "leila_hassan", listingSlug: "3-bed-folsom-st-soma" },
  { username: "ravi_patel", listingSlug: "3-bed-e-7th-st-east-village" },
  { username: "natalie_rivera", listingSlug: "room-strathmore-dr-westwood-women" },
  { username: "ben_cohen", listingSlug: "room-n-damen-ave-wicker-park" },
];

async function seedSavedListings(ctx: Ctx) {
  await ctx.db
    .insert(schema.savedListings)
    .values(
      SEED_SAVED.map((s) => ({
        userId: must(ctx.userIds.get(s.username), `user ${s.username}`),
        listingId: must(ctx.listingIds.get(s.listingSlug), `listing ${s.listingSlug}`),
      })),
    )
    .onConflictDoNothing();
  log("saved listings", SEED_SAVED.length);
}

const SEED_CONVERSATIONS: {
  listingSlug: string;
  tenant: string;
  messages: { from: string; body: string }[];
}[] = [
  {
    listingSlug: "sunny-3-bed-kelton-ave-westwood",
    tenant: "arjun_mehta",
    messages: [
      {
        from: "arjun_mehta",
        body: "Hi Abigail, I am one of three Tidewater interns starting June 8. Is the Kelton place still open from June 12, and would you be okay with us moving in that weekend?",
      },
      {
        from: "abigail_hsu",
        body: "Hi Arjun, yes it is open. The 12th works; I fly out on the 11th. Are all three of you verified through Tidewater? That makes the deposit side easier.",
      },
      {
        from: "arjun_mehta",
        body: "Two of us are verified and the third is finishing the invite today. Is the second parking spot usable, or is it tandem only?",
      },
      {
        from: "abigail_hsu",
        body: "Tandem, so one car has to move for the other. Most summers the interns just alternate. Happy to do a video walkthrough this week if that helps.",
      },
    ],
  },
  {
    listingSlug: "3-bed-folsom-st-soma",
    tenant: "leila_hassan",
    messages: [
      {
        from: "leila_hassan",
        body: "Hi Lucas, our pond of three Northwind interns has locked in on your Folsom St place for June 7 to August 29. Before we reserve, is the desk in the third bedroom the same size as the others?",
      },
      {
        from: "lucas_meyer",
        body: "Hi Leila, it is a bit smaller, about a metre wide, but that room has the better window. I can swap it with the living room desk if you want.",
      },
      {
        from: "leila_hassan",
        body: "That would be great, thank you. We will send the reservation through Lilypad tonight.",
      },
    ],
  },
];

async function seedConversations(ctx: Ctx) {
  let created = 0;
  let messageCount = 0;
  for (const conv of SEED_CONVERSATIONS) {
    const listing = must(listingBySlug.get(conv.listingSlug), `listing ${conv.listingSlug}`);
    const listingId = must(ctx.listingIds.get(conv.listingSlug), `listing ${conv.listingSlug}`);
    const tenantId = must(ctx.userIds.get(conv.tenant), `user ${conv.tenant}`);
    const hostId = must(ctx.userIds.get(listing.hostUsername), `user ${listing.hostUsername}`);

    const existing = await ctx.db
      .select({ id: schema.conversations.id })
      .from(schema.conversations)
      .innerJoin(
        schema.conversationParticipants,
        eq(schema.conversationParticipants.conversationId, schema.conversations.id),
      )
      .where(
        and(
          eq(schema.conversations.listingId, listingId),
          eq(schema.conversationParticipants.userId, tenantId),
        ),
      )
      .limit(1);
    if (existing[0]) continue;

    const inserted = await ctx.db
      .insert(schema.conversations)
      .values({ listingId, subject: listing.title })
      .returning({ id: schema.conversations.id });
    const conversationId = must(inserted[0], "inserted conversation").id;
    const firstAt = daysAgo(9);
    await ctx.db.insert(schema.conversationParticipants).values([
      { conversationId, userId: tenantId, joinedAt: firstAt },
      { conversationId, userId: hostId, joinedAt: firstAt },
    ]);

    let lastAt = firstAt;
    let lastBody = "";
    const rows = conv.messages.map((m, index) => {
      lastAt = daysAgo(9, index * 5 + 2);
      lastBody = m.body;
      return {
        conversationId,
        senderId: must(ctx.userIds.get(m.from), `user ${m.from}`),
        body: m.body,
        createdAt: lastAt,
      };
    });
    await ctx.db.insert(schema.messages).values(rows);
    await ctx.db
      .update(schema.conversations)
      .set({ lastMessageAt: lastAt, lastMessagePreview: lastBody.slice(0, 120) })
      .where(eq(schema.conversations.id, conversationId));
    // The host has read everything; the tenant has not seen the last reply.
    await ctx.db
      .update(schema.conversationParticipants)
      .set({ lastReadAt: lastAt })
      .where(
        and(
          eq(schema.conversationParticipants.conversationId, conversationId),
          eq(schema.conversationParticipants.userId, hostId),
        ),
      );
    created += 1;
    messageCount += rows.length;
  }
  log("conversations", `${SEED_CONVERSATIONS.length} (${created} created)`);
  log("messages", messageCount);
}

async function seedBooking(ctx: Ctx) {
  const pond = must(
    SEED_PONDS.find(
      (p): p is SeedPond & { listingSlug: string } =>
        p.status === "reserved" && p.listingSlug !== null,
    ),
    "a reserved pond with a listing",
  );
  const listing = must(listingBySlug.get(pond.listingSlug), `listing ${pond.listingSlug}`);
  const listingId = must(ctx.listingIds.get(pond.listingSlug), `listing ${pond.listingSlug}`);
  const pondId = must(ctx.pondIds.get(pond.name), `pond ${pond.name}`);
  const hostId = must(ctx.userIds.get(listing.hostUsername), `user ${listing.hostUsername}`);
  const leadId = must(ctx.userIds.get(pond.createdByUsername), `user ${pond.createdByUsername}`);

  const existing = await ctx.db
    .select({ id: schema.bookings.id })
    .from(schema.bookings)
    .where(
      and(
        eq(schema.bookings.listingId, listingId),
        eq(schema.bookings.tenantId, leadId),
        eq(schema.bookings.checkIn, pond.checkIn),
      ),
    )
    .limit(1);
  if (existing[0]) {
    log("booking", "exists, skipped");
    return;
  }

  const members = pond.members.filter((m) => m.status === "accepted");
  const rentShares = splitCents(listing.priceCents, members.length);
  const depositShares = splitCents(listing.depositCents, members.length);
  const checkInAt = isoToDate(pond.checkIn);

  const inserted = await ctx.db
    .insert(schema.bookings)
    .values({
      listingId,
      hostId,
      tenantId: leadId,
      pondId,
      status: "confirmed",
      checkIn: pond.checkIn,
      checkOut: pond.checkOut,
      monthlyRentCents: listing.priceCents,
      depositCents: listing.depositCents,
      platformFeeBps: 600,
      requestMessage:
        "Three Harbor Health interns, all verified, June 7 to August 28. We can pay the deposit as soon as you accept.",
      hostRespondedAt: daysAgo(7),
      paymentDueAt: daysAgo(4),
      autoReleaseAt: new Date(checkInAt.getTime() + 48 * HOUR_MS),
    })
    .returning({ id: schema.bookings.id });
  const bookingId = must(inserted[0], "inserted booking").id;

  const shareRows = await ctx.db
    .insert(schema.bookingShares)
    .values(
      members.map((member, index) => ({
        bookingId,
        userId: must(ctx.userIds.get(member.username), `user ${member.username}`),
        monthlyShareCents: rentShares[index] ?? 0,
        depositShareCents: depositShares[index] ?? 0,
        roomLabel: `Bedroom ${index + 1}`,
      })),
    )
    .returning({
      id: schema.bookingShares.id,
      userId: schema.bookingShares.userId,
      depositShareCents: schema.bookingShares.depositShareCents,
    });

  for (const [index, share] of shareRows.entries()) {
    const member = must(members[index], "booking share member");
    await ctx.db
      .insert(schema.paymentIntents)
      .values({
        bookingId,
        bookingShareId: share.id,
        payerId: share.userId,
        kind: "deposit",
        status: "held",
        baseAmountCents: share.depositShareCents,
        platformFeeCents: 0,
        stipendAppliedCents: 0,
        chargedAmountCents: share.depositShareCents,
        hostAmountCents: share.depositShareCents,
        stripePaymentIntentId: null,
        idempotencyKey: `seed:deposit:${pond.listingSlug}:${member.username}`,
        authorizedAt: daysAgo(5),
        heldAt: daysAgo(5, 1),
        metadata: { seed: true },
      })
      .onConflictDoNothing({ target: schema.paymentIntents.idempotencyKey });
  }

  await ctx.db.insert(schema.listingAvailability).values({
    listingId,
    startDate: pond.checkIn,
    endDate: pond.checkOut,
    status: "booked",
    bookingId,
    note: "Seed booking",
  });

  log("booking (confirmed)", `1 with ${shareRows.length} shares`);
  log("payment intents (held)", shareRows.length);
}

// ---------------------------------------------------------------------------
// Reset
// ---------------------------------------------------------------------------

async function resetSeed(db: Db, supabase: SupabaseClient) {
  const listingSlugs = SEED_LISTINGS.map((l) => l.slug);
  const seedEmails = SEED_USERS.map((u) => u.email.toLowerCase());

  const listingIds = (
    await db
      .select({ id: schema.listings.id })
      .from(schema.listings)
      .where(inArray(schema.listings.slug, listingSlugs))
  ).map((r) => r.id);
  const userIds = (
    await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(inArray(sql`lower(${schema.users.email})`, seedEmails))
  ).map((r) => r.id);
  const companyIds = (
    await db
      .select({ id: schema.companies.id })
      .from(schema.companies)
      .where(
        inArray(
          schema.companies.slug,
          SEED_COMPANIES.map((c) => c.slug),
        ),
      )
  ).map((r) => r.id);
  const accountIds = companyIds.length
    ? (
        await db
          .select({ id: schema.employerAccounts.id })
          .from(schema.employerAccounts)
          .where(inArray(schema.employerAccounts.companyId, companyIds))
      ).map((r) => r.id)
    : [];
  const pondIds = userIds.length
    ? (
        await db
          .select({ id: schema.ponds.id })
          .from(schema.ponds)
          .where(inArray(schema.ponds.createdBy, userIds))
      ).map((r) => r.id)
    : [];

  const deleted = await db
    .delete(schema.paymentIntents)
    .where(like(schema.paymentIntents.idempotencyKey, "seed:%"))
    .returning({ id: schema.paymentIntents.id });
  log("reset payment intents", deleted.length);

  if (listingIds.length) {
    const b = await db
      .delete(schema.bookings)
      .where(inArray(schema.bookings.listingId, listingIds))
      .returning({ id: schema.bookings.id });
    log("reset bookings", b.length);
    const c = await db
      .delete(schema.conversations)
      .where(inArray(schema.conversations.listingId, listingIds))
      .returning({ id: schema.conversations.id });
    log("reset conversations", c.length);
  }
  if (pondIds.length) {
    await db.delete(schema.conversations).where(inArray(schema.conversations.pondId, pondIds));
    const p = await db
      .delete(schema.ponds)
      .where(inArray(schema.ponds.id, pondIds))
      .returning({ id: schema.ponds.id });
    log("reset ponds", p.length);
  }
  if (userIds.length) {
    const m = await db
      .delete(schema.matchingPreferences)
      .where(inArray(schema.matchingPreferences.userId, userIds))
      .returning({ userId: schema.matchingPreferences.userId });
    log("reset matching prefs", m.length);
    await db.delete(schema.savedListings).where(inArray(schema.savedListings.userId, userIds));
  }
  if (accountIds.length) {
    const s = await db
      .delete(schema.stipends)
      .where(inArray(schema.stipends.employerAccountId, accountIds))
      .returning({ id: schema.stipends.id });
    log("reset stipends", s.length);
  }
  if (companyIds.length) {
    // Cascades to offices, employer_accounts, employer_members, intern_invites.
    const c = await db
      .delete(schema.companies)
      .where(inArray(schema.companies.id, companyIds))
      .returning({ id: schema.companies.id });
    log("reset companies", c.length);
  }
  if (listingIds.length) {
    // Cascades to photos, amenities, availability, saved_listings.
    const l = await db
      .delete(schema.listings)
      .where(inArray(schema.listings.id, listingIds))
      .returning({ id: schema.listings.id });
    log("reset listings", l.length);
  }

  // Auth users cascade to public.users, verifications, and anything else keyed by user.
  const authByEmail = await listAuthUsersByEmail(supabase);
  let deletedUsers = 0;
  for (const email of seedEmails) {
    const id = authByEmail.get(email);
    if (!id) continue;
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) throw new Error(`deleteUser(${email}) failed: ${error.message}`);
    deletedUsers += 1;
  }
  log("reset auth users", deletedUsers);

  const u = await db
    .delete(schema.universities)
    .where(
      inArray(
        schema.universities.slug,
        SEED_UNIVERSITIES.map((x) => x.slug),
      ),
    )
    .returning({ id: schema.universities.id });
  log("reset universities", u.length);
  const a = await db
    .delete(schema.amenities)
    .where(
      inArray(
        schema.amenities.slug,
        SEED_AMENITIES.map((x) => x.slug),
      ),
    )
    .returning({ id: schema.amenities.id });
  log("reset amenities", a.length);
  const c = await db
    .delete(schema.cities)
    .where(
      inArray(
        schema.cities.slug,
        SEED_CITIES.map((x) => x.slug),
      ),
    )
    .returning({ id: schema.cities.id });
  log("reset cities", c.length);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const reset = process.argv.includes("--reset");
  requireEnv("DATABASE_URL");

  // db/index.ts reads DATABASE_URL at import time, so load it after dotenv ran.
  const { db } = await import("../index");
  const supabase = createAdminClient();

  const started = Date.now();
  console.log(
    `[seed] ${reset ? "reset + seed" : "seed"} starting (password for every seed account: ${SEED_PASSWORD})`,
  );

  if (reset) await resetSeed(db, supabase);

  const ctx: Ctx = {
    db,
    supabase,
    cityIds: new Map(),
    universityIds: new Map(),
    amenityIds: new Map(),
    companyIds: new Map(),
    officeIds: new Map(),
    employerAccountIds: new Map(),
    inviteIds: new Map(),
    userIds: new Map(),
    listingIds: new Map(),
    pondIds: new Map(),
  };

  await seedCities(ctx);
  await seedUniversities(ctx);
  await seedAmenities(ctx);
  await seedCompanies(ctx);
  await seedUsers(ctx);
  await seedEmployers(ctx);
  await seedListings(ctx);
  await seedPonds(ctx);
  await seedMatchingPreferences(ctx);
  await seedSavedListings(ctx);
  await seedConversations(ctx);
  await seedBooking(ctx);

  console.log(`[seed] done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

main()
  .then(() => {
    // db/index.ts owns the postgres client and does not export it, so exit
    // explicitly instead of waiting for the pool to drain.
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error("[seed] failed:", error);
    process.exit(1);
  });
