/**
 * Deterministic catalog generator. Emits the host users and listings for the
 * expansion cities and splices them into db/seed/data/users.ts and
 * db/seed/data/listings.ts below the "Generated" markers. The committed files
 * are plain data; this script only runs when the catalog needs regenerating.
 *
 *   pnpm exec tsx db/seed/data/generate/catalog.ts
 *   pnpm prettier --write db/seed
 *
 * Everything hand-written above the markers is left untouched, and the
 * generator reads it to avoid colliding usernames, emails, slugs, and pins.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_AMENITIES } from "../amenities";
import { SEED_CITIES } from "../cities";
import { SEED_UNIVERSITIES } from "../universities";
import { CITY_SPECS, type CitySpec, type NeighborhoodSpec } from "./city-data";
import {
  ABROAD,
  AWAY_CITIES,
  FIELD_SITES,
  FIRST_NAMES,
  HOMETOWNS,
  HOUSE_RULES,
  LAST_NAMES,
  PROGRAMS,
  ROOMMATES,
  SHARED_ROOMMATES,
  UNIT_FEATURES,
  type NamedGender,
} from "./names";

const SEED = 20270601;
const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const USERS_PATH = join(DATA_DIR, "users.ts");
const LISTINGS_PATH = join(DATA_DIR, "listings.ts");

const USERS_MARKER =
  "  // ===========================================================================\n" +
  "  // Generated hosts for the expansion cities. Produced by\n" +
  "  // db/seed/data/generate/catalog.ts; re-run it rather than editing by hand.\n" +
  "  // ===========================================================================\n";
const LISTINGS_MARKER =
  "  // ===========================================================================\n" +
  "  // Generated listings for the expansion cities. Produced by\n" +
  "  // db/seed/data/generate/catalog.ts; re-run it rather than editing by hand.\n" +
  "  // ===========================================================================\n";

// ---------------------------------------------------------------------------
// Deterministic randomness
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);

function chance(p: number) {
  return rand() < p;
}

function int(lo: number, hi: number) {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(rand() * items.length)];
  if (item === undefined) throw new Error("pick from empty list");
  return item;
}

function weighted<T>(items: readonly { value: T; weight: number }[]): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1]!.value;
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function roundTo(value: number, unit: number) {
  return Math.round(value / unit) * unit;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isoDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Existing hand-written data (read from the files, above the markers)
// ---------------------------------------------------------------------------

function handWrittenPart(source: string, marker: string) {
  const index = source.indexOf(marker);
  return index === -1 ? source : source.slice(0, index);
}

const usersSource = readFileSync(USERS_PATH, "utf8");
const listingsSource = readFileSync(LISTINGS_PATH, "utf8");
const usersHead = handWrittenPart(usersSource, USERS_MARKER);
const listingsHead = handWrittenPart(listingsSource, LISTINGS_MARKER);

const usedUsernames = new Set([...usersHead.matchAll(/username: "([^"]+)"/g)].map((m) => m[1]!));
const usedEmails = new Set(
  [...usersHead.matchAll(/email: "([^"]+)"/g)].map((m) => m[1]!.toLowerCase()),
);
const usedSlugs = new Set([...listingsHead.matchAll(/slug: "([^"]+)"/g)].map((m) => m[1]!));
const usedPins = new Set(
  [...listingsHead.matchAll(/lat: (-?\d+\.?\d*),\s*lng: (-?\d+\.?\d*)/g)].map(
    (m) => `${Number(m[1]).toFixed(4)},${Number(m[2]).toFixed(4)}`,
  ),
);

const universityBySlug = new Map(SEED_UNIVERSITIES.map((u) => [u.slug, u]));
const cityBySlug = new Map(SEED_CITIES.map((c) => [c.slug, c]));
const amenityOrder = new Map(SEED_AMENITIES.map((a, i) => [a.slug, i]));

// ---------------------------------------------------------------------------
// Hosts
// ---------------------------------------------------------------------------

type Host = {
  username: string;
  email: string;
  fullName: string;
  universitySlug: string;
  uniShort: string;
  gender: NamedGender;
  bio: string;
  /** "a second-year at UW in economics" */
  selfIntro: string;
  /** "interning in Austin from mid-June" */
  reasonClause: string;
  quota: number;
};

