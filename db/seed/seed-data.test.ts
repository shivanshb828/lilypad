import { describe, expect, it } from "vitest";
import { GENERAL_LISTING_IMAGES, HOST_LISTING_PHOTOS, STUDENT_LISTING_IMAGES } from "@/lib/images";
import {
  FEATURED_LISTINGS,
  SEED_AMENITIES,
  SEED_CITIES,
  SEED_COMPANIES,
  SEED_LISTINGS,
  SEED_MATCHING_PREFERENCES,
  SEED_PONDS,
  SEED_UNIVERSITIES,
  SEED_USERS,
  getSeedCity,
} from "./data";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Emoji presentation, pictographs, and the variation selector that makes text emoji.
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}]/u;

const citySlugs = new Set(SEED_CITIES.map((c) => c.slug));
const universitySlugs = new Set(SEED_UNIVERSITIES.map((u) => u.slug));
const amenitySlugs = new Set(SEED_AMENITIES.map((a) => a.slug));
const companySlugs = new Set(SEED_COMPANIES.map((c) => c.slug));
const usernames = new Set(SEED_USERS.map((u) => u.username));
const hostUsernames = new Set(SEED_USERS.filter((u) => u.role === "host").map((u) => u.username));
const tenantUsernames = new Set(
  SEED_USERS.filter((u) => u.role === "tenant").map((u) => u.username),
);
const listingSlugs = new Set(SEED_LISTINGS.map((l) => l.slug));
const studentIds = new Set(STUDENT_LISTING_IMAGES.map((i) => i.id));
const generalIds = new Set(GENERAL_LISTING_IMAGES.map((i) => i.id));

