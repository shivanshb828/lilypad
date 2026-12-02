/**
 * Plain-data seed types. Files in db/seed/data/ must not import the DB client
 * so the marketing homepage can render featured listings from them without a
 * database connection.
 */
import type { PlaceholderImage } from "@/lib/images";

export type RoomType = "entire_place" | "private_room" | "shared_room";
export type GenderRestriction = "any" | "women_only" | "men_only";

export type SeedCity = {
  slug: string;
  name: string;
  neighborhood: string | null;
  state: string;
  lat: number;
  lng: number;
  zoom: number;
  description: string;
  isLaunchCity: boolean;
  sortOrder: number;
};

export type SeedUniversity = {
  slug: string;
  name: string;
  shortName: string;
  emailDomains: string[];
  citySlug: string | null;
  city: string;
  state: string;
  lat: number;
  lng: number;
};

export type SeedAmenity = {
  slug: string;
  label: string;
  category: "unit" | "building" | "neighborhood";
  sortOrder: number;
};

export type SeedUser = {
  /** Stable key used by other seed files (e.g. listing.hostUsername). */
  username: string;
  email: string;
  fullName: string;
  role: "tenant" | "host" | "employer_admin" | "admin";
  universitySlug: string | null;
  companySlug: string | null;
  gender: "woman" | "man" | "nonbinary" | "prefer_not_to_say" | null;
  bio: string | null;
  isEduVerified: boolean;
  isInternVerified: boolean;
};

export type SeedListing = {
  slug: string;
  title: string;
  description: string;
  hostUsername: string;
  citySlug: string;
  neighborhood: string;
  addressLine1: string;
  postalCode: string;
  lat: number;
  lng: number;
  roomType: RoomType;
  bedrooms: number;
  bathrooms: number;
  bedsAvailable: number;
  maxOccupants: number;
  furnished: boolean;
  originalPriceCents: number | null;
  priceCents: number;
  depositCents: number;
  utilitiesIncluded: boolean;
  /** ISO dates, YYYY-MM-DD */
  availableFrom: string;
  availableTo: string;
  /** e.g. ["summer_2027"] */
  terms: string[];
  genderRestriction: GenderRestriction;
  houseRules: string | null;
  petsAllowed: boolean;
  smokingAllowed: boolean;
  allowsGroups: boolean;
  /** amenity slugs from db/seed/data/amenities.ts */
  amenities: string[];
  /** Entries from STUDENT_LISTING_IMAGES in lib/images.ts; first is the cover. */
  photos: PlaceholderImage[];
  nearestUniversitySlug: string | null;
  /** Shown on the marketing homepage. Pick 6. */
  featured?: boolean;
};

export type SeedCompany = {
  slug: string;
  name: string;
  emailDomains: string[];
  website: string;
  offices: {
    name: string;
    citySlug: string;
    city: string;
    state: string;
    addressLine1: string;
    lat: number;
    lng: number;
  }[];
  employerAccount: {
    name: string;
    billingEmail: string;
    defaultStipendCents: number;
    programStartDate: string;
    programEndDate: string;
    /** usernames from users.ts with role employer_admin */
    adminUsernames: string[];
  };
  invites: {
    email: string;
    cohort: string;
    officeName: string;
    startDate: string;
    endDate: string;
    stipendCents: number;
  }[];
};

export type SeedPond = {
  name: string;
  createdByUsername: string;
  citySlug: string;
  listingSlug: string | null;
  targetSize: number;
  checkIn: string;
  checkOut: string;
  budgetMinCents: number;
  budgetMaxCents: number;
  genderPreference: GenderRestriction;
  status: "forming" | "locked" | "reserved";
  members: {
    username: string;
    role: "lead" | "member";
    status: "accepted" | "applied" | "invited";
  }[];
};

export type SeedMatchingPreference = {
  username: string;
  citySlug: string;
  checkIn: string;
  checkOut: string;
  dateFlexDays: number;
  budgetMinCents: number;
  budgetMaxCents: number;
  companySlug: string | null;
  officeName: string | null;
  maxCommuteMinutes: number;
  commuteMode: "walk" | "bike" | "transit" | "drive";
  gender: "woman" | "man" | "nonbinary" | "prefer_not_to_say";
  genderPreference: GenderRestriction;
  bedroomPreference: "private_only" | "shared_ok";
  sleepSchedule: "early" | "flexible" | "late";
  cleanliness: 1 | 2 | 3 | 4 | 5;
  guests: 1 | 2 | 3 | 4 | 5;
  smoking: "never" | "outside_only" | "ok";
  introduction: string;
};
