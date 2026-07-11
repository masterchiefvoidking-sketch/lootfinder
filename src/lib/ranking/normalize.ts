const TRUST_SCORES: Record<string, number> = {
  VERIFIED: 100,
  HIGH: 85,
  MEDIUM: 65,
  LOW: 40,
  UNVERIFIED: 25,
};

const NEUTRAL = 50;

export function normalizeScore0to100(value: number | null | undefined, neutral = NEUTRAL): number {
  if (value == null || Number.isNaN(value)) return neutral;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function normalizeTrustLevel(level?: string | null): number {
  if (!level) return NEUTRAL;
  return TRUST_SCORES[level.toUpperCase()] ?? NEUTRAL;
}

export function normalizeBooleanFit(isFit: boolean | undefined, neutral = NEUTRAL): number {
  if (isFit === undefined) return neutral;
  return isFit ? 85 : 20;
}

export function normalizeValue(value: number, cap = 50000): number {
  return Math.min(100, Math.round((value / cap) * 100));
}

export function normalizeFreshness(updatedAt: Date, now = new Date()): number {
  const days = (now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.min(100, Math.round(100 - days * 3)));
}

export function normalizeQueryRelevance(title: string, query?: string): number | null {
  if (!query?.trim()) return null;
  const q = query.trim().toLowerCase();
  const t = title.toLowerCase();
  if (t === q) return 100;
  if (t.includes(q)) return 90;
  const tokens = q.split(/\s+/).filter(Boolean);
  const hits = tokens.filter((tok) => t.includes(tok));
  if (hits.length === 0) return 15;
  return Math.min(100, Math.round((hits.length / tokens.length) * 85));
}

export function normalizeEffortPreference(effortLevel: string): number {
  const map: Record<string, number> = {
    MINIMAL: 100,
    LOW: 80,
    MEDIUM: 60,
    HIGH: 35,
    EXTREME: 15,
  };
  return map[effortLevel] ?? NEUTRAL;
}
