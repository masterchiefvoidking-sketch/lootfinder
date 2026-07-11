import type { GpsCoordinates } from "./types";

const EARTH_RADIUS_MI = 3958.8;

export function haversineMiles(a: GpsCoordinates, b: GpsCoordinates): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(EARTH_RADIUS_MI * 2 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export interface NearbyItem {
  label: string;
  distanceMiles: number;
  category: string;
}

/** Rank items by distance when user opts in to GPS. Privacy: caller must obtain consent. */
export function rankByProximity(
  user: GpsCoordinates,
  items: Array<{ label: string; category: string; latitude: number; longitude: number }>,
  maxMiles = 50,
): NearbyItem[] {
  return items
    .map((item) => ({
      label: item.label,
      category: item.category,
      distanceMiles: haversineMiles(user, {
        latitude: item.latitude,
        longitude: item.longitude,
        capturedAt: user.capturedAt,
      }),
    }))
    .filter((i) => i.distanceMiles <= maxMiles)
    .sort((a, b) => a.distanceMiles - b.distanceMiles);
}

export function formatDistance(miles: number): string {
  if (miles < 0.2) return "nearby";
  if (miles < 1) return `${Math.round(miles * 5280)} ft`;
  return `${miles.toFixed(1)} mi`;
}
