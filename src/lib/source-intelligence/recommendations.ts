import type { SourceRecommendationResult, SourceForRanking } from "./types";
import { REPUTATION_SCORES, CATEGORY_LABELS } from "./types";

export interface UserContext {
  location?: string;
  industry?: string;
  businessType?: string;
  preferredCategories?: string[];
  favoriteSourceIds?: string[];
  successfulCategories?: { category: string; wins: number }[];
  goals?: string[];
}

export function recommendSources(
  sources: SourceForRanking[],
  userContext: UserContext,
  limit = 5
): SourceRecommendationResult[] {
  const recommendations: SourceRecommendationResult[] = [];

  for (const source of sources) {
    if (!source.isActive || source.reputation === "BLOCKED" || source.complianceStatus === "BLOCKED") {
      continue;
    }

    const factors: string[] = [];
    let score = source.metrics?.intelligenceScore ?? 0;

    score += (REPUTATION_SCORES[source.reputation] ?? 0) * 0.2;
    if (source.reputation === "OFFICIAL_GOVERNMENT" || source.reputation === "VERIFIED") {
      factors.push("High trust reputation");
    }

    if (userContext.location) {
      const geo = matchGeography(source, userContext.location);
      if (geo.score > 0) {
        score += geo.score;
        factors.push(geo.explanation);
      }
    }

    if (userContext.industry && source.primaryCategory) {
      const cat = source.primaryCategory;
      if (
        (userContext.industry.toLowerCase().includes("construction") &&
          ["CONSTRUCTION_SUPPLIER", "MANUFACTURER", "GOVERNMENT"].includes(cat)) ||
        (userContext.industry.toLowerCase().includes("real estate") &&
          ["REAL_ESTATE", "BANK", "GOVERNMENT"].includes(cat))
      ) {
        score += 15;
        factors.push(`Matches your industry (${userContext.industry})`);
      }
    }

    if (userContext.preferredCategories?.length && source.primaryCategory) {
      if (userContext.preferredCategories.includes(source.primaryCategory)) {
        score += 12;
        factors.push("Matches your preferred categories");
      }
    }

    if (userContext.successfulCategories?.length && source.primaryCategory) {
      const match = userContext.successfulCategories.find(
        (c) => c.category === source.primaryCategory && c.wins > 0
      );
      if (match) {
        score += match.wins * 5;
        factors.push(`You've had ${match.wins} success(es) in this category`);
      }
    }

    if (source.metrics && source.metrics.averageValue >= 1000) {
      score += 8;
      factors.push(`High average value ($${source.metrics.averageValue.toLocaleString()})`);
    }

    if (source.metrics && source.metrics.winRate >= 50) {
      score += 10;
      factors.push(`${source.metrics.winRate}% win rate`);
    }

    if (userContext.favoriteSourceIds?.includes(source.id)) {
      score += 20;
      factors.push("Previously engaged source");
    }

    if (factors.length === 0 && score < 30) continue;

    const explanation = buildExplanation(source.name, factors, score);
    recommendations.push({
      sourceId: source.id,
      sourceName: source.name,
      score: Math.round(score),
      explanation,
      factors,
    });
  }

  return recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
}

function matchGeography(
  source: SourceForRanking,
  userLocation: string
): { score: number; explanation: string } {
  const loc = userLocation.toLowerCase();
  const parts = loc.split(/[,\s]+/).filter((p) => p.length > 2);

  if (source.country && loc.includes(source.country.toLowerCase())) {
    return { score: 5, explanation: "Same country" };
  }
  if (source.stateProvince && parts.some((p) => source.stateProvince.toLowerCase().includes(p))) {
    return { score: 15, explanation: `Relevant to your state/region (${source.stateProvince})` };
  }
  if (source.city && parts.some((p) => source.city.toLowerCase().includes(p))) {
    return { score: 20, explanation: `Local source (${source.city})` };
  }
  if (!source.stateProvince && !source.city && source.country === "United States") {
    return { score: 8, explanation: "Nationwide US coverage" };
  }
  return { score: 0, explanation: "" };
}

function buildExplanation(name: string, factors: string[], score: number): string {
  if (factors.length === 0) {
    return `${name} may be worth exploring based on general performance metrics.`;
  }
  const top = factors.slice(0, 3).join("; ");
  return `Recommended ${name} (score ${score}) because: ${top}.`;
}

export function explainRecommendation(result: SourceRecommendationResult): string[] {
  return [
    result.explanation,
    ...result.factors.map((f) => `• ${f}`),
    "Recommendations are based on performance data, geography, and your profile — not sensitive inferences.",
  ];
}
