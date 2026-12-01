import { z } from "zod";
import { SEED_AMENITIES, SEED_CITIES } from "@/db/seed/data";
import type { GenderRestriction, RoomType } from "@/db/seed/data/types";

/**
 * One schema for the listing form, shared by react-hook-form (zodResolver)
 * and the submit path. Money is entered in whole dollars and converted to
 * cents in lib/host/listing-form.ts; the schema validates dollars.
 */

export const ROOM_TYPES = [
  "entire_place",
  "private_room",
  "shared_room",
] as const satisfies readonly RoomType[];
export const GENDER_RESTRICTIONS = [
  "any",
  "women_only",
  "men_only",
] as const satisfies readonly GenderRestriction[];

export const TERM_OPTIONS = [
  { value: "summer_2027", label: "Summer 2027" },
  { value: "fall_2027", label: "Fall 2027" },
] as const;

export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 6;
export const MIN_STAY_DAYS = 14;

const LAUNCH_CITY_SLUGS = SEED_CITIES.filter((c) => c.isLaunchCity).map((c) => c.slug);
const AMENITY_SLUGS = new Set(SEED_AMENITIES.map((a) => a.slug));
const TERM_VALUES = new Set<string>(TERM_OPTIONS.map((t) => t.value));
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isAllCaps(value: string) {
  const letters = value.replace(/[^a-z]/gi, "");
  return letters.length >= 4 && letters === letters.toUpperCase();
}

const photo = z.object({ id: z.string().min(1), alt: z.string().min(1) });

const dollars = (label: string) =>
  z
    .number({ error: `Enter the ${label} in dollars` })
    .min(1, `Enter the ${label} in dollars`)
    .max(50_000, `${label[0]?.toUpperCase()}${label.slice(1)} is above the $50,000 limit`)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
      message: "Use whole cents, like 1850 or 1850.50",
    });

export const listingFormSchema = z
  .object({
    // Basics
    title: z
      .string()
      .trim()
      .min(10, "Title needs at least 10 characters")
      .max(90, "Keep the title under 90 characters")
      .refine((v) => !v.includes("!"), "No exclamation marks in titles")
      .refine((v) => !isAllCaps(v), "No all-caps titles")
      .refine((v) => !/\$\s?\d/.test(v), "Leave the price out of the title; it has its own field"),
    description: z
      .string()
      .trim()
      .min(60, "Describe the place in at least 60 characters")
      .max(1200, "Keep the description under 1,200 characters"),

    // Location
    citySlug: z
      .string()
      .min(1, "Pick a city")
      .refine((v) => LAUNCH_CITY_SLUGS.includes(v), "Pick one of the launch cities"),
    neighborhood: z.string().trim().min(2, "Enter the neighborhood").max(60),
    addressLine1: z.string().trim().min(5, "Enter the street address").max(120),
    postalCode: z
      .string()
      .trim()
      .regex(/^\d{5}$/, "Enter a 5-digit ZIP code"),

    // Unit
    roomType: z.enum(ROOM_TYPES, { error: "Pick a room type" }),
    bedrooms: z
      .number({ error: "Enter the number of bedrooms" })
      .int("Whole bedrooms only")
      .min(0, "Enter 0 for a studio")
      .max(10, "Up to 10 bedrooms"),
    bathrooms: z
      .number({ error: "Enter the number of bathrooms" })
      .min(0.5, "At least a half bath")
      .max(10, "Up to 10 bathrooms")
      .refine((v) => Number.isInteger(v * 2), "Use half steps, like 1.5"),
    bedsAvailable: z
      .number({ error: "Enter how many beds are available" })
      .int("Whole beds only")
      .min(1, "At least one bed")
      .max(12, "Up to 12 beds"),
    maxOccupants: z
      .number({ error: "Enter the maximum number of people" })
      .int("Whole people only")
      .min(1, "At least one person")
      .max(12, "Up to 12 people"),
    furnished: z.boolean(),

    // Pricing and dates
    originalPriceDollars: z
      .number({ error: "Enter your current rent in dollars, or leave it blank" })
      .min(1)
      .max(50_000)
      .nullable(),
    priceDollars: dollars("monthly price"),
    depositDollars: dollars("deposit"),
    utilitiesIncluded: z.boolean(),
    availableFrom: z.string().regex(ISO_DATE, "Pick the first available day"),
    availableTo: z.string().regex(ISO_DATE, "Pick the last available day"),
    terms: z
      .array(z.string().refine((v) => TERM_VALUES.has(v), "Unknown term"))
      .min(1, "Pick at least one term"),

    // Rules
    genderRestriction: z.enum(GENDER_RESTRICTIONS, { error: "Pick who can book" }),
    houseRules: z.string().trim().max(600, "Keep house rules under 600 characters"),
    petsAllowed: z.boolean(),
    smokingAllowed: z.boolean(),
    allowsGroups: z.boolean(),
    amenities: z.array(z.string().refine((v) => AMENITY_SLUGS.has(v), "Unknown amenity")),

    // Photos
    photos: z
      .array(photo)
      .min(MIN_PHOTOS, `Pick at least ${MIN_PHOTOS} photos`)
      .max(MAX_PHOTOS, `Pick up to ${MAX_PHOTOS} photos`),
  })
  .superRefine((v, ctx) => {
    if (v.originalPriceDollars != null && v.priceDollars >= v.originalPriceDollars) {
      ctx.addIssue({
        code: "custom",
        path: ["priceDollars"],
        message: "The sublet price has to be below your current rent, or leave current rent blank",
      });
    }
    if (ISO_DATE.test(v.availableFrom) && ISO_DATE.test(v.availableTo)) {
      const from = Date.parse(`${v.availableFrom}T00:00:00Z`);
      const to = Date.parse(`${v.availableTo}T00:00:00Z`);
      const days = Math.round((to - from) / 86_400_000);
      if (days <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["availableTo"],
          message: "The last day has to be after the first day",
        });
      } else if (days < MIN_STAY_DAYS) {
        ctx.addIssue({
          code: "custom",
          path: ["availableTo"],
          message: `Make the place available for at least ${MIN_STAY_DAYS} days`,
        });
      }
    }
    if (v.bedsAvailable > v.maxOccupants) {
      ctx.addIssue({
        code: "custom",
        path: ["maxOccupants"],
        message: "Max people has to be at least the number of beds available",
      });
    }
  });