function normalizeCityName(name: string) {
  return name.replace(/[^a-z]/gi, "").toLowerCase();
}

/** Schools with no undergraduates, or whose students only live in the city as grads. */
const GRAD_ONLY: Record<string, string[]> = {
  ucsf: ["PhD student", "Med student"],
  stanford: ["PhD student", "First-year master's student", "Second-year master's student"],
};

function reasonFor(cityName: string, research: boolean) {
  const here = normalizeCityName(cityName);
  const away = () => {
    let candidate = pick(AWAY_CITIES);
    while (normalizeCityName(candidate) === here) candidate = pick(AWAY_CITIES);
    return candidate;
  };
  const kind = research
    ? weighted([
        { value: "research", weight: 5 },
        { value: "fellowship", weight: 4 },
        { value: "field", weight: 3 },
        { value: "abroad", weight: 2 },
        { value: "intern2", weight: 2 },
      ] as const)
    : weighted([
        { value: "intern", weight: 5 },
        { value: "intern2", weight: 3 },
        { value: "home", weight: 4 },
        { value: "abroad", weight: 3 },
        { value: "research", weight: 2 },
        { value: "coop", weight: 2 },
        { value: "fellowship", weight: 2 },
        { value: "field", weight: 1 },
        { value: "family", weight: 1 },
        { value: "camp", weight: 1 },
      ] as const);
  switch (kind) {
    case "intern": {
      const x = away();
      return {
        bio: `Interning in ${x} from mid-June, back for the fall semester.`,
        clause: `interning in ${x} from mid-June`,
      };
    }
    case "intern2": {
      const x = away();
      return {
        bio: `Summer internship in ${x}; my lease runs through September, so the dates are flexible on the back end.`,
        clause: `starting a summer internship in ${x}`,
      };
    }
    case "home": {
      const h = pick(HOMETOWNS);
      return {
        bio: `Going home to ${h} for the summer, back the last week of August.`,
        clause: `going home to ${h} for the summer`,
      };
    }
    case "abroad": {
      const a = pick(ABROAD);
      return {
        bio: `Studying abroad in ${a} from June through August, so my place is empty.`,
        clause: `studying abroad in ${a} from June through August`,
      };
    }
    case "research": {
      const x = away();
      return {
        bio: `Spending the summer at a research position in ${x} and subletting while I am gone.`,
        clause: `spending the summer at a research position in ${x}`,
      };
    }
    case "coop": {
      const x = away();
      return {
        bio: `On a co-op in ${x} through mid-September and keeping my lease for the fall.`,
        clause: `on a co-op in ${x} through mid-September`,
      };
    }
    case "fellowship": {
      const x = away();
      return {
        bio: `Summer fellowship in ${x}; back the first week of September.`,
        clause: `doing a summer fellowship in ${x}`,
      };
    }
    case "field": {
      const f = pick(FIELD_SITES);
      return {
        bio: `Field research in ${f} from late May to late August.`,
        clause: `doing field research in ${f} from late May to late August`,
      };
    }
    case "family": {
      const h = pick(HOMETOWNS);
      return {
        bio: `Helping with the family business in ${h} until September; my roommates and I are subletting the whole place.`,
        clause: `helping with the family business in ${h} until September`,
      };
    }
    case "camp": {
      const f = pick(FIELD_SITES);
      return {
        bio: `Working at a summer camp in ${f} and back for the fall semester.`,
        clause: `working at a summer camp in ${f}`,
      };
    }
  }
}

function lowerYear(year: string) {
  if (/^(PhD|MBA)/.test(year)) return year;
  return year.charAt(0).toLowerCase() + year.slice(1);
}

function article(word: string) {
  return /^(MBA|[aeiou])/i.test(word) ? "an" : "a";
}

