import type { PatternInsight } from "./types";
import type { RelationshipConfidence } from "@/generated/prisma/client";

export interface InteractionRecord {
  opportunityId: string;
  category: string;
  action: string;
  timestamp: Date;
}

export function detectPatterns(
  interactions: InteractionRecord[],
  opportunities: { id: string; category: string; sourceId?: string | null; deadline?: Date | null }[]
): PatternInsight[] {
  const patterns: PatternInsight[] = [];

  const pairCounts = new Map<string, number>();
  const bySession = groupByTimeWindow(interactions, 30 * 60 * 1000);
  for (const session of bySession) {
    const ids = [...new Set(session.map((i) => i.opportunityId))];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const key = [ids[i], ids[j]].sort().join("|");
        pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
      }
    }
  }

  for (const [pair, count] of pairCounts) {
    if (count >= 2) {
      const [a, b] = pair.split("|");
      patterns.push({
        pattern: "frequently_viewed_together",
        description: `Opportunities viewed together ${count} times`,
        evidence: `Co-occurrence in ${count} sessions`,
        confidence: count >= 5 ? "CONFIRMED" : count >= 3 ? "LIKELY" : "POSSIBLE",
        count,
      });
    }
  }

  const catCounts = new Map<string, number>();
  for (const opp of opportunities) {
    catCounts.set(opp.category, (catCounts.get(opp.category) ?? 0) + 1);
  }
  const topCat = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topCat) {
    patterns.push({
      pattern: "popular_category",
      description: `${topCat[0].replace(/_/g, " ")} is the most common category`,
      evidence: `${topCat[1]} opportunities in database`,
      confidence: "CONFIRMED",
      count: topCat[1],
    });
  }

  const seasonal = detectSeasonalPatterns(opportunities);
  patterns.push(...seasonal);

  const missedDeadlines = opportunities.filter(
    (o) => o.deadline && o.deadline.getTime() < Date.now()
  ).length;
  if (missedDeadlines > 0) {
    patterns.push({
      pattern: "expired_opportunities",
      description: `${missedDeadlines} opportunities have passed deadlines`,
      evidence: "Deadline analysis of current dataset",
      confidence: "CONFIRMED",
      count: missedDeadlines,
    });
  }

  return patterns.sort((a, b) => b.count - a.count);
}

function groupByTimeWindow(records: InteractionRecord[], windowMs: number): InteractionRecord[][] {
  if (records.length === 0) return [];
  const sorted = [...records].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  const groups: InteractionRecord[][] = [];
  let current: InteractionRecord[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].timestamp.getTime() - sorted[i - 1].timestamp.getTime() <= windowMs) {
      current.push(sorted[i]);
    } else {
      groups.push(current);
      current = [sorted[i]];
    }
  }
  groups.push(current);
  return groups;
}

function detectSeasonalPatterns(
  opportunities: { deadline?: Date | null; category: string }[]
): PatternInsight[] {
  const monthCounts = new Map<number, number>();
  for (const o of opportunities) {
    if (!o.deadline) continue;
    const month = o.deadline.getMonth();
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
  }
  const peak = [...monthCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!peak || peak[1] < 2) return [];

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return [{
    pattern: "seasonal_deadlines",
    description: `Peak deadline month: ${monthNames[peak[0]]}`,
    evidence: `${peak[1]} opportunities with deadlines in ${monthNames[peak[0]]}`,
    confidence: peak[1] >= 4 ? "LIKELY" : "POSSIBLE",
    count: peak[1],
  }];
}

export function commonDocumentRequirements(categories: string[]): PatternInsight[] {
  const docs = ["W-9", "Business Registration", "Proof of Insurance", "Tax Returns", "Bank Statements"];
  return docs.map((doc, i) => ({
    pattern: "common_document",
    description: `${doc} frequently required`,
    evidence: `Common across ${categories.slice(0, 3).join(", ")} programs`,
    confidence: (i < 2 ? "CONFIRMED" : "LIKELY") as RelationshipConfidence,
    count: 5 - i,
  }));
}