export type ListingFormValues = z.infer<typeof listingFormSchema>;

export type ListingStepKey =
  "basics" | "location" | "unit" | "pricing" | "photos" | "rules" | "review";

export const LISTING_STEPS: { key: ListingStepKey; label: string }[] = [
  { key: "basics", label: "Basics" },
  { key: "location", label: "Location" },
  { key: "unit", label: "Unit" },
  { key: "pricing", label: "Pricing and dates" },
  { key: "photos", label: "Photos" },
  { key: "rules", label: "Rules" },
  { key: "review", label: "Review" },
];

/** Fields validated before leaving each step. Review validates everything. */
export const STEP_FIELDS: Record<ListingStepKey, (keyof ListingFormValues)[]> = {
  basics: ["title", "description"],
  location: ["citySlug", "neighborhood", "addressLine1", "postalCode"],
  unit: ["roomType", "bedrooms", "bathrooms", "bedsAvailable", "maxOccupants", "furnished"],
  pricing: [
    "originalPriceDollars",
    "priceDollars",
    "depositDollars",
    "utilitiesIncluded",
    "availableFrom",
    "availableTo",
    "terms",
  ],
  photos: ["photos"],
  rules: [
    "genderRestriction",
    "houseRules",
    "petsAllowed",
    "smokingAllowed",
    "allowsGroups",
    "amenities",
  ],
  review: [],
};

export const DEFAULT_LISTING_VALUES: ListingFormValues = {
  title: "",
  description: "",
  citySlug: "",
  neighborhood: "",
  addressLine1: "",
  postalCode: "",
  roomType: "entire_place",
  bedrooms: 1,
  bathrooms: 1,
  bedsAvailable: 1,
  maxOccupants: 1,
  furnished: true,
  originalPriceDollars: null,
  priceDollars: 0,
  depositDollars: 0,
  utilitiesIncluded: false,
  availableFrom: "",
  availableTo: "",
  terms: ["summer_2027"],
  genderRestriction: "any",
  houseRules: "",
  petsAllowed: false,
  smokingAllowed: false,
  allowsGroups: false,
  amenities: [],
  photos: [],
};
