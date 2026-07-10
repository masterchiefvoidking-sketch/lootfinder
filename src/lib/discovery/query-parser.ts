import type { ParsedQuery } from "./types";

export function parseNaturalLanguageQuery(raw: string): ParsedQuery {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { keywords: [], phrases: [], mustInclude: [], mustExclude: [], raw: "" };
  }

  const phrases: string[] = [];
  const withoutPhrases = trimmed.replace(/"([^"]+)"/g, (_, phrase: string) => {
    phrases.push(phrase.toLowerCase());
    return "";
  });

  const tokens = withoutPhrases
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const keywords: string[] = [];
  const mustInclude: string[] = [];
  const mustExclude: string[] = [];

  let negate = false;
  let orMode = false;

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === "not" || lower === "-") {
      negate = true;
      continue;
    }
    if (lower === "and") continue;
    if (lower === "or") {
      orMode = true;
      continue;
    }
    const cleaned = lower.replace(/[^\w-]/g, "");
    if (!cleaned) continue;
    if (negate) {
      mustExclude.push(cleaned);
      negate = false;
    } else if (orMode) {
      keywords.push(cleaned);
      orMode = false;
    } else {
      mustInclude.push(cleaned);
      keywords.push(cleaned);
    }
  }

  for (const phrase of phrases) {
    mustInclude.push(phrase);
    keywords.push(...phrase.split(/\s+/));
  }

  return {
    keywords: [...new Set(keywords)],
    phrases,
    mustInclude: [...new Set(mustInclude)],
    mustExclude: [...new Set(mustExclude)],
    raw: trimmed,
  };
}

export function buildSearchTerms(parsed: ParsedQuery): string[] {
  return [...parsed.phrases, ...parsed.mustInclude];
}

export function matchesParsedQuery(
  haystack: string,
  parsed: ParsedQuery
): boolean {
  const text = haystack.toLowerCase();
  if (!parsed.raw) return true;

  for (const ex of parsed.mustExclude) {
    if (text.includes(ex)) return false;
  }

  if (parsed.phrases.length) {
    const phraseMatch = parsed.phrases.some((p) => text.includes(p));
    if (!phraseMatch && parsed.mustInclude.length === 0) return false;
  }

  if (parsed.mustInclude.length === 0 && parsed.phrases.length === 0) {
    return parsed.keywords.some((k) => text.includes(k));
  }

  return parsed.mustInclude.every((term) => text.includes(term));
}

export function getRecentSearchSuggestions(recent: string[]): { text: string; type: "recent" }[] {
  return recent.slice(0, 5).map((text) => ({ text, type: "recent" as const }));
}

export function getPopularSuggestions(): { text: string; type: "popular" }[] {
  return [
    { text: "Business grants for contractors", type: "popular" as const },
    { text: "Dump trailer rebates", type: "popular" as const },
    { text: "Small business startup funding", type: "popular" as const },
    { text: "HVAC rebates", type: "popular" as const },
    { text: "Property tax exemptions", type: "popular" as const },
    { text: "First-time homebuyer programs", type: "popular" as const },
  ];
}
