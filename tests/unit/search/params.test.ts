import { describe, expect, it } from "vitest";
import {
  countActiveFilters,
  parseSearchParams,
  searchHref,
  toSearchParams,
} from "@/lib/search/params";
import { searchListings } from "@/lib/demo/data";

describe("parseSearchParams", () => {
  it("parses the documented example", () => {
    const f = parseSearchParams(
      "city=los-angeles&from=2027-06-01&max=250000&room=private_room,entire_place&sort=price_asc",
    );
    expect(f).toEqual({
      city: "los-angeles",
      from: "2027-06-01",
      maxPrice: 250000,
      roomType: ["private_room", "entire_place"],
      sort: "price_asc",
    });
  });

  it("accepts URLSearchParams and Next.js searchParams records", () => {
    expect(parseSearchParams(new URLSearchParams({ city: "chicago" }))).toEqual({
      city: "chicago",
    });
    expect(parseSearchParams({ city: ["berkeley", "chicago"], beds: "2" })).toEqual({
      city: "berkeley",
      bedrooms: 2,
    });
  });

  it("drops malformed values without losing the rest", () => {
    const f = parseSearchParams(
      "city=Los Angeles&from=June&max=abc&room=castle&sort=random&beds=2",
    );
    expect(f).toEqual({ bedrooms: 2 });
  });

  it("drops a `to` earlier than `from` and a `max` below `min`", () => {
    expect(parseSearchParams("from=2027-07-01&to=2027-06-01")).toEqual({ from: "2027-07-01" });
    expect(parseSearchParams("min=200000&max=100000")).toEqual({ minPrice: 200000 });
    expect(parseSearchParams("min=100000&max=200000")).toEqual({
      minPrice: 100000,
      maxPrice: 200000,
    });
  });

  it("ignores unknown room types inside a list and dedupes", () => {
    expect(parseSearchParams("room=private_room,castle,private_room")).toEqual({
      roomType: ["private_room"],
    });
    expect(parseSearchParams("room=castle")).toEqual({});
  });

  it("treats gender=any and sort=recommended as unset", () => {
    expect(parseSearchParams("gender=any&sort=recommended")).toEqual({});
    expect(parseSearchParams("gender=women_only")).toEqual({ gender: "women_only" });
  });

  it("parses flags and amenity lists", () => {
    expect(parseSearchParams("groups=1&amenities=wifi,parking")).toEqual({
      groupsOnly: true,
      amenities: ["wifi", "parking"],
    });
    expect(parseSearchParams("groups=0")).toEqual({});
  });

  it("rejects impossible calendar dates", () => {
    expect(parseSearchParams("from=2027-02-30")).toEqual({});
  });
});

describe("toSearchParams and searchHref", () => {
  it("round-trips a full filter set with sorted keys", () => {
    const filters = parseSearchParams(
      "sort=discount&city=new-york&from=2027-06-10&to=2027-08-20&min=100000&max=300000&room=entire_place&beds=2&groups=1&gender=women_only&amenities=wifi,gym&q=loft",
    );
    const qs = toSearchParams(filters).toString();
    expect(qs).toBe(
      "amenities=wifi%2Cgym&beds=2&city=new-york&from=2027-06-10&gender=women_only&groups=1&max=300000&min=100000&q=loft&room=entire_place&sort=discount&to=2027-08-20",
    );
    expect(parseSearchParams(qs)).toEqual(filters);
  });

  it("omits defaults and returns a bare path when empty", () => {
    expect(searchHref({})).toBe("/search");
    expect(searchHref({ sort: "recommended", gender: "any" })).toBe("/search");
    expect(searchHref({ city: "berkeley" })).toBe("/search?city=berkeley");
  });
});

describe("countActiveFilters", () => {
  it("counts narrowing filters, not city or sort", () => {
    expect(countActiveFilters({ city: "chicago", sort: "price_asc" })).toBe(0);
    expect(
      countActiveFilters({
        from: "2027-06-01",
        maxPrice: 1,
        roomType: ["shared_room"],
        bedrooms: 1,
        groupsOnly: true,
        gender: "men_only",
        amenities: ["wifi"],
        query: "x",
      }),
    ).toBe(8);
  });
});

describe("parsed filters applied to seed data", () => {
  it("narrows by city and max price, and sorts ascending", () => {
    const all = searchListings(parseSearchParams("city=los-angeles"));
    const capped = searchListings(parseSearchParams("city=los-angeles&max=200000&sort=price_asc"));
    expect(all.length).toBeGreaterThan(capped.length);
    expect(capped.every((l) => l.priceCents <= 200000)).toBe(true);
    const prices = capped.map((l) => l.priceCents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});