function makeHost(spec: CitySpec, index: number, quota: number): Host {
  const universitySlug = spec.hostUniversities[index % spec.hostUniversities.length]!;
  const university = universityBySlug.get(universitySlug);
  if (!university) throw new Error(`unknown university ${universitySlug}`);
  const city = cityBySlug.get(spec.slug);
  if (!city) throw new Error(`unknown city ${spec.slug}`);

  let first = pick(FIRST_NAMES);
  let last = pick(LAST_NAMES);
  let username = `${slugify(first.name).replace(/-/g, "_")}_${slugify(last).replace(/-/g, "_")}`;
  let tries = 0;
  while (usedUsernames.has(username)) {
    first = pick(FIRST_NAMES);
    last = pick(LAST_NAMES);
    username = `${slugify(first.name).replace(/-/g, "_")}_${slugify(last).replace(/-/g, "_")}`;
    tries += 1;
    if (tries > 500) throw new Error("ran out of unique names");
  }
  usedUsernames.add(username);
  const domain = university.emailDomains[0]!;
  const email = `${slugify(first.name)}.${slugify(last)}@${domain}`.replace(/-/g, "");
  if (usedEmails.has(email.toLowerCase())) throw new Error(`duplicate email ${email}`);
  usedEmails.add(email.toLowerCase());

  const allowedYears = GRAD_ONLY[universitySlug];
  const program = pick(
    allowedYears ? PROGRAMS.filter((p) => allowedYears.includes(p.year)) : PROGRAMS,
  );
  const field = pick(program.fields);
  const singleField = program.fields.length === 1;
  const reason = reasonFor(city.name, /^(PhD|Med)/.test(program.year));
  const uniShort = university.shortName;

  const bioLead = singleField
    ? `${program.year} at ${uniShort}.`
    : pick([
        `${program.year} at ${uniShort} studying ${field}.`,
        `${uniShort} ${lowerYear(program.year)}, ${field}.`,
        `${program.year} in ${field} at ${uniShort}.`,
      ]);
  const yearLower = lowerYear(program.year);
  const selfIntro = singleField
    ? `${article(yearLower)} ${yearLower} at ${uniShort}`
    : `${article(yearLower)} ${yearLower} at ${uniShort} in ${field}`;

  return {
    username,
    email,
    fullName: `${first.name} ${last}`,
    universitySlug,
    uniShort,
    gender: first.gender,
    bio: `${bioLead} ${reason.bio}`,
    selfIntro,
    reasonClause: reason.clause,
    quota,
  };
}

function hostQuotas(count: number) {
  const hosts = Math.max(1, Math.ceil(count / 2.5));
  const base = Math.floor(count / hosts);
  const extra = count - base * hosts;
  const quotas: number[] = [];
  for (let i = 0; i < hosts; i += 1) quotas.push(base + (i >= hosts - extra ? 1 : 0));
  if (quotas.some((q) => q > 3)) throw new Error(`quota over 3 for count ${count}`);
  return quotas;
}

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

type RoomType = "entire_place" | "private_room" | "shared_room";

type Listing = {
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
  availableFrom: string;
  availableTo: string;
  fall: boolean;
  genderRestriction: "any" | "women_only";
  houseRules: string | null;
  petsAllowed: boolean;
  smokingAllowed: boolean;
  allowsGroups: boolean;
  amenities: string[];
  nearestUniversitySlug: string;
};

const HOT_CITIES = new Set([
  "phoenix",
  "miami",
  "irvine",
  "dallas",
  "houston",
  "austin",
  "san-diego",
]);
const DOORMAN_CITIES = new Set([
  "new-york",
  "chicago",
  "miami",
  "washington-dc",
  "dallas",
  "boston",
]);
const HOUSE_LIKE = /house|duplex|bungalow|rowhouse|triple-decker|basement/;

function allocateNeighborhoods(spec: CitySpec): NeighborhoodSpec[] {
  const total = spec.neighborhoods.reduce((sum, n) => sum + n.weight, 0);
  const shares = spec.neighborhoods.map((n) => (n.weight / total) * spec.count);
  const counts = shares.map((s) => Math.floor(s));
  let remaining = spec.count - counts.reduce((a, b) => a + b, 0);
  const order = shares
    .map((s, i) => ({ i, frac: s - Math.floor(s) }))
    .sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (remaining <= 0) break;
    counts[i] = (counts[i] ?? 0) + 1;
    remaining -= 1;
  }
  const out: NeighborhoodSpec[] = [];
  spec.neighborhoods.forEach((n, i) => {
    for (let k = 0; k < (counts[i] ?? 0); k += 1) out.push(n);
  });
  return shuffle(out);
}

