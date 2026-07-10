import type { GeographicCluster } from "./types";

export function extractLocationParts(locationLimits: string): { state: string; city: string } {
  const stateMatch = locationLimits.match(/\b([A-Z]{2})\b/);
  const cityPatterns = /(?:in|for)\s+([A-Za-z\s]+?)(?:,|\s+TX|\s+CA|\s+NY)/i;
  const cityMatch = locationLimits.match(cityPatterns);
  return {
    state: stateMatch?.[1] ?? "",
    city: cityMatch?.[1]?.trim() ?? "",
  };
}

export function buildGeographicClusters(
  opportunities: { id: string; title: string; locationLimits: string; category: string }[]
): GeographicCluster[] {
  const clusters = new Map<string, GeographicCluster>();

  for (const opp of opportunities) {
    const { state, city } = extractLocationParts(opp.locationLimits);
    const key = state || "National";
    const existing = clusters.get(key) ?? {
      location: state ? `${state}${city ? ` — ${city}` : ""}` : "National / Online",
      state: state || "US",
      city: city || "",
      opportunityCount: 0,
      programs: [],
    };
    existing.opportunityCount++;
    if (existing.programs.length < 5) existing.programs.push(opp.title);
    clusters.set(key, existing);
  }

  return [...clusters.values()].sort((a, b) => b.opportunityCount - a.opportunityCount);
}

export function filterByRadius(
  opportunities: { latitude?: number | null; longitude?: number | null; locationLimits: string }[],
  centerLat: number,
  centerLng: number,
  radiusMiles: number
): typeof opportunities {
  return opportunities.filter((o) => {
    if (o.latitude != null && o.longitude != null) {
      const dist = haversineMiles(centerLat, centerLng, o.latitude, o.longitude);
      return dist <= radiusMiles;
    }
    return true;
  });
}

function haversineMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
