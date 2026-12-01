import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { timestamps } from "./_shared";

/** Launch cities. Drives /cities/[slug] pages and search defaults. */
export const cities = pgTable(
  "cities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** Neighborhood-level label when the page is narrower than a city, e.g. "Westwood". */
    neighborhood: text("neighborhood"),
    state: text("state").notNull(),
    country: text("country").notNull().default("US"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    /** Default map zoom for the city page. */
    zoom: integer("zoom").notNull().default(12),
    heroImageUrl: text("hero_image_url"),
    description: text("description"),
    isLaunchCity: boolean("is_launch_city").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(100),
    ...timestamps,
  },
  (t) => [uniqueIndex("cities_slug_idx").on(t.slug)],
);

export const universities = pgTable(
  "universities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortName: text("short_name"),
    /** Email domains that verify as this university, e.g. ["ucla.edu", "g.ucla.edu"]. */
    emailDomains: text("email_domains").array().notNull().default([]),
    cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
    city: text("city").notNull(),
    state: text("state").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    logoUrl: text("logo_url"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("universities_slug_idx").on(t.slug),
    index("universities_city_idx").on(t.cityId),
  ],
);

export const citiesRelations = relations(cities, ({ many }) => ({
  universities: many(universities),
}));

export const universitiesRelations = relations(universities, ({ one }) => ({
  city: one(cities, { fields: [universities.cityId], references: [cities.id] }),
}));