function isValidIsoDate(value: string) {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function uniqueCount<T>(values: T[]) {
  return new Set(values).size;
}

const HUB_CITIES = [
  "seattle",
  "boston",
  "new-york",
  "san-francisco",
  "los-angeles",
  "austin",
  "washington-dc",
  "chicago",
];

describe("seed cities", () => {
  it("has 30 launch cities with unique slugs and sort orders", () => {
    expect(SEED_CITIES).toHaveLength(30);
    expect(uniqueCount(SEED_CITIES.map((c) => c.slug))).toBe(30);
    expect(uniqueCount(SEED_CITIES.map((c) => c.sortOrder))).toBe(30);
    expect(citySlugs.has("los-angeles")).toBe(true);
    expect(citySlugs.has("champaign-urbana")).toBe(true);
    for (const slug of HUB_CITIES) expect(citySlugs.has(slug)).toBe(true);
    expect(SEED_CITIES.every((c) => c.isLaunchCity)).toBe(true);
  });

  it("keeps the original seven cities first and uses real-looking US coordinates", () => {
    const first = SEED_CITIES.slice(0, 7).map((c) => c.slug);
    expect(first).toEqual([
      "los-angeles",
      "san-francisco",
      "san-jose",
      "berkeley",
      "new-york",
      "chicago",
      "champaign-urbana",
    ]);
    for (const city of SEED_CITIES) {
      expect(city.lat).toBeGreaterThan(24);
      expect(city.lat).toBeLessThan(49);
      expect(city.lng).toBeGreaterThan(-125);
      expect(city.lng).toBeLessThan(-66);
      expect(city.zoom).toBeGreaterThanOrEqual(11);
      expect(city.zoom).toBeLessThanOrEqual(14);
      expect(city.state).toMatch(/^[A-Z]{2}$/);
    }
    const seattle = getSeedCity("seattle");
    expect(seattle?.neighborhood).toBe("Capitol Hill");
    expect(getSeedCity("boston")?.neighborhood).toBe("Cambridge");
  });

  it("uses Westwood as the Los Angeles neighborhood with real coordinates", () => {
    const la = getSeedCity("los-angeles");
    expect(la?.neighborhood).toBe("Westwood");
    expect(la?.lat).toBeGreaterThan(34.05);
    expect(la?.lat).toBeLessThan(34.08);
    expect(la?.lng).toBeGreaterThan(-118.46);
    expect(la?.lng).toBeLessThan(-118.43);
  });

  it("getSeedCity returns undefined for unknown slugs", () => {
    expect(getSeedCity("nowhere")).toBeUndefined();
  });

  it("has plain descriptions without marketing punctuation", () => {
    for (const city of SEED_CITIES) {
      expect(city.description).not.toMatch(/!/);
      expect(city.description).not.toMatch(EMOJI);
      expect(city.description.length).toBeGreaterThan(80);
    }
  });
});

describe("seed universities", () => {
  it("has unique slugs and real .edu domains", () => {
    expect(uniqueCount(SEED_UNIVERSITIES.map((u) => u.slug))).toBe(SEED_UNIVERSITIES.length);
    for (const u of SEED_UNIVERSITIES) {
      expect(u.emailDomains.length).toBeGreaterThan(0);
      for (const domain of u.emailDomains) expect(domain).toMatch(/\.edu$/);
    }
  });

  it("links universities to existing cities and leaves true feeders unlinked", () => {
    for (const u of SEED_UNIVERSITIES) {
      if (u.citySlug !== null) expect(citySlugs.has(u.citySlug)).toBe(true);
    }
    const linked: Record<string, string> = {
      "georgia-tech": "atlanta",
      umich: "ann-arbor",
      "ut-austin": "austin",
      cmu: "pittsburgh",
      mit: "boston",
      uw: "seattle",
      harvard: "boston",
      penn: "philadelphia",
      ucsd: "san-diego",
      duke: "raleigh-durham",
      "johns-hopkins": "baltimore",
      "uc-irvine": "irvine",
    };
    for (const [slug, citySlug] of Object.entries(linked)) {
      expect(SEED_UNIVERSITIES.find((x) => x.slug === slug)?.citySlug).toBe(citySlug);
    }
    for (const slug of ["purdue", "stanford", "cu-boulder"]) {
      expect(SEED_UNIVERSITIES.find((x) => x.slug === slug)?.citySlug).toBeNull();
    }
  });

  it("gives every city at least one university", () => {
    const covered = new Set(SEED_UNIVERSITIES.map((u) => u.citySlug));
    for (const city of SEED_CITIES) expect(covered.has(city.slug)).toBe(true);
  });
});

describe("seed amenities", () => {
  it("has about 18 amenities with unique slugs and human labels", () => {
    expect(SEED_AMENITIES.length).toBeGreaterThanOrEqual(16);
    expect(SEED_AMENITIES.length).toBeLessThanOrEqual(22);
    expect(uniqueCount(SEED_AMENITIES.map((a) => a.slug))).toBe(SEED_AMENITIES.length);
    for (const a of SEED_AMENITIES) {
      expect(a.slug).toMatch(/^[a-z_]+$/);
      expect(a.label).toMatch(/^[A-Z]/);
    }
  });
});

describe("seed users", () => {
  it("has unique usernames and emails", () => {
    expect(uniqueCount(SEED_USERS.map((u) => u.username))).toBe(SEED_USERS.length);
    expect(uniqueCount(SEED_USERS.map((u) => u.email.toLowerCase()))).toBe(SEED_USERS.length);
  });

  it("has one admin, one employer admin per company, and plenty of hosts and tenants", () => {
    expect(SEED_USERS.filter((u) => u.role === "admin")).toHaveLength(1);
    expect(SEED_USERS.filter((u) => u.role === "employer_admin")).toHaveLength(
      SEED_COMPANIES.length,
    );
    expect(hostUsernames.size).toBeGreaterThanOrEqual(90);
    expect(tenantUsernames.size).toBeGreaterThanOrEqual(12);
  });

  it("resolves every university and company reference", () => {
    for (const u of SEED_USERS) {
      if (u.universitySlug !== null) expect(universitySlugs.has(u.universitySlug)).toBe(true);
      if (u.companySlug !== null) expect(companySlugs.has(u.companySlug)).toBe(true);
    }
  });

  it("gives hosts and tenants .edu emails matching their university", () => {
    for (const u of SEED_USERS) {
      if (u.role !== "host" && u.role !== "tenant") continue;
      expect(u.universitySlug).not.toBeNull();
      const university = SEED_UNIVERSITIES.find((x) => x.slug === u.universitySlug);
      const domain = u.email.split("@")[1] ?? "";
      expect(university?.emailDomains).toContain(domain);
    }
  });

  it("only marks intern-verified users that belong to a seed company", () => {
    for (const u of SEED_USERS) {
      if (u.isInternVerified) expect(u.companySlug).not.toBeNull();
    }
  });

  it("gives every host a verified .edu account, a short plain bio, and a snake_case username", () => {
    for (const u of SEED_USERS) {
      expect(u.username).toMatch(/^[a-z][a-z0-9_]+$/);
      if (u.role !== "host") continue;
      expect(u.isEduVerified).toBe(true);
      expect(u.bio).not.toBeNull();
      expect(u.bio).not.toMatch(/!/);
      expect(u.bio).not.toMatch(EMOJI);
      expect((u.bio ?? "").length).toBeGreaterThan(30);
      expect((u.bio ?? "").length).toBeLessThan(260);
    }
  });
});

describe("seed companies", () => {
  it("has three fictional employers with offices in launch cities", () => {
    expect(SEED_COMPANIES).toHaveLength(3);
    expect(uniqueCount(SEED_COMPANIES.map((c) => c.slug))).toBe(3);
    for (const company of SEED_COMPANIES) {
      expect(company.offices.length).toBeGreaterThanOrEqual(1);
      expect(company.offices.length).toBeLessThanOrEqual(2);
      for (const office of company.offices) expect(citySlugs.has(office.citySlug)).toBe(true);
      expect(uniqueCount(company.offices.map((o) => o.name))).toBe(company.offices.length);
    }
  });

  it("references employer admins and office names that exist", () => {
    for (const company of SEED_COMPANIES) {
      expect(company.employerAccount.adminUsernames.length).toBeGreaterThan(0);
      for (const username of company.employerAccount.adminUsernames) {
        const user = SEED_USERS.find((u) => u.username === username);
        expect(user?.role).toBe("employer_admin");
        expect(user?.companySlug).toBe(company.slug);
      }
      const officeNames = new Set(company.offices.map((o) => o.name));
      expect(company.invites.length).toBeGreaterThanOrEqual(4);
      expect(company.invites.length).toBeLessThanOrEqual(6);
      for (const invite of company.invites) {
        expect(officeNames.has(invite.officeName)).toBe(true);
        expect(isValidIsoDate(invite.startDate)).toBe(true);
        expect(isValidIsoDate(invite.endDate)).toBe(true);
        expect(invite.startDate < invite.endDate).toBe(true);
        expect(invite.stipendCents).toBeGreaterThan(0);
      }
    }
  });

  it("runs the program from June 8 to Aug 28 2027 with a positive default stipend", () => {
    for (const company of SEED_COMPANIES) {
      expect(company.employerAccount.programStartDate).toBe("2027-06-08");
      expect(company.employerAccount.programEndDate).toBe("2027-08-28");
      expect(company.employerAccount.defaultStipendCents).toBeGreaterThan(0);
    }
  });

  it("invites every verified intern at that company", () => {
    for (const company of SEED_COMPANIES) {
      const inviteEmails = new Set(company.invites.map((i) => i.email.toLowerCase()));
      const interns = SEED_USERS.filter(
        (u) => u.isInternVerified && u.companySlug === company.slug,
      );
      for (const intern of interns) expect(inviteEmails.has(intern.email.toLowerCase())).toBe(true);
    }
  });
});

describe("seed listings", () => {
  it("has at least 240 listings with unique slugs", () => {
    expect(SEED_LISTINGS.length).toBeGreaterThanOrEqual(240);
    expect(uniqueCount(SEED_LISTINGS.map((l) => l.slug))).toBe(SEED_LISTINGS.length);
    for (const l of SEED_LISTINGS) expect(l.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)+$/);
  });

  it("keeps the original 40 listings first and untouched", () => {
    expect(SEED_LISTINGS[0]?.slug).toBe("sunny-3-bed-kelton-ave-westwood");
    expect(SEED_LISTINGS[39]?.slug).toBe("room-w-nevada-st-urbana-house");
    expect(listingSlugs.has("3-bed-folsom-st-soma")).toBe(true);
    expect(listingSlugs.has("3-bed-e-7th-st-east-village")).toBe(true);
  });

  it("covers every city with at least 6 listings and the hubs with 10 to 14", () => {
    const byCity = new Map<string, number>();
    for (const l of SEED_LISTINGS) byCity.set(l.citySlug, (byCity.get(l.citySlug) ?? 0) + 1);
    for (const city of SEED_CITIES) expect(byCity.get(city.slug) ?? 0).toBeGreaterThanOrEqual(6);
    for (const slug of HUB_CITIES) {
      expect(byCity.get(slug) ?? 0).toBeGreaterThanOrEqual(10);
      expect(byCity.get(slug) ?? 0).toBeLessThanOrEqual(14);
    }
    expect(byCity.get("los-angeles")).toBe(14);
  });

  it("gives no host more than 3 listings and every host at least 1", () => {
    const perHost = new Map<string, number>();
    for (const l of SEED_LISTINGS)
      perHost.set(l.hostUsername, (perHost.get(l.hostUsername) ?? 0) + 1);
    for (const username of hostUsernames) {
      expect(perHost.get(username) ?? 0).toBeGreaterThanOrEqual(1);
      expect(perHost.get(username) ?? 0).toBeLessThanOrEqual(3);
    }
  });

  it("mixes room types roughly 55/35/10", () => {
    const share = (type: string) =>
      SEED_LISTINGS.filter((l) => l.roomType === type).length / SEED_LISTINGS.length;
    expect(share("entire_place")).toBeGreaterThan(0.45);
    expect(share("entire_place")).toBeLessThan(0.65);
    expect(share("private_room")).toBeGreaterThan(0.25);
    expect(share("private_room")).toBeLessThan(0.45);
    expect(share("shared_room")).toBeGreaterThan(0.05);
    expect(share("shared_room")).toBeLessThan(0.15);
  });

  it("features exactly six listings in the agreed cities", () => {
    expect(FEATURED_LISTINGS).toHaveLength(6);
    const featuredCities = FEATURED_LISTINGS.map((l) => `${l.citySlug}:${l.neighborhood}`);
    expect(featuredCities.filter((c) => c === "los-angeles:Westwood")).toHaveLength(3);
    expect(featuredCities.filter((c) => c.startsWith("san-francisco:"))).toHaveLength(1);
    expect(featuredCities.filter((c) => c.startsWith("new-york:"))).toHaveLength(1);
    expect(featuredCities.filter((c) => c.startsWith("berkeley:"))).toHaveLength(1);
  });

  it("assigns every listing to an existing host", () => {
    for (const l of SEED_LISTINGS) expect(hostUsernames.has(l.hostUsername)).toBe(true);
  });

  it("resolves city, university, and amenity slugs", () => {
    SEED_LISTINGS.forEach((l, index) => {
      expect(citySlugs.has(l.citySlug)).toBe(true);
      // Several of the hand-written 40 (SoMa, Mission, Astoria) name no nearby
      // campus; every generated listing names its nearest university.
      if (index >= 40) expect(l.nearestUniversitySlug).not.toBeNull();
      if (l.nearestUniversitySlug !== null) {
        expect(universitySlugs.has(l.nearestUniversitySlug)).toBe(true);
        const u = SEED_UNIVERSITIES.find((x) => x.slug === l.nearestUniversitySlug);
        expect(u?.citySlug === null || u?.citySlug === l.citySlug).toBe(true);
      }
      expect(l.amenities.length).toBeGreaterThanOrEqual(3);
      expect(l.amenities.length).toBeLessThanOrEqual(7);
      expect(uniqueCount(l.amenities)).toBe(l.amenities.length);
      for (const slug of l.amenities) expect(amenitySlugs.has(slug)).toBe(true);
    });
  });

  it("uses student photos, 3 to 5 each, with rotating covers; featured keep the originals", () => {
    for (const l of SEED_LISTINGS) {
      expect(l.photos.length).toBeGreaterThanOrEqual(3);
      expect(l.photos.length).toBeLessThanOrEqual(5);
      expect(uniqueCount(l.photos.map((p) => p.id))).toBe(l.photos.length);
      const real = HOST_LISTING_PHOTOS[l.slug] ?? [];
      expect(l.photos.slice(0, real.length)).toEqual(real);
      const pool = l.featured ? generalIds : studentIds;
      for (const photo of l.photos.slice(real.length)) expect(pool.has(photo.id)).toBe(true);
    }
    const covers = SEED_LISTINGS.map((l) => l.photos[0]?.id);
    // There are more listings than images, so covers repeat, but never on
    // neighbouring cards and every student image gets used as a cover.
    for (let i = 1; i < covers.length; i += 1) expect(covers[i]).not.toBe(covers[i - 1]);
    const studentCovers = SEED_LISTINGS.filter((l) => !l.featured).map((l) => l.photos[0]?.id);
    expect(uniqueCount(studentCovers)).toBe(STUDENT_LISTING_IMAGES.length);
    // The first full rotation has fully distinct covers.
    const n = STUDENT_LISTING_IMAGES.length;
    expect(uniqueCount(covers.slice(0, n))).toBe(n);
  });

  it("has ISO dates in order, mostly summer 2027", () => {
    let summer = 0;
    let fall = 0;
    for (const l of SEED_LISTINGS) {
      expect(isValidIsoDate(l.availableFrom)).toBe(true);
      expect(isValidIsoDate(l.availableTo)).toBe(true);
      expect(l.availableFrom < l.availableTo).toBe(true);
      expect(l.availableFrom.startsWith("2027-")).toBe(true);
      expect(l.availableFrom >= "2027-05-01").toBe(true);
      expect(l.availableFrom <= "2027-06-30").toBe(true);
      expect(l.availableTo >= "2027-08-01").toBe(true);
      expect(l.terms.length).toBeGreaterThan(0);
      if (l.terms.includes("summer_2027")) summer += 1;
      if (l.terms.includes("fall_2027")) fall += 1;
    }
    expect(summer).toBe(SEED_LISTINGS.length);
    expect(fall).toBeGreaterThanOrEqual(1);
    expect(fall).toBeLessThan(SEED_LISTINGS.length * 0.15);
  });

  it("has positive prices with a 10 to 35 percent sublet discount when an original price is set", () => {
    let withOriginal = 0;
    for (const l of SEED_LISTINGS) {
      expect(Number.isInteger(l.priceCents)).toBe(true);
      expect(l.priceCents).toBeGreaterThan(0);
      expect(l.depositCents).toBeGreaterThanOrEqual(0);
      expect(l.depositCents).toBeLessThanOrEqual(l.priceCents);
      if (l.originalPriceCents !== null) {
        withOriginal += 1;
        expect(l.originalPriceCents).toBeGreaterThan(l.priceCents);
        const discount = 1 - l.priceCents / l.originalPriceCents;
        expect(discount).toBeGreaterThanOrEqual(0.1);
        expect(discount).toBeLessThanOrEqual(0.35);
      }
    }
    expect(withOriginal).toBeGreaterThanOrEqual(SEED_LISTINGS.length * 0.8);
    expect(withOriginal).toBeLessThan(SEED_LISTINGS.length);
  });

  it("prices each city inside a plausible 2027 band", () => {
    const privateRoom: Record<string, [number, number]> = {
      seattle: [1300, 1900],
      "san-francisco": [1400, 2300],
      "new-york": [1500, 2400],
      boston: [1400, 2000],
      columbus: [550, 950],
      madison: [600, 1000],
      pittsburgh: [650, 1150],
    };
    for (const l of SEED_LISTINGS) {
      const band = privateRoom[l.citySlug];
      if (!band || l.roomType !== "private_room") continue;
      expect(l.priceCents / 100).toBeGreaterThanOrEqual(band[0]);
      expect(l.priceCents / 100).toBeLessThanOrEqual(band[1]);
    }
    for (const l of SEED_LISTINGS) {
      if (l.roomType === "shared_room") expect(l.priceCents).toBeLessThan(150000);
      if (l.roomType === "entire_place") expect(l.priceCents).toBeGreaterThan(100000);
    }
  });

  it("prices Westwood rooms and whole units realistically", () => {
    const westwood = SEED_LISTINGS.filter((l) => l.neighborhood === "Westwood");
    for (const l of westwood) {
      if (l.roomType === "private_room") {
        expect(l.priceCents).toBeGreaterThanOrEqual(130000);
        expect(l.priceCents).toBeLessThanOrEqual(190000);
      }
      if (l.roomType === "entire_place" && l.bedrooms === 3) {
        expect(l.priceCents).toBeGreaterThanOrEqual(540000);
        expect(l.priceCents).toBeLessThanOrEqual(720000);
      }
    }
  });

  it("keeps unit counts consistent", () => {
    for (const l of SEED_LISTINGS) {
      expect(l.bedsAvailable).toBeGreaterThanOrEqual(1);
      expect(l.maxOccupants).toBeGreaterThanOrEqual(l.bedsAvailable);
      if (l.roomType === "private_room") {
        expect(l.bedsAvailable).toBe(1);
        expect(l.allowsGroups).toBe(false);
      }
      if (l.roomType === "entire_place" && l.bedrooms > 0) expect(l.bedsAvailable).toBe(l.bedrooms);
      expect(l.bathrooms).toBeGreaterThan(0);
      if (l.amenities.includes("utilities_included")) expect(l.utilitiesIncluded).toBe(true);
      if (l.amenities.includes("pets_allowed")) expect(l.petsAllowed).toBe(true);
    }
  });

  it("keeps titles plain: no emojis, no exclamation marks, no all-caps words", () => {
    for (const l of SEED_LISTINGS) {
      expect(l.title).not.toMatch(/!/);
      expect(l.title).not.toMatch(EMOJI);
      expect(l.description).not.toMatch(/!/);
      expect(l.description).not.toMatch(EMOJI);
      if (l.houseRules !== null) expect(l.houseRules).not.toMatch(/!/);
      // Words of 4+ letters that are all caps (UCLA, SJSU, SoMa-style acronyms are shorter or mixed-case).
      const shouting = l.title.split(/\s+/).filter((w) => /^[A-Z]{5,}$/.test(w));
      expect(shouting).toEqual([]);
      expect(l.title.length).toBeLessThanOrEqual(90);
      expect(l.description.length).toBeGreaterThan(120);
    }
  });

  it("places coordinates inside the city and keeps pins from stacking", () => {
    for (const l of SEED_LISTINGS) {
      const city = getSeedCity(l.citySlug);
      expect(city).toBeDefined();
      if (!city) continue;
      expect(Math.abs(l.lat - city.lat)).toBeLessThan(0.15);
      expect(Math.abs(l.lng - city.lng)).toBeLessThan(0.15);
      expect(l.postalCode).toMatch(/^\d{5}$/);
      expect(l.addressLine1).toMatch(/^\d/);
    }
    const coords = SEED_LISTINGS.map((l) => `${l.lat.toFixed(4)},${l.lng.toFixed(4)}`);
    expect(uniqueCount(coords)).toBe(SEED_LISTINGS.length);
  });

  it("uses mostly any-gender listings with about 8 percent women-only", () => {
    const womenOnly = SEED_LISTINGS.filter((l) => l.genderRestriction === "women_only");
    const share = womenOnly.length / SEED_LISTINGS.length;
    expect(share).toBeGreaterThanOrEqual(0.05);
    expect(share).toBeLessThanOrEqual(0.12);
    expect(SEED_LISTINGS.filter((l) => l.genderRestriction === "any").length).toBeGreaterThan(
      SEED_LISTINGS.length * 0.85,
    );
    for (const l of womenOnly) {
      const host = SEED_USERS.find((u) => u.username === l.hostUsername);
      expect(host?.gender).toBe("woman");
    }
  });
});

