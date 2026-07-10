import type { SearchResult } from "./types";

export function searchExecutive(
  query: string,
  corpus: SearchResult[],
  limit = 20,
): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return corpus.slice(0, limit);

  const scored = corpus
    .map((item) => {
      const titleMatch = item.title.toLowerCase().includes(q) ? 3 : 0;
      const subtitleMatch = item.subtitle?.toLowerCase().includes(q) ? 2 : 0;
      const typeMatch = item.type.toLowerCase().includes(q) ? 1 : 0;
      const score = titleMatch + subtitleMatch + typeMatch;
      return { item, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.item);
}
