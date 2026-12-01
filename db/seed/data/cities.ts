import type { SeedCity } from "./types";

/**
 * Launch cities. Coordinates are the center the city page map opens on; for
 * Los Angeles that is Westwood Village, not downtown, because that is where
 * the supply is.
 */
export const SEED_CITIES: SeedCity[] = [
  {
    slug: "los-angeles",
    name: "Los Angeles",
    neighborhood: "Westwood",
    state: "CA",
    lat: 34.0614,
    lng: -118.4457,
    zoom: 14,
    description:
      "Westwood is a 10-minute walk to UCLA and 25 minutes by bus to Santa Monica tech offices. Most sublets are whole 2 to 4-bedroom units north of Wilshire that students leave empty from mid-June to early September.",
    isLaunchCity: true,
    sortOrder: 1,
  },
  {
    slug: "san-francisco",
    name: "San Francisco",
    neighborhood: null,
    state: "CA",
    lat: 37.7699,
    lng: -122.4269,
    zoom: 12,
    description:
      "SoMa and the Mission put you within a 15-minute walk or one Muni ride of most downtown offices. Expect the highest rents of the launch cities and a lot of private rooms in shared 2 and 3-bedroom flats.",
    isLaunchCity: true,
    sortOrder: 2,
  },
  {
    slug: "san-jose",
    name: "San Jose",
    neighborhood: null,
    state: "CA",
    lat: 37.3382,
    lng: -121.8863,
    zoom: 13,
    description:
      "Downtown and Japantown are both a short walk to SJSU, Diridon Station, and VTA light rail. Rents run 20 to 30 percent below San Francisco and most units come with parking.",
    isLaunchCity: true,
    sortOrder: 3,
  },
  {
    slug: "berkeley",
    name: "Berkeley",
    neighborhood: null,
    state: "CA",
    lat: 37.8716,
    lng: -122.2616,
    zoom: 14,
    description:
      "Southside and Northside are within 10 minutes of the UC Berkeley campus, and Downtown Berkeley BART reaches San Francisco in 30 minutes. Supply is mostly older houses and flats that students sublet from late May.",
    isLaunchCity: true,
    sortOrder: 4,
  },
  {
    slug: "new-york",
    name: "New York",
    neighborhood: null,
    state: "NY",
    lat: 40.7352,
    lng: -73.9707,
    zoom: 12,
    description:
      "The East Village, Williamsburg, and Astoria all reach Midtown and Hudson Square in 25 minutes or less by subway. Most listings are private rooms in walk-ups; whole units go fast and usually need a group.",
    isLaunchCity: true,
    sortOrder: 5,
  },
  {
    slug: "chicago",
    name: "Chicago",
    neighborhood: null,
    state: "IL",
    lat: 41.8947,
    lng: -87.6346,
    zoom: 12,
    description:
      "Lincoln Park and Wicker Park are 15 to 20 minutes from the Loop on the Brown and Blue lines, and Hyde Park reaches it in 20 minutes on the Metra. Summer rents are the lowest of the large launch cities.",
    isLaunchCity: true,
    sortOrder: 6,
  },
  {
    slug: "champaign-urbana",
    name: "Champaign-Urbana",
    neighborhood: null,
    state: "IL",
    lat: 40.1092,
    lng: -88.2272,
    zoom: 14,
    description:
      "Campustown and Urbana are both inside a 10-minute walk of the UIUC Quad and the engineering campus. Summer sublets are cheap, often under 700 dollars for a private room, and many hosts include utilities.",
    isLaunchCity: true,
    sortOrder: 7,
  },
];