describe("seed ponds", () => {
  it("has one pond per listed status and members that exist", () => {
    expect(SEED_PONDS).toHaveLength(4);
    const statuses = new Set(SEED_PONDS.map((p) => p.status));
    expect(statuses.has("forming")).toBe(true);
    expect(statuses.has("locked")).toBe(true);
    expect(statuses.has("reserved")).toBe(true);
    for (const pond of SEED_PONDS) {
      expect(tenantUsernames.has(pond.createdByUsername)).toBe(true);
      expect(citySlugs.has(pond.citySlug)).toBe(true);
      expect(pond.members.length).toBeGreaterThanOrEqual(2);
      expect(pond.members.length).toBeLessThanOrEqual(pond.targetSize);
      expect(uniqueCount(pond.members.map((m) => m.username))).toBe(pond.members.length);
      expect(pond.members.filter((m) => m.role === "lead")).toHaveLength(1);
      expect(pond.members.find((m) => m.role === "lead")?.username).toBe(pond.createdByUsername);
      for (const member of pond.members) expect(usernames.has(member.username)).toBe(true);
      expect(isValidIsoDate(pond.checkIn)).toBe(true);
      expect(isValidIsoDate(pond.checkOut)).toBe(true);
      expect(pond.checkIn < pond.checkOut).toBe(true);
      expect(pond.budgetMinCents).toBeLessThanOrEqual(pond.budgetMaxCents);
      expect(pond.targetSize).toBeGreaterThanOrEqual(2);
      expect(pond.targetSize).toBeLessThanOrEqual(6);
    }
  });

  it("targets a group-friendly listing whose dates cover the pond when locked or reserved", () => {
    for (const pond of SEED_PONDS) {
      if (pond.status === "forming") continue;
      expect(pond.listingSlug).not.toBeNull();
      const listing = SEED_LISTINGS.find((l) => l.slug === pond.listingSlug);
      expect(listing).toBeDefined();
      if (!listing) continue;
      expect(listingSlugs.has(listing.slug)).toBe(true);
      expect(listing.allowsGroups).toBe(true);
      expect(listing.citySlug).toBe(pond.citySlug);
      expect(listing.bedsAvailable).toBeGreaterThanOrEqual(pond.targetSize);
      expect(listing.availableFrom <= pond.checkIn).toBe(true);
      expect(listing.availableTo >= pond.checkOut).toBe(true);
      expect(pond.members.every((m) => m.status === "accepted")).toBe(true);
      expect(pond.members).toHaveLength(pond.targetSize);
      const share = Math.ceil(listing.priceCents / pond.targetSize);
      expect(share).toBeGreaterThanOrEqual(pond.budgetMinCents);
      expect(share).toBeLessThanOrEqual(pond.budgetMaxCents);
    }
  });

  it("has a women-only pond with only women in it", () => {
    const womenOnly = SEED_PONDS.filter((p) => p.genderPreference === "women_only");
    expect(womenOnly.length).toBeGreaterThanOrEqual(1);
    for (const pond of womenOnly) {
      for (const member of pond.members) {
        const user = SEED_USERS.find((u) => u.username === member.username);
        expect(user?.gender).toBe("woman");
      }
    }
  });
});

