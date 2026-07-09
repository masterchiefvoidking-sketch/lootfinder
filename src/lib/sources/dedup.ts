export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeUrl(url: string | null | undefined): string {
  if (!url) return "";
  try {
    const parsed = new URL(url.trim());
    parsed.hash = "";
    let normalized = `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
    if (normalized.endsWith("/")) normalized = normalized.slice(0, -1);
    return normalized.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

export interface DedupCandidate {
  id: string;
  title: string;
  sourceUrl?: string | null;
  estimatedValue?: number;
  deadline?: Date | null;
  sourceId?: string | null;
}

export interface DedupMatch {
  candidateId: string;
  reason: string;
  confidence: "high" | "medium" | "low";
}

export function findDuplicate(
  item: {
    title: string;
    sourceUrl?: string | null;
    estimatedValue?: number;
    deadline?: Date | null;
    sourceId?: string | null;
  },
  existing: DedupCandidate[]
): DedupMatch | null {
  const normTitle = normalizeTitle(item.title);
  const normUrl = normalizeUrl(item.sourceUrl);

  for (const candidate of existing) {
    const candidateNormTitle = normalizeTitle(candidate.title);
    const candidateNormUrl = normalizeUrl(candidate.sourceUrl);

    if (normUrl && candidateNormUrl && normUrl === candidateNormUrl) {
      return { candidateId: candidate.id, reason: "Exact URL match", confidence: "high" };
    }

    if (normTitle && candidateNormTitle && normTitle === candidateNormTitle) {
      if (item.sourceId && candidate.sourceId && item.sourceId === candidate.sourceId) {
        return { candidateId: candidate.id, reason: "Same title and source", confidence: "high" };
      }
      return { candidateId: candidate.id, reason: "Normalized title match", confidence: "medium" };
    }

    if (
      normTitle.length > 10 &&
      candidateNormTitle.length > 10 &&
      (normTitle.includes(candidateNormTitle) || candidateNormTitle.includes(normTitle))
    ) {
      const valueMatch =
        item.estimatedValue !== undefined &&
        candidate.estimatedValue !== undefined &&
        Math.abs(item.estimatedValue - candidate.estimatedValue) < 1;
      const deadlineMatch =
        item.deadline &&
        candidate.deadline &&
        item.deadline.toDateString() === candidate.deadline.toDateString();

      if (valueMatch || deadlineMatch) {
        return {
          candidateId: candidate.id,
          reason: "Similar title with matching value or deadline",
          confidence: "medium",
        };
      }
    }
  }

  return null;
}

export function findAllDuplicates(
  item: Parameters<typeof findDuplicate>[0],
  existing: DedupCandidate[]
): DedupMatch[] {
  const matches: DedupMatch[] = [];
  const seen = new Set<string>();

  for (const candidate of existing) {
    const match = findDuplicate(item, [candidate]);
    if (match && !seen.has(match.candidateId)) {
      matches.push(match);
      seen.add(match.candidateId);
    }
  }
  return matches;
}
