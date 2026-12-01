import type { CommuteMode } from "./types";

export type LatLng = { lat: number; lng: number };

/** Mean Earth radius, km (IUGG). */
const EARTH_RADIUS_KM = 6371.0088;

/**
 * Street networks are longer than the straight line. 1.3 is the usual
 * urban detour factor used in transport planning.
 */
export const DETOUR_FACTOR = 1.3;

/**
 * Effective door-to-door speeds (km/h) and fixed overhead (minutes) per mode.
 * Overhead covers unlocking a bike, waiting for a bus, or parking.
 */
export const COMMUTE_PROFILES: Record<CommuteMode, { speedKmh: number; overheadMinutes: number }> =
  {
    walk: { speedKmh: 4.5, overheadMinutes: 0 },
    bike: { speedKmh: 14, overheadMinutes: 3 },
    transit: { speedKmh: 18, overheadMinutes: 8 },
    drive: { speedKmh: 28, overheadMinutes: 5 },
  };

const toRadians = (deg: number): number => (deg * Math.PI) / 180;

/** Great-circle distance in km between two points. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Straight-line km to an estimated commute in whole minutes:
 * overhead + (km * DETOUR_FACTOR / speed) * 60, rounded.
 */
export function estimateCommuteMinutes(km: number, mode: CommuteMode): number {
  const profile = COMMUTE_PROFILES[mode];
  const safeKm = Math.max(0, km);
  return Math.round(profile.overheadMinutes + ((safeKm * DETOUR_FACTOR) / profile.speedKmh) * 60);
}