function pickAmenities(
  spec: CitySpec,
  roomType: RoomType,
  unitType: string,
  furnished: boolean,
): string[] {
  const houseLike = HOUSE_LIKE.test(unitType);
  const chosen: string[] = [];
  const add = (slug: string, p: number) => {
    if (!chosen.includes(slug) && chance(p)) chosen.push(slug);
  };
  add("wifi", 0.92);
  if (chance(houseLike ? 0.7 : 0.45)) chosen.push("in_unit_laundry");
  else if (chance(0.75)) chosen.push("laundry_in_building");
  add("air_conditioning", spec.ac);
  add("parking", spec.parking);
  add("utilities_included", roomType === "entire_place" ? 0.15 : 0.45);
  if (roomType === "private_room") add("private_bathroom", 0.2);
  add("pets_allowed", 0.1);
  add("dishwasher", roomType === "entire_place" ? 0.45 : 0.3);
  if (furnished) add("desk", roomType === "entire_place" ? 0.3 : 0.6);
  if (furnished) add("furnished_kitchen", 0.25);
  if (chance(spec.building) && !houseLike) {
    chosen.push(chance(0.6) ? "elevator" : "gym");
    if (DOORMAN_CITIES.has(spec.slug)) add("doorman", 0.3);
    if (HOT_CITIES.has(spec.slug)) add("pool", 0.5);
  }
  add("outdoor_space", houseLike ? 0.7 : 0.35);
  add("bike_storage", 0.2);
  add("near_transit", spec.transit);

  const priority = [
    "wifi",
    "in_unit_laundry",
    "laundry_in_building",
    "air_conditioning",
    "parking",
    "utilities_included",
    "private_bathroom",
    "pets_allowed",
    "near_transit",
    "dishwasher",
    "desk",
    "outdoor_space",
    "elevator",
    "gym",
    "doorman",
    "pool",
    "furnished_kitchen",
    "bike_storage",
  ];
  let trimmed = priority.filter((slug) => chosen.includes(slug));
  // Drop a random non-essential amenity or two so lists are not all six long.
  while (trimmed.length > 6 || (trimmed.length > 4 && chance(0.35))) {
    const droppable = trimmed.filter(
      (slug) => !["utilities_included", "pets_allowed", "private_bathroom"].includes(slug),
    );
    const victim = pick(droppable.slice(Math.max(0, droppable.length - 4)));
    trimmed = trimmed.filter((slug) => slug !== victim);
  }
  for (const filler of ["wifi", "desk", "near_transit", "dishwasher"]) {
    if (trimmed.length >= 3) break;
    if (!trimmed.includes(filler)) trimmed.push(filler);
  }
  return trimmed.sort((a, b) => (amenityOrder.get(a) ?? 99) - (amenityOrder.get(b) ?? 99));
}

