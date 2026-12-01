import type { SeedAmenity } from "./types";

/** Filterable amenities. Slugs are stable keys used by listings.ts. */
export const SEED_AMENITIES: SeedAmenity[] = [
  { slug: "wifi", label: "Wi-Fi included", category: "unit", sortOrder: 10 },
  { slug: "in_unit_laundry", label: "In-unit laundry", category: "unit", sortOrder: 20 },
  {
    slug: "laundry_in_building",
    label: "Laundry in building",
    category: "building",
    sortOrder: 30,
  },
  { slug: "air_conditioning", label: "Air conditioning", category: "unit", sortOrder: 40 },
  { slug: "parking", label: "Parking spot", category: "building", sortOrder: 50 },
  { slug: "gym", label: "Gym", category: "building", sortOrder: 60 },
  { slug: "pool", label: "Pool", category: "building", sortOrder: 70 },
  { slug: "dishwasher", label: "Dishwasher", category: "unit", sortOrder: 80 },
  { slug: "furnished_kitchen", label: "Stocked kitchen", category: "unit", sortOrder: 90 },
  { slug: "desk", label: "Desk and chair", category: "unit", sortOrder: 100 },
  { slug: "private_bathroom", label: "Private bathroom", category: "unit", sortOrder: 110 },
  { slug: "elevator", label: "Elevator", category: "building", sortOrder: 120 },
  { slug: "doorman", label: "Doorman", category: "building", sortOrder: 130 },
  { slug: "bike_storage", label: "Bike storage", category: "building", sortOrder: 140 },
  { slug: "outdoor_space", label: "Balcony, patio, or yard", category: "unit", sortOrder: 150 },
  { slug: "pets_allowed", label: "Pets allowed", category: "unit", sortOrder: 160 },
  { slug: "utilities_included", label: "Utilities included", category: "unit", sortOrder: 170 },
  {
    slug: "near_transit",
    label: "Under 10 min to transit",
    category: "neighborhood",
    sortOrder: 180,
  },
];
