/**
 * Map helpers for search and listing pages. Pure and deterministic so the
 * same listing always lands on the same masked point and clusters do not
 * jump between renders.
 */

export type LatLng = { lat: number; lng: number };

export type MapPin = LatLng & {
  slug: string;
  priceCents: number;
  citySlug: string;
};

export type MapCluster = LatLng & {
  key: string;
  count: number;
  fromCents: number;
  slugs: string[];
};

export type MapFeature = { type: "pin"; pin: MapPin } | { type: "cluster"; cluster: MapCluster };

export type Bounds = { north: number; south: number; east: number; west: number };

/** FNV-1a 32-bit hash; small and stable across runtimes. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Jitter radius in degrees; about 110 m north-south, less east-west. */
export const MASK_JITTER = 0.0012;

/**
 * Address masking: shift the true point by a deterministic offset derived
 * from the slug, so the pin sits near but never on the building. The offset
 * magnitude is in [0.4, 1] x MASK_JITTER so it is never zero.
 */
export function maskedPoint(slug: string, lat: number, lng: number): LatLng {
  const h = hashString(slug);
  const angle = ((h & 0xffff) / 0xffff) * Math.PI * 2;
  const radius = MASK_JITTER * (0.4 + 0.6 * (((h >>> 16) & 0xffff) / 0xffff));
  return {
    lat: round6(lat + Math.sin(angle) * radius),
    lng: round6(lng + Math.cos(angle) * radius),
  };
}

function round6(n: number) {
  return Math.round(n * 1e6) / 1e6;
}

export type ClusterOptions = {
  /** Cluster only when a city has more pins than this. */
  cityThreshold?: number;
  /** Grid cell size in degrees. */
  grid?: number;
  /** At or past this zoom, never cluster. */
  unclusterZoom?: number;
};

/**
 * Group pins into clusters when a city has more than `cityThreshold` pins and
 * the map is zoomed out below `unclusterZoom`. Pins are snapped to a
 * `grid`-degree lattice; cells with a single pin stay as pins. Output order is
 * stable: pins and clusters in the order their first member appeared.
 */
export function clusterPins(
  pins: readonly MapPin[],
  zoom: number,
  { cityThreshold = 12, grid = 0.01, unclusterZoom = 13 }: ClusterOptions = {},
): MapFeature[] {
  if (zoom >= unclusterZoom) return pins.map((pin) => ({ type: "pin", pin }));

  const perCity = new Map<string, number>();
  for (const p of pins) perCity.set(p.citySlug, (perCity.get(p.citySlug) ?? 0) + 1);

  const cells = new Map<string, MapPin[]>();
  const order: string[] = [];
  for (const p of pins) {
    const dense = (perCity.get(p.citySlug) ?? 0) > cityThreshold;
    const key = dense
      ? `${p.citySlug}:${Math.round(p.lat / grid)}:${Math.round(p.lng / grid)}`
      : `pin:${p.slug}`;
    const list = cells.get(key);
    if (list) list.push(p);
    else {
      cells.set(key, [p]);
      order.push(key);
    }
  }

  const out: MapFeature[] = [];
  for (const key of order) {
    const members = cells.get(key) ?? [];
    const first = members[0];
    if (!first) continue;
    if (members.length === 1) {
      out.push({ type: "pin", pin: first });
      continue;
    }
    const lat = members.reduce((s, m) => s + m.lat, 0) / members.length;
    const lng = members.reduce((s, m) => s + m.lng, 0) / members.length;
    out.push({
      type: "cluster",
      cluster: {
        key,
        lat: round6(lat),
        lng: round6(lng),
        count: members.length,
        fromCents: Math.min(...members.map((m) => m.priceCents)),
        slugs: members.map((m) => m.slug),
      },
    });
  }
  return out;
}

/** True when the point is inside the bounds (inclusive). Handles the antimeridian. */
export function inBounds(point: LatLng, b: Bounds): boolean {
  if (point.lat < b.south || point.lat > b.north) return false;
  if (b.west <= b.east) return point.lng >= b.west && point.lng <= b.east;
  return point.lng >= b.west || point.lng <= b.east;
}

export function countInBounds(points: readonly LatLng[], b: Bounds | null): number {
  if (!b) return points.length;
  return points.filter((p) => inBounds(p, b)).length;
}

/** Smallest box around the points, padded so edge pins are not cut off. Null for no points. */
export function boundsFor(points: readonly LatLng[], padDegrees = 0.004): Bounds | null {
  if (points.length === 0) return null;
  let north = -90;
  let south = 90;
  let east = -180;
  let west = 180;
  for (const p of points) {
    north = Math.max(north, p.lat);
    south = Math.min(south, p.lat);
    east = Math.max(east, p.lng);
    west = Math.min(west, p.lng);
  }
  return {
    north: north + padDegrees,
    south: south - padDegrees,
    east: east + padDegrees,
    west: west - padDegrees,
  };
}