function joinClauses(parts: string[]) {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0]!;
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildListing(spec: CitySpec, nbhd: NeighborhoodSpec, host: Host): Listing {
  const roomType = weighted<RoomType>([
    { value: "entire_place", weight: 55 },
    { value: "private_room", weight: 35 },
    { value: "shared_room", weight: 10 },
  ]);
  const bedrooms =
    roomType === "entire_place"
      ? weighted([
          { value: 2, weight: 45 },
          { value: 3, weight: 40 },
          { value: 4, weight: 15 },
        ])
      : roomType === "private_room"
        ? weighted([
            { value: 2, weight: 40 },
            { value: 3, weight: 40 },
            { value: 4, weight: 20 },
          ])
        : weighted([
            { value: 2, weight: 50 },
            { value: 3, weight: 50 },
          ]);
  const bathrooms =
    bedrooms === 2
      ? chance(0.6)
        ? 1
        : 2
      : bedrooms === 3
        ? chance(0.7)
          ? 2
          : 1
        : chance(0.7)
          ? 2
          : 3;
  let unitType = bedrooms === 4 && chance(0.5) ? "house" : pick(spec.unitTypes);
  // English basements are small; anything over 2 bedrooms is a regular rowhouse unit.
  if (unitType === "English basement" && bedrooms > 2) unitType = "rowhouse apartment";
  const furnished = roomType === "entire_place" ? chance(0.92) : true;
  const amenities = pickAmenities(spec, roomType, unitType, furnished);
  const has = (slug: string) => amenities.includes(slug);

  const block = pick(nbhd.blocks);
  const street = pick(block.streets);
  const number = int(nbhd.numbers[0], nbhd.numbers[1]);

  // Pins: spread inside the neighborhood box, unique at 4 decimals.
  let lat = 0;
  let lng = 0;
  for (let tries = 0; tries < 100; tries += 1) {
    lat = Number((nbhd.lat + (rand() * 2 - 1) * nbhd.spread[0]).toFixed(4));
    lng = Number((nbhd.lng + (rand() * 2 - 1) * nbhd.spread[1]).toFixed(4));
    const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (!usedPins.has(key)) {
      usedPins.add(key);
      break;
    }
    if (tries === 99) throw new Error(`could not place a unique pin in ${nbhd.name}`);
  }

  // Prices in dollars, rounded, then cents.
  const band =
    roomType === "entire_place"
      ? spec.prices[bedrooms as 2 | 3 | 4]
      : roomType === "private_room"
        ? spec.prices.private
        : spec.prices.shared;
  const unit = roomType === "entire_place" ? 50 : 25;
  const price = roundTo(band[0] + rand() * (band[1] - band[0]), unit);
  let original: number | null = null;
  if (chance(0.85)) {
    const markup = 0.12 + rand() * 0.18;
    original = Math.ceil((price * (1 + markup)) / unit) * unit;
    const discount = 1 - price / original;
    if (discount < 0.1 || discount > 0.35) original = Math.ceil((price * 1.18) / unit) * unit;
  }
  const depositFactor = pick([0.5, 0.5, 0.5, 0.75, 1]);
  const deposit = Math.min(price, roundTo(price * depositFactor, 50));

  // Dates.
  const fromBase = chance(0.2) ? isoDate(2027, 5, 10) : isoDate(2027, 5, 20);
  const availableFrom = addDays(fromBase, int(0, chance(0.2) ? 9 : 29));
  const fall = chance(0.05);
  let availableTo = addDays(isoDate(2027, 8, 14), int(0, 31));
  if (fall) availableTo = pick(["2027-12-18", "2027-12-20", "2028-01-05"]);
  else if (chance(0.06)) availableTo = addDays(isoDate(2027, 9, 20), int(0, 10));

  const womenOnly = host.gender === "woman" && roomType !== "entire_place" && chance(0.48);

  // Description pieces.
  const bed = pick(["queen", "full", "queen", "twin XL"]);
  const laundry = has("in_unit_laundry")
    ? pick(["in-unit washer and dryer", "a washer and dryer in the hall closet"])
    : has("laundry_in_building")
      ? HOUSE_LIKE.test(unitType)
        ? pick(["a shared washer and dryer in the basement", "laundry in the basement"])
        : pick(["coin laundry on the ground floor", "a laundry room on each floor"])
      : "a laundromat two blocks away";
  const unitClauses = [laundry];
  if (has("air_conditioning"))
    unitClauses.push(pick(["central air", "central air", "a window unit in each bedroom"]));
  if (has("parking"))
    unitClauses.push(
      pick([
        "one covered parking spot",
        "a parking spot behind the building",
        "two tandem parking spots",
        "a permit for street parking",
      ]),
    );
  if (has("dishwasher") && roomType === "entire_place") unitClauses.push("a dishwasher");

  const hostSentence = `I am ${host.selfIntro}, ${host.reasonClause}, and ${pick([
    "the lease runs through September",
    "my roommates are fine with any dates in that window",
    "I can hand over keys in person before I go",
    "the building is mostly other students",
    "the dates have a little flexibility on both ends",
    "everything in the photos stays",
  ])}.`;

  const anchorIndex = int(0, nbhd.anchors.length - 1);
  const anchor = nbhd.anchors[anchorIndex]!;

  const extras: string[] = [];
  if (has("utilities_included")) extras.push("Utilities and internet are included in the price.");
  if (has("gym")) extras.push("The building has a gym and a package room.");
  if (has("pool")) extras.push("There is a pool in the courtyard.");
  if (has("doorman")) extras.push("The building has a doorman and an elevator.");
  if (has("pets_allowed")) extras.push("Cats and small dogs are fine with a heads-up.");
  if (has("bike_storage")) extras.push("There is covered, locked bike storage.");
  if (has("outdoor_space") && roomType === "entire_place")
    extras.push(
      HOUSE_LIKE.test(unitType)
        ? "The backyard has a table and a grill."
        : "There is a small balcony off the living room.",
    );

  let unitSentences: string;
  const floor = HOUSE_LIKE.test(unitType)
    ? ""
    : `${pick(["Top-floor", "Second-floor", "Third-floor", "Ground-floor", "Corner", "Fourth-floor"])} `;
  if (roomType === "entire_place") {
    const roomsLine = furnished
      ? bedrooms === 2
        ? `Both rooms have ${bed} beds and desks`
        : `Each room has a ${bed} bed, desk, and closet`
      : `The unit comes unfurnished apart from the kitchen, and the bedrooms each fit a queen bed and a desk`;
    unitSentences = `${floor}${bedrooms}-bedroom, ${bathrooms}-bath ${unitType} with ${pick(UNIT_FEATURES)}. ${roomsLine}; ${joinClauses(unitClauses)}.`;
  } else if (roomType === "private_room") {
    const roommates = pick(ROOMMATES).replace(
      "{field}",
      pick(["engineering", "nursing", "economics", "biology", "architecture", "math"]),
    );
    const roomDetail = has("private_bathroom")
      ? "its own bathroom"
      : pick([
          "a window onto the street",
          "a closet with built-in shelves",
          "a window over the courtyard",
          "a large closet and blackout blinds",
        ]);
    unitSentences = `Furnished bedroom in a ${bedrooms}-bed, ${bathrooms}-bath ${unitType} on ${street}. You would share with ${roommates}. The room has a ${bed} bed, desk, and ${roomDetail}; ${joinClauses(unitClauses)}.`;
  } else {
    const roommate = pick(SHARED_ROOMMATES).replace(
      "{field}",
      pick(["engineering", "nursing", "economics", "biology", "architecture", "math"]),
    );
    unitSentences = `One bed in a two-person room in a ${bedrooms}-bed ${unitType} on ${street}. Your roommate for the summer is ${roommate}; the room has two twin XL beds, two desks, and a shared closet. ${capitalize(joinClauses(unitClauses))}.`;
  }

  const descriptionParts = [unitSentences, hostSentence, anchor.long];
  if (extras.length > 0 && chance(0.7)) descriptionParts.push(pick(extras));
  const description = descriptionParts.join(" ");

  // Titles.
  const titleFeature = has("outdoor_space")
    ? HOUSE_LIKE.test(unitType)
      ? "a backyard"
      : "a balcony"
    : has("in_unit_laundry")
      ? "in-unit laundry"
      : has("parking")
        ? "parking"
        : has("air_conditioning")
          ? "central air"
          : "a desk by the window";
  const adj = pick(
    HOUSE_LIKE.test(unitType)
      ? ["Sunny", "Bright", "Quiet", "Furnished", "Renovated", "Spacious"]
      : ["Sunny", "Bright", "Quiet", "Furnished", "Top-floor", "Renovated", "Corner", "Spacious"],
  );
  let candidates: string[];
  if (roomType === "entire_place") {
    candidates = shuffle([
      `${adj} ${bedrooms}-bed on ${street}, ${anchor.short}`,
      `${bedrooms}-bed, ${bathrooms}-bath ${unitType} on ${street} in ${nbhd.name}`,
      `Furnished ${bedrooms}-bed on ${street} with ${titleFeature}`,
      `${bedrooms}-bed ${unitType} on ${street}, ${anchor.short}`,
    ]);
  } else if (roomType === "private_room") {
    candidates = womenOnly
      ? shuffle([
          `Room in a ${bedrooms}-bed on ${street}, women only`,
          `Women-only room on ${street}, ${anchor.short}`,
        ])
      : shuffle([
          `Private room on ${street}, ${anchor.short}`,
          `Room in a ${bedrooms}-bed on ${street}, ${nbhd.name}`,
          `Furnished room on ${street} with ${titleFeature}`,
          `Quiet room in a ${bedrooms}-bed ${unitType} on ${street}, ${anchor.short}`,
        ]);
  } else {
    candidates = womenOnly
      ? [
          `Shared room on ${street}, women only, ${anchor.short}`,
          `Shared room on ${street}, women only`,
        ]
      : shuffle([
          `Shared room in a ${bedrooms}-bed on ${street}, ${nbhd.name}`,
          `Bed in a shared room on ${street}, ${anchor.short}`,
        ]);
  }
  const title =
    candidates.find((t) => t.length <= 90) ?? `${bedrooms}-bed on ${street}, ${nbhd.name}`;

  // Slug.
  const descriptor =
    roomType === "entire_place"
      ? `${bedrooms}-bed${unitType === "house" ? "-house" : ""}`
      : roomType === "private_room"
        ? "room"
        : "shared-room";
  const base = `${descriptor}-${slugify(street)}-${slugify(nbhd.name)}`;
  let slug = womenOnly ? `${base}-women-only` : base;
  if (usedSlugs.has(slug)) {
    const suffixes = shuffle([
      "balcony",
      "parking",
      "laundry",
      "top-floor",
      "corner",
      "may-start",
      "garden",
      "quiet",
      "sunny",
      "bright",
    ]);
    const suffix = suffixes.find((s) => !usedSlugs.has(`${slug}-${s}`));
    slug = suffix ? `${slug}-${suffix}` : `${slug}-${number}`;
  }
  if (usedSlugs.has(slug)) throw new Error(`duplicate slug ${slug}`);
  usedSlugs.add(slug);

  const rulesPool = HOUSE_RULES.filter((r) => !r.includes("balcony") || has("outdoor_space"));
  const houseRules = chance(0.6) ? pick(rulesPool) : null;

  return {
    slug,
    title,
    description,
    hostUsername: host.username,
    citySlug: spec.slug,
    neighborhood: nbhd.name,
    addressLine1: `${number} ${street}`,
    postalCode: block.zip,
    lat,
    lng,
    roomType,
    bedrooms,
    bathrooms,
    bedsAvailable: roomType === "entire_place" ? bedrooms : 1,
    maxOccupants: roomType === "entire_place" ? bedrooms + (chance(0.3) ? 1 : 0) : 1,
    furnished,
    originalPriceCents: original === null ? null : original * 100,
    priceCents: price * 100,
    depositCents: deposit * 100,
    utilitiesIncluded: has("utilities_included"),
    availableFrom,
    availableTo,
    fall,
    genderRestriction: womenOnly ? "women_only" : "any",
    houseRules,
    petsAllowed: has("pets_allowed"),
    smokingAllowed: false,
    allowsGroups: roomType === "entire_place" ? chance(0.9) : false,
    amenities,
    nearestUniversitySlug: nbhd.university,
  };
}

