import { relations } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { timestamps } from "./_shared";
import {
  availabilityStatusEnum,
  genderRestrictionEnum,
  listingStatusEnum,
  roomTypeEnum,
} from "./enums";
import { cities, universities } from "./places";
import { users } from "./users";
import { bookings } from "./bookings";

export const listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    hostId: uuid("host_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** URL slug, unique. Generated from title + short id. */
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: listingStatusEnum("status").notNull().default("draft"),

    // Location. Full street address is private until a booking is accepted
    // (RLS exposes only the `*_public` view fields). `neighborhood` and
    // rounded coordinates are safe to show publicly.
    addressLine1: text("address_line1").notNull(),
    addressLine2: text("address_line2"),
    cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
    city: text("city").notNull(),
    state: text("state").notNull(),
    postalCode: text("postal_code").notNull(),
    neighborhood: text("neighborhood"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    /** Coordinates jittered ~150m for public map pins. */
    publicLat: doublePrecision("public_lat").notNull(),
    publicLng: doublePrecision("public_lng").notNull(),
    nearestUniversityId: uuid("nearest_university_id").references(() => universities.id, {
      onDelete: "set null",
    }),

    // Unit
    roomType: roomTypeEnum("room_type").notNull(),
    bedrooms: smallint("bedrooms").notNull(),
    bathrooms: doublePrecision("bathrooms").notNull(),
    /** Beds available in this listing (a 4-bed unit listed as a whole = 4). */
    bedsAvailable: smallint("beds_available").notNull().default(1),
    maxOccupants: smallint("max_occupants").notNull().default(1),
    furnished: boolean("furnished").notNull().default(true),
    squareFeet: integer("square_feet"),

    // Pricing (cents, USD). priceCents is the monthly sublet price.
    originalPriceCents: integer("original_price_cents"),
    priceCents: integer("price_cents").notNull(),
    depositCents: integer("deposit_cents").notNull().default(0),
    utilitiesIncluded: boolean("utilities_included").notNull().default(false),
    utilitiesEstimateCents: integer("utilities_estimate_cents"),

    // Dates
    availableFrom: date("available_from").notNull(),
    availableTo: date("available_to").notNull(),
    minStayDays: integer("min_stay_days").notNull().default(30),
    /** Term tags for filtering, e.g. ["summer_2027"]. */
    terms: text("terms").array().notNull().default([]),

    // Rules
    genderRestriction: genderRestrictionEnum("gender_restriction").notNull().default("any"),
    houseRules: text("house_rules"),
    petsAllowed: boolean("pets_allowed").notNull().default(false),
    smokingAllowed: boolean("smoking_allowed").notNull().default(false),
    /** Whether a pond (group) can reserve this unit together. */
    allowsGroups: boolean("allows_groups").notNull().default(true),

    // Trust
    isAddressVerified: boolean("is_address_verified").notNull().default(false),
    leaseAllowsSublet: boolean("lease_allows_sublet"),

    viewCount: integer("view_count").notNull().default(0),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("listings_slug_idx").on(t.slug),
    index("listings_host_idx").on(t.hostId),
    index("listings_city_idx").on(t.cityId),
    index("listings_status_idx").on(t.status),
    index("listings_dates_idx").on(t.availableFrom, t.availableTo),
    index("listings_price_idx").on(t.priceCents),
    index("listings_geo_idx").on(t.publicLat, t.publicLng),
    check("listings_price_positive", sql`${t.priceCents} > 0`),
    check("listings_dates_ordered", sql`${t.availableTo} > ${t.availableFrom}`),
    check("listings_bedrooms_nonneg", sql`${t.bedrooms} >= 0`),
  ],
);

export const listingPhotos = pgTable(
  "listing_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    /** Supabase Storage object path in the `listing-photos` bucket, or null for seed/Unsplash. */
    storagePath: text("storage_path"),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    width: integer("width"),
    height: integer("height"),
    sortOrder: smallint("sort_order").notNull().default(0),
    isCover: boolean("is_cover").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("listing_photos_listing_idx").on(t.listingId, t.sortOrder)],
);

export const amenities = pgTable(
  "amenities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    label: text("label").notNull(),
    /** "unit" | "building" | "neighborhood" */
    category: text("category").notNull().default("unit"),
    sortOrder: smallint("sort_order").notNull().default(100),
  },
  (t) => [uniqueIndex("amenities_slug_idx").on(t.slug)],
);

export const listingAmenities = pgTable(
  "listing_amenities",
  {
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    amenityId: uuid("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.listingId, t.amenityId] }),
    index("listing_amenities_amenity_idx").on(t.amenityId),
  ],
);

/**
 * Date ranges inside [availableFrom, availableTo] that are blocked or booked.
 * Anything not covered by a row is available.
 */
export const listingAvailability = pgTable(
  "listing_availability",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    status: availabilityStatusEnum("status").notNull().default("blocked"),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    note: text("note"),
    ...timestamps,
  },
  (t) => [
    index("listing_availability_listing_idx").on(t.listingId, t.startDate, t.endDate),
    check("listing_availability_ordered", sql`${t.endDate} >= ${t.startDate}`),
  ],
);

export const savedListings = pgTable(
  "saved_listings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.listingId] }),
    index("saved_listings_listing_idx").on(t.listingId),
  ],
);

export const listingsRelations = relations(listings, ({ one, many }) => ({
  host: one(users, { fields: [listings.hostId], references: [users.id] }),
  cityRef: one(cities, { fields: [listings.cityId], references: [cities.id] }),
  nearestUniversity: one(universities, {
    fields: [listings.nearestUniversityId],
    references: [universities.id],
  }),
  photos: many(listingPhotos),
  listingAmenities: many(listingAmenities),
  availability: many(listingAvailability),
  savedBy: many(savedListings),
}));

export const listingPhotosRelations = relations(listingPhotos, ({ one }) => ({
  listing: one(listings, { fields: [listingPhotos.listingId], references: [listings.id] }),
}));

export const amenitiesRelations = relations(amenities, ({ many }) => ({
  listingAmenities: many(listingAmenities),
}));

export const listingAmenitiesRelations = relations(listingAmenities, ({ one }) => ({
  listing: one(listings, { fields: [listingAmenities.listingId], references: [listings.id] }),
  amenity: one(amenities, { fields: [listingAmenities.amenityId], references: [amenities.id] }),
}));

export const listingAvailabilityRelations = relations(listingAvailability, ({ one }) => ({
  listing: one(listings, { fields: [listingAvailability.listingId], references: [listings.id] }),
  booking: one(bookings, { fields: [listingAvailability.bookingId], references: [bookings.id] }),
}));

export const savedListingsRelations = relations(savedListings, ({ one }) => ({
  user: one(users, { fields: [savedListings.userId], references: [users.id] }),
  listing: one(listings, { fields: [savedListings.listingId], references: [listings.id] }),
}));
