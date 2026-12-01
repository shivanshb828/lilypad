import { describe, expect, it } from "vitest";
import {
  boundsFor,
  clusterPins,
  countInBounds,
  hashString,
  inBounds,
  MASK_JITTER,
  maskedPoint,
  type MapPin,
} from "@/lib/search/geo";
import { SEED_LISTINGS } from "@/db/seed/data";

describe("maskedPoint", () => {
  it("is deterministic for the same slug", () => {
    const a = maskedPoint("sunny-3-bed-kelton-ave-westwood", 34.0652, -118.4498);
    const b = maskedPoint("sunny-3-bed-kelton-ave-westwood", 34.0652, -118.4498);
    expect(a).toEqual(b);
  });

  it("never lands on the exact point and stays within the jitter radius", () => {
    for (const l of SEED_LISTINGS) {
      const m = maskedPoint(l.slug, l.lat, l.lng);
      const dLat = Math.abs(m.lat - l.lat);
      const dLng = Math.abs(m.lng - l.lng);
      expect(dLat + dLng).toBeGreaterThan(0.0002);
      expect(Math.hypot(dLat, dLng)).toBeLessThanOrEqual(MASK_JITTER + 1e-6);
    }
  });

  it("gives different slugs different offsets", () => {
    const a = maskedPoint("a-slug", 34, -118);
    const b = maskedPoint("b-slug", 34, -118);
    expect(a).not.toEqual(b);
  });

  it("hashes stably", () => {
    expect(hashString("lilypad")).toBe(hashString("lilypad"));
    expect(hashString("lilypad")).not.toBe(hashString("lilypae"));
  });
});

function pin(slug: string, lat: number, lng: number, priceCents: number, citySlug = "la"): MapPin {
  return { slug, lat, lng, priceCents, citySlug };
}

describe("clusterPins", () => {
  const dense: MapPin[] = Array.from({ length: 14 }, (_, i) =>
    // Two 0.01 cells: 7 pins near 34.06 and 7 near 34.08.
    pin(
      `la-${i}`,
      i < 7 ? 34.061 + i * 0.0005 : 34.078 + (i - 7) * 0.0005,
      -118.45,
      100000 + i * 1000,
    ),
  );

  it("does not cluster a city at or under the threshold", () => {
    const sparse = dense.slice(0, 12);
    const out = clusterPins(sparse, 11);
    expect(out.every((f) => f.type === "pin")).toBe(true);
    expect(out).toHaveLength(12);
  });

  it("clusters a dense city on a 0.01 grid with count and lowest price", () => {
    const out = clusterPins(dense, 11);
    const clusters = out.filter((f) => f.type === "cluster");
    expect(clusters).toHaveLength(2);
    const first = clusters[0];
    if (first?.type !== "cluster") throw new Error("expected cluster");
    expect(first.cluster.count).toBe(7);
    expect(first.cluster.fromCents).toBe(100000);
    expect(first.cluster.slugs).toContain("la-0");
  });

  it("unclusters at zoom 13 and above", () => {
    expect(clusterPins(dense, 13).every((f) => f.type === "pin")).toBe(true);
    expect(clusterPins(dense, 12.9).some((f) => f.type === "cluster")).toBe(true);
  });

  it("leaves other cities alone while clustering a dense one", () => {
    const mixed = [...dense, pin("sf-1", 37.77, -122.42, 200000, "sf")];
    const out = clusterPins(mixed, 10);
    expect(
      out.filter((f) => f.type === "pin").map((f) => (f.type === "pin" ? f.pin.slug : "")),
    ).toEqual(["sf-1"]);
  });

  it("keeps single-pin cells as pins", () => {
    const withLoner = [...dense, pin("la-far", 34.2, -118.45, 90000)];
    const out = clusterPins(withLoner, 10);
    expect(out.some((f) => f.type === "pin" && f.pin.slug === "la-far")).toBe(true);
  });
});

describe("bounds", () => {
  const b = { north: 34.1, south: 34.0, east: -118.4, west: -118.5 };

  it("tests membership inclusively", () => {
    expect(inBounds({ lat: 34.05, lng: -118.45 }, b)).toBe(true);
    expect(inBounds({ lat: 34.1, lng: -118.4 }, b)).toBe(true);
    expect(inBounds({ lat: 34.15, lng: -118.45 }, b)).toBe(false);
    expect(inBounds({ lat: 34.05, lng: -118.3 }, b)).toBe(false);
  });

  it("handles a box that crosses the antimeridian", () => {
    const cross = { north: 10, south: -10, east: -170, west: 170 };
    expect(inBounds({ lat: 0, lng: 175 }, cross)).toBe(true);
    expect(inBounds({ lat: 0, lng: -175 }, cross)).toBe(true);
    expect(inBounds({ lat: 0, lng: 0 }, cross)).toBe(false);
  });

  it("counts everything when bounds are unknown", () => {
    expect(countInBounds([{ lat: 1, lng: 1 }], null)).toBe(1);
    expect(
      countInBounds(
        [
          { lat: 34.05, lng: -118.45 },
          { lat: 0, lng: 0 },
        ],
        b,
      ),
    ).toBe(1);
  });

  it("builds padded bounds around points", () => {
    expect(boundsFor([])).toBeNull();
    const out = boundsFor(
      [
        { lat: 34, lng: -118 },
        { lat: 35, lng: -117 },
      ],
      0.1,
    );
    expect(out).toEqual({ north: 35.1, south: 33.9, east: -116.9, west: -118.1 });
  });
});