// ---------------------------------------------------------------------------
// Emit
// ---------------------------------------------------------------------------

const q = (value: string) => JSON.stringify(value);

function emitHost(host: Host) {
  return `  {
    username: ${q(host.username)},
    email: ${q(host.email)},
    fullName: ${q(host.fullName)},
    role: "host",
    universitySlug: ${q(host.universitySlug)},
    companySlug: null,
    gender: ${q(host.gender)},
    bio: ${q(host.bio)},
    isEduVerified: true,
    isInternVerified: false,
  },
`;
}

function emitListing(listing: Listing) {
  return `  {
    slug: ${q(listing.slug)},
    title: ${q(listing.title)},
    description: ${q(listing.description)},
    hostUsername: ${q(listing.hostUsername)},
    citySlug: ${q(listing.citySlug)},
    neighborhood: ${q(listing.neighborhood)},
    addressLine1: ${q(listing.addressLine1)},
    postalCode: ${q(listing.postalCode)},
    lat: ${listing.lat},
    lng: ${listing.lng},
    roomType: ${q(listing.roomType)},
    bedrooms: ${listing.bedrooms},
    bathrooms: ${listing.bathrooms},
    bedsAvailable: ${listing.bedsAvailable},
    maxOccupants: ${listing.maxOccupants},
    furnished: ${listing.furnished},
    originalPriceCents: ${listing.originalPriceCents},
    priceCents: ${listing.priceCents},
    depositCents: ${listing.depositCents},
    utilitiesIncluded: ${listing.utilitiesIncluded},
    availableFrom: ${q(listing.availableFrom)},
    availableTo: ${q(listing.availableTo)},
    terms: ${listing.fall ? "SUMMER_AND_FALL" : "SUMMER"},
    genderRestriction: ${q(listing.genderRestriction)},
    houseRules: ${listing.houseRules === null ? "null" : q(listing.houseRules)},
    petsAllowed: ${listing.petsAllowed},
    smokingAllowed: ${listing.smokingAllowed},
    allowsGroups: ${listing.allowsGroups},
    amenities: [${listing.amenities.map(q).join(", ")}],
    nearestUniversitySlug: ${q(listing.nearestUniversitySlug)},
  },
`;
}

