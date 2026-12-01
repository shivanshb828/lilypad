/**
 * Shared fixtures for lib/matching tests. The "worked example" below is the
 * one in docs/matching.md; the numbers there and in score.test.ts must agree.
 */
import type { MatchCandidate, MatchListing, PondContext } from "./types";

export const CITY_LA = "city-la";
export const CITY_SF = "city-sf";

/** Westwood. */
export const LISTING_LAT = 34.0633;
export const LISTING_LNG = -118.4456;
/** Santa Monica office. */
export const OFFICE_SM = { lat: 34.0195, lng: -118.4912 };
/** Culver City office. */
export const OFFICE_CC = { lat: 34.0211, lng: -118.3965 };

export function candidate(overrides: Partial<MatchCandidate> & { userId: string }): MatchCandidate {
  return {
    cityId: CITY_LA,
    checkIn: "2027-06-07",
    checkOut: "2027-08-27",
    dateFlexDays: 7,
    budgetMinCents: 150_000,
    budgetMaxCents: 200_000,
    companyId: "acme",
    officeId: "acme-sm",
    officeCityId: CITY_LA,
    officeLat: OFFICE_SM.lat,
    officeLng: OFFICE_SM.lng,
    maxCommuteMinutes: 45,
    commuteMode: "transit",
    gender: "woman",
    genderPreference: "any",
    bedroomPreference: "private_only",
    sleepSchedule: "flexible",
    cleanliness: 3,
    guests: 2,
    smoking: "never",
    updatedAt: "2027-03-01T00:00:00.000Z",
    ...overrides,
  };
}

export function listing(overrides: Partial<MatchListing> = {}): MatchListing {
  return {
    id: "listing-1",
    cityId: CITY_LA,
    bedrooms: 3,
    priceCents: 540_000,
    availableFrom: "2027-06-15",
    availableTo: "2027-08-31",
    minStayDays: 30,
    genderRestriction: "any",
    allowsGroups: true,
    lat: LISTING_LAT,
    lng: LISTING_LNG,
    ...overrides,
  };
}

export function pond(overrides: Partial<PondContext> = {}): PondContext {
  return {
    id: "pond-1",
    status: "forming",
    cityId: CITY_LA,
    listingId: null,
    targetSize: 3,
    checkIn: "2027-06-07",
    checkOut: "2027-08-27",
    budgetMinCents: 150_000,
    budgetMaxCents: 200_000,
    genderPreference: "any",
    createdAt: "2027-03-01T00:00:00.000Z",
    expiresAt: null,
    ...overrides,
  };
}

// Worked example from docs/matching.md -----------------------------------------

export const ana = candidate({
  userId: "ana",
  checkIn: "2027-06-07",
  checkOut: "2027-08-27",
  dateFlexDays: 7,
  budgetMinCents: 150_000,
  budgetMaxCents: 200_000,
  companyId: "acme",
  officeLat: OFFICE_SM.lat,
  officeLng: OFFICE_SM.lng,
  maxCommuteMinutes: 45,
  commuteMode: "transit",
  gender: "woman",
  sleepSchedule: "early",
  cleanliness: 4,
  guests: 2,
  smoking: "never",
  updatedAt: "2027-03-01T00:00:00.000Z",
});

export const ben = candidate({
  userId: "ben",
  checkIn: "2027-06-14",
  checkOut: "2027-09-03",
  dateFlexDays: 5,
  budgetMinCents: 160_000,
  budgetMaxCents: 220_000,
  companyId: "acme",
  officeLat: OFFICE_SM.lat,
  officeLng: OFFICE_SM.lng,
  maxCommuteMinutes: 40,
  commuteMode: "bike",
  gender: "man",
  sleepSchedule: "flexible",
  cleanliness: 3,
  guests: 3,
  smoking: "never",
  updatedAt: "2027-03-02T00:00:00.000Z",
});

export const chloe = candidate({
  userId: "chloe",
  checkIn: "2027-06-01",
  checkOut: "2027-08-20",
  dateFlexDays: 10,
  budgetMinCents: 140_000,
  budgetMaxCents: 190_000,
  companyId: "globex",
  officeId: "globex-cc",
  officeLat: OFFICE_CC.lat,
  officeLng: OFFICE_CC.lng,
  maxCommuteMinutes: 45,
  commuteMode: "drive",
  gender: "woman",
  sleepSchedule: "late",
  cleanliness: 4,
  guests: 2,
  smoking: "outside_only",
  updatedAt: "2027-03-03T00:00:00.000Z",
});

export const workedExampleListing = listing();
