import type { FeedSection } from "./types";
import type { DiscoveryFeedType } from "@/generated/prisma/client";
import type { FilterableOpportunity } from "./filters";
import { rankOpportunity } from "./ranking";

export const FEED_DEFINITIONS: { feedType: DiscoveryFeedType; title: string; reason: string }[] = [
  { feedType: "NEW_OPPORTUNITIES", title: "New Opportunities", reason: "Recently added to LootFinder" },
  { feedType: "TRENDING", title: "Trending", reason: "High engagement and strong loot scores" },
  { feedType: "RECOMMENDED", title: "Recommended for You", reason: "Matched to your profile and preferences" },
  { feedType: "HIGH_CONFIDENCE", title: "High Confidence", reason: "Verified sources with strong legitimacy scores" },
  { feedType: "LEGENDARY_LOOT", title: "Legendary Loot", reason: "Loot score 90 or higher" },
  { feedType: "RECENTLY_UPDATED", title: "Recently Updated", reason: "Updated in the last 7 days" },
  { feedType: "NEAR_EXPIRATION", title: "Near Expiration", reason: "Deadlines within 14 days" },
  { feedType: "LOCAL_PROGRAMS", title: "Local Programs", reason: "Programs in your area" },
  { feedType: "FAVORITE_CATEGORIES", title: "Favorite Categories", reason: "Based on your preferred categories" },
  { feedType: "PREVIOUSLY_MISSED", title: "Previously Missed", reason: "High-value opportunities you haven't viewed" },
];

export function generateFeedSections(
  opportunities: FilterableOpportunity[],
  favoriteCategories: string[] = [],
  viewedIds: Set<string> = new Set(),
  rankScoreById: Map<string, number> = new Map(),
): FeedSection[] {
  const rankScore = (id: string, fallback: number) => rankScoreById.get(id) ?? fallback;
  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const twoWeeks = now + 14 * 24 * 60 * 60 * 1000;

  const sections: FeedSection[] = [];

  const newOpps = opportunities
    .filter((o) => o.createdAt.getTime() >= weekAgo)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);
  if (newOpps.length) {
    sections.push({
      feedType: "NEW_OPPORTUNITIES",
      title: "New Opportunities",
      reason: "Recently added to LootFinder",
      opportunityIds: newOpps.map((o) => o.id),
    });
  }

  const trending = opportunities
    .filter((o) => (o.lootScore ?? 0) >= 70)
    .sort(
      (a, b) =>
        rankScore(b.id, b.lootScore ?? 0) - rankScore(a.id, a.lootScore ?? 0),
    )
    .slice(0, 6);
  if (trending.length) {
    sections.push({
      feedType: "TRENDING",
      title: "Trending",
      reason: "High loot scores and strong value",
      opportunityIds: trending.map((o) => o.id),
    });
  }

  const recommended = opportunities
    .filter((o) => (o.matchScore ?? 0) >= 40)
    .sort(
      (a, b) =>
        rankScore(b.id, b.matchScore ?? 0) - rankScore(a.id, a.matchScore ?? 0),
    )
    .slice(0, 6);
  if (recommended.length) {
    sections.push({
      feedType: "RECOMMENDED",
      title: "Recommended for You",
      reason: "Strong profile match based on your settings",
      opportunityIds: recommended.map((o) => o.id),
    });
  }

  const legendary = opportunities.filter((o) => (o.lootScore ?? 0) >= 90).slice(0, 6);
  if (legendary.length) {
    sections.push({
      feedType: "LEGENDARY_LOOT",
      title: "Legendary Loot",
      reason: "Loot score 90 or higher",
      opportunityIds: legendary.map((o) => o.id),
    });
  }

  const nearExpiration = opportunities
    .filter((o) => o.deadline && o.deadline.getTime() > now && o.deadline.getTime() <= twoWeeks)
    .sort((a, b) => (a.deadline?.getTime() ?? 0) - (b.deadline?.getTime() ?? 0))
    .slice(0, 6);
  if (nearExpiration.length) {
    sections.push({
      feedType: "NEAR_EXPIRATION",
      title: "Closing Soon",
      reason: "Deadlines within 14 days",
      opportunityIds: nearExpiration.map((o) => o.id),
    });
  }

  if (favoriteCategories.length) {
    const favCat = opportunities
      .filter((o) => favoriteCategories.includes(o.category))
      .slice(0, 6);
    if (favCat.length) {
      sections.push({
        feedType: "FAVORITE_CATEGORIES",
        title: "Favorite Categories",
        reason: `Matches your preferred categories: ${favoriteCategories.slice(0, 3).join(", ")}`,
        opportunityIds: favCat.map((o) => o.id),
      });
    }
  }

  const missed = opportunities
    .filter((o) => !viewedIds.has(o.id) && (o.lootScore ?? 0) >= 75)
    .sort(
      (a, b) =>
        rankScore(b.id, b.lootScore ?? 0) - rankScore(a.id, a.lootScore ?? 0),
    )
    .slice(0, 6);
  if (missed.length) {
    sections.push({
      feedType: "PREVIOUSLY_MISSED",
      title: "Previously Missed",
      reason: "High-value opportunities you haven't viewed yet",
      opportunityIds: missed.map((o) => o.id),
    });
  }

  return sections;
}

export function explainFeedItem(
  feedType: DiscoveryFeedType,
  opp: FilterableOpportunity
): string {
  const ranking = rankOpportunity({
    id: opp.id,
    title: opp.title,
    category: opp.category,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    estimatedTimeMinutes: opp.estimatedTimeMinutes,
    deadline: opp.deadline,
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
    lootScore: opp.lootScore ?? 0,
    matchScore: opp.matchScore ?? 0,
    sourceTrustLevel: opp.sourceTrustLevel,
  });

  const def = FEED_DEFINITIONS.find((f) => f.feedType === feedType);
  return `${def?.reason ?? "Recommended"}: ${ranking.summary}`;
}