function main() {
  let hostsOut = "";
  let listingsOut = "";
  const summary: string[] = [];
  const allListings: Listing[] = [];

  for (const spec of CITY_SPECS) {
    const city = cityBySlug.get(spec.slug);
    if (!city) throw new Error(`city-data references unknown city ${spec.slug}`);
    for (const slug of spec.hostUniversities) {
      const u = universityBySlug.get(slug);
      if (!u) throw new Error(`unknown host university ${slug}`);
      // Feeder schools (citySlug null) are allowed: Stanford students live in SF.
      if (u.citySlug !== null && u.citySlug !== spec.slug)
        throw new Error(`${slug} is not in ${spec.slug}`);
    }

    const hosts = hostQuotas(spec.count).map((quota, i) => makeHost(spec, i, quota));
    const hostSlots = shuffle(hosts.flatMap((h) => Array.from({ length: h.quota }, () => h)));
    const neighborhoods = allocateNeighborhoods(spec);
    const listings = neighborhoods.map((nbhd, i) => buildListing(spec, nbhd, hostSlots[i]!));
    allListings.push(...listings);

    hostsOut += `\n  // --- Hosts: ${city.name} ${"-".repeat(Math.max(3, 70 - city.name.length))}\n`;
    hostsOut += hosts.map(emitHost).join("");
    listingsOut += `\n  // ---------------------------------------------------------------------------\n  // ${city.name} (${listings.length})\n  // ---------------------------------------------------------------------------\n`;
    listingsOut += listings.map(emitListing).join("");
    summary.push(`${spec.slug}: ${listings.length} listings, ${hosts.length} hosts`);
  }

  // SUMMER_AND_FALL must be referenced at least once so lint stays clean.
  if (!allListings.some((l) => l.fall)) {
    const last = allListings[allListings.length - 1];
    if (last) {
      last.fall = true;
      last.availableTo = "2027-12-18";
    }
  }

  const spliceUsers = `${usersHead
    .trimEnd()
    .replace(/\];?\s*$/, "")
    .trimEnd()}\n\n${USERS_MARKER}${hostsOut}];\n`;
  writeFileSync(USERS_PATH, spliceUsers);

  const tailIndex = listingsSource.indexOf("\nexport const SEED_LISTINGS");
  if (tailIndex === -1) throw new Error("listings.ts is missing the SEED_LISTINGS export");
  const listingsTail = listingsSource.slice(tailIndex);
  const headTailIndex = listingsHead.indexOf("\nexport const SEED_LISTINGS");
  const headWithoutTail =
    headTailIndex === -1 ? listingsHead : listingsHead.slice(0, headTailIndex);
  const spliceListings = `${headWithoutTail
    .trimEnd()
    .replace(/\];?\s*$/, "")
    .trimEnd()}\n\n${LISTINGS_MARKER}${listingsOut}];\n${listingsTail}`;
  writeFileSync(LISTINGS_PATH, spliceListings);

  console.log(summary.join("\n"));
}

main();
