import { describe, expect, it } from "vitest";
import { COMMUTE_PROFILES, DETOUR_FACTOR, estimateCommuteMinutes, haversineKm } from "./geo";

describe("haversineKm", () => {
  it("is zero for the same point", () => {
    expect(haversineKm({ lat: 34, lng: -118 }, { lat: 34, lng: -118 })).toBe(0);
  });

  it("is symmetric", () => {
    const a = { lat: 34.0633, lng: -118.4456 };
    const b = { lat: 34.0195, lng: -118.4912 };
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 10);
  });

  it("matches a known distance (Westwood to Santa Monica office, about 6.43 km)", () => {
    expect(
      haversineKm({ lat: 34.0633, lng: -118.4456 }, { lat: 34.0195, lng: -118.4912 }),
    ).toBeCloseTo(6.432, 2);
  });

  it("matches a long known distance (SF to NYC, about 4130 km)", () => {
    const km = haversineKm({ lat: 37.7749, lng: -122.4194 }, { lat: 40.7128, lng: -74.006 });
    expect(km).toBeGreaterThan(4120);
    expect(km).toBeLessThan(4140);
  });
});

describe("estimateCommuteMinutes", () => {
  it("returns only the overhead for zero distance", () => {
    expect(estimateCommuteMinutes(0, "walk")).toBe(0);
    expect(estimateCommuteMinutes(0, "transit")).toBe(COMMUTE_PROFILES.transit.overheadMinutes);
  });

  it("applies the detour factor and mode speed", () => {
    // 10 km straight line by bike: 3 + (10 * 1.3 / 14) * 60 = 58.71 -> 59
    expect(estimateCommuteMinutes(10, "bike")).toBe(
      Math.round(3 + ((10 * DETOUR_FACTOR) / 14) * 60),
    );
    expect(estimateCommuteMinutes(10, "bike")).toBe(59);
  });

  it("orders modes by speed for the same distance", () => {
    const km = 8;
    expect(estimateCommuteMinutes(km, "walk")).toBeGreaterThan(estimateCommuteMinutes(km, "bike"));
    expect(estimateCommuteMinutes(km, "bike")).toBeGreaterThan(
      estimateCommuteMinutes(km, "transit"),
    );
    expect(estimateCommuteMinutes(km, "transit")).toBeGreaterThan(
      estimateCommuteMinutes(km, "drive"),
    );
  });

  it("treats negative distance as zero", () => {
    expect(estimateCommuteMinutes(-5, "drive")).toBe(COMMUTE_PROFILES.drive.overheadMinutes);
  });

  it("produces the worked example minutes", () => {
    const km = haversineKm({ lat: 34.0633, lng: -118.4456 }, { lat: 34.0195, lng: -118.4912 });
    expect(estimateCommuteMinutes(km, "transit")).toBe(36);
    expect(estimateCommuteMinutes(km, "bike")).toBe(39);
    const kmCulver = haversineKm(
      { lat: 34.0633, lng: -118.4456 },
      { lat: 34.0211, lng: -118.3965 },
    );
    expect(estimateCommuteMinutes(kmCulver, "drive")).toBe(23);
  });
});