describe("seed matching preferences", () => {
  it("covers about 10 tenants with one row each and resolvable references", () => {
    expect(SEED_MATCHING_PREFERENCES.length).toBeGreaterThanOrEqual(8);
    expect(SEED_MATCHING_PREFERENCES.length).toBeLessThanOrEqual(14);
    expect(uniqueCount(SEED_MATCHING_PREFERENCES.map((p) => p.username))).toBe(
      SEED_MATCHING_PREFERENCES.length,
    );
    for (const pref of SEED_MATCHING_PREFERENCES) {
      expect(tenantUsernames.has(pref.username)).toBe(true);
      expect(citySlugs.has(pref.citySlug)).toBe(true);
      expect(isValidIsoDate(pref.checkIn)).toBe(true);
      expect(isValidIsoDate(pref.checkOut)).toBe(true);
      expect(pref.checkIn < pref.checkOut).toBe(true);
      expect(pref.budgetMinCents).toBeLessThanOrEqual(pref.budgetMaxCents);
      expect(pref.cleanliness).toBeGreaterThanOrEqual(1);
      expect(pref.cleanliness).toBeLessThanOrEqual(5);
      expect(pref.guests).toBeGreaterThanOrEqual(1);
      expect(pref.guests).toBeLessThanOrEqual(5);
      expect(pref.introduction).not.toMatch(/!/);
      expect(pref.introduction).not.toMatch(EMOJI);
      if (pref.companySlug !== null) {
        expect(companySlugs.has(pref.companySlug)).toBe(true);
        const company = SEED_COMPANIES.find((c) => c.slug === pref.companySlug);
        expect(company?.offices.some((o) => o.name === pref.officeName)).toBe(true);
        const user = SEED_USERS.find((u) => u.username === pref.username);
        expect(user?.companySlug).toBe(pref.companySlug);
      } else {
        expect(pref.officeName).toBeNull();
      }
    }
  });

  it("has varied lifestyle answers", () => {
    expect(uniqueCount(SEED_MATCHING_PREFERENCES.map((p) => p.sleepSchedule))).toBe(3);
    expect(uniqueCount(SEED_MATCHING_PREFERENCES.map((p) => p.commuteMode))).toBeGreaterThanOrEqual(
      3,
    );
    expect(uniqueCount(SEED_MATCHING_PREFERENCES.map((p) => p.cleanliness))).toBeGreaterThanOrEqual(
      3,
    );
    expect(uniqueCount(SEED_MATCHING_PREFERENCES.map((p) => p.bedroomPreference))).toBe(2);
  });
});
