export function normalizeListingTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectDuplicate(
  normalizedTitle: string,
  existing: { id: string; normalizedTitle: string }[],
  threshold = 0.85
): { isDuplicate: boolean; matchId?: string } {
  for (const item of existing) {
    if (item.normalizedTitle === normalizedTitle) {
      return { isDuplicate: true, matchId: item.id };
    }
    const similarity = jaccardSimilarity(normalizedTitle, item.normalizedTitle);
    if (similarity >= threshold) {
      return { isDuplicate: true, matchId: item.id };
    }
  }
  return { isDuplicate: false };
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(a.split(" ").filter(Boolean));
  const setB = new Set(b.split(" ").filter(Boolean));
  if (setA.size === 0 && setB.size === 0) return 1;
  const intersection = [...setA].filter((x) => setB.has(x)).length;
  const union = new Set([...setA, ...setB]).size;
  return union > 0 ? intersection / union : 0;
}

export const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  WATCHING: ["INTERESTED", "PASSED", "ARCHIVED"],
  INTERESTED: ["CONTACTED", "PASSED", "ARCHIVED", "WATCHING"],
  CONTACTED: ["OFFER_MADE", "PASSED", "ARCHIVED"],
  OFFER_MADE: ["PURCHASED", "PASSED", "ARCHIVED"],
  PURCHASED: ["ARCHIVED"],
  PASSED: ["WATCHING", "ARCHIVED"],
  EXPIRED: ["ARCHIVED"],
  SOLD: ["ARCHIVED"],
  ARCHIVED: [],
};

export function canTransitionStatus(from: string, to: string): boolean {
  const allowed = VALID_STATUS_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}
