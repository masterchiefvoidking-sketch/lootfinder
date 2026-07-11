import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { assertProfileOwned } from "@/lib/auth/ownership";
import { getActiveProfileForMatching } from "@/lib/services/profile";
import { calculateProfileMatch, opportunityToMatchingInput } from "@/lib/matching";
import { computeBusinessWealthSignals } from "@/lib/business/scoring";
import { calculateAdaptiveBoost } from "@/lib/intelligence/ranking";
import { getIntelligenceContext } from "@/lib/services/intelligence";
import { getVerificationTrustBatch } from "@/lib/verification/query";
import type {
  GetRankedOpportunitiesInput,
  GetRankedOpportunitiesResult,
  RankableOpportunityInput,
  RankingContext,
  UserRankingResult,
} from "./types";
import { rankForUser } from "./engine";
import { isExpired } from "./urgency";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 100;
const DEFAULT_CANDIDATE_LIMIT = 250;

const candidateInclude = {
  score: true,
  source: true,
  savedLoot: true,
  analyses: { orderBy: { createdAt: "desc" as const }, take: 1 },
  opportunityVerification: true,
} satisfies Prisma.OpportunityInclude;

function buildCandidateWhere(
  userId: string,
  filters: GetRankedOpportunitiesInput["filters"],
  now = new Date(),
): Prisma.OpportunityWhereInput {
  const and: Prisma.OpportunityWhereInput[] = [{ userId }];

  if (filters?.categories?.length) and.push({ category: { in: filters.categories } });
  if (filters?.minScore != null) and.push({ score: { totalScore: { gte: filters.minScore } } });
  if (filters?.minValue != null) and.push({ estimatedValue: { gte: filters.minValue } });
  if (filters?.maxValue != null) and.push({ estimatedValue: { lte: filters.maxValue } });
  if (filters?.legendaryOnly) and.push({ score: { totalScore: { gte: 90 } } });
  if (filters?.status) and.push({ savedLoot: { status: filters.status as never } });
  if (filters?.excludeArchived !== false) {
    and.push({
      OR: [{ savedLoot: null }, { savedLoot: { status: { not: "ARCHIVED" } } }],
    });
  }
  if (filters?.excludeExpired !== false) {
    and.push({
      OR: [{ deadline: null }, { deadline: { gte: now } }],
    });
  }
  if (filters?.expiresThisWeek) {
    const weekEnd = new Date(now);
    weekEnd.setDate(weekEnd.getDate() + 7);
    and.push({ deadline: { gte: now, lte: weekEnd } });
  }
  if (filters?.q) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { title: { contains: q } },
        { summary: { contains: q } },
        { eligibility: { contains: q } },
      ],
    });
  }

  return { AND: and };
}

export async function getOpportunityCandidates(input: {
  userId: string;
  profileId?: string | null;
  context: RankingContext;
  filters?: GetRankedOpportunitiesInput["filters"];
  cursor?: string;
  candidateLimit?: number;
}) {
  if (input.profileId) {
    await assertProfileOwned(input.userId, input.profileId);
  }
  const limit = Math.min(input.candidateLimit ?? DEFAULT_CANDIDATE_LIMIT, 500);
  const now = new Date();
  const where = buildCandidateWhere(input.userId, input.filters, now);

  const [linkedIds, opportunities] = await Promise.all([
    prisma.projectOpportunity.findMany({
      where: { project: { userId: input.userId } },
      select: { opportunityId: true },
    }),
    prisma.opportunity.findMany({
      where: {
        ...where,
        ...(input.cursor ? { id: { lt: input.cursor } } : {}),
      },
      include: candidateInclude,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: limit,
    }),
  ]);

  const linkedSet = new Set(linkedIds.map((l) => l.opportunityId));
  return { opportunities, linkedSet, now };
}

export async function toRankableInputs(
  userId: string,
  opportunities: Awaited<ReturnType<typeof getOpportunityCandidates>>["opportunities"],
  linkedSet: Set<string>,
  query?: string,
): Promise<RankableOpportunityInput[]> {
  const profile = await getActiveProfileForMatching(userId);
  let intelligenceCtx: Awaited<ReturnType<typeof getIntelligenceContext>> | null = null;
  try {
    intelligenceCtx = await getIntelligenceContext();
  } catch {
    intelligenceCtx = null;
  }

  const oppIds = opportunities.map((o) => o.id);
  const trustBatch = await getVerificationTrustBatch(userId, oppIds);

  return opportunities.map((opp) => {
    const match = profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined;

    let userPreferenceScore = 50;
    let isExcludedCategory = false;
    let isExcludedSource = false;

    if (intelligenceCtx) {
      const boost = calculateAdaptiveBoost(
        {
          id: opp.id,
          category: opp.category,
          estimatedValue: opp.estimatedValue,
          effortLevel: opp.effortLevel,
          paperworkBurden: opp.paperworkBurden,
          contractBurden: opp.contractBurden,
          locationLimits: opp.locationLimits,
          sourceId: opp.sourceId,
          sourceName: opp.source?.name,
          lootScore: opp.score?.totalScore ?? 0,
          matchScore: match?.matchScore ?? 0,
          deadline: opp.deadline,
        },
        intelligenceCtx.prefs,
        intelligenceCtx.settings,
        intelligenceCtx.outcomeHistory,
        intelligenceCtx.feedbackSummary,
      );
      userPreferenceScore = boost.intelligenceScore;
      isExcludedCategory = intelligenceCtx.settings.excludedCategories.includes(opp.category);
      isExcludedSource = opp.sourceId
        ? intelligenceCtx.settings.excludedSourceIds.includes(opp.sourceId)
        : false;
    }

    const business = computeBusinessWealthSignals({
      title: opp.title,
      summary: opp.summary,
      category: opp.category,
      estimatedValue: opp.estimatedValue,
      effortLevel: opp.effortLevel,
      deadline: opp.deadline,
      upfrontCost: opp.upfrontCost,
      repeatability: opp.repeatability,
      profile,
    });

    return {
      id: opp.id,
      title: opp.title,
      category: opp.category,
      estimatedValue: opp.estimatedValue,
      effortLevel: opp.effortLevel,
      estimatedTimeMinutes: opp.estimatedTimeMinutes,
      deadline: opp.deadline,
      createdAt: opp.createdAt,
      updatedAt: opp.updatedAt,
      lootScore: opp.score?.totalScore ?? 0,
      matchScore: match?.matchScore ?? 0,
      matchLabel: match?.matchLabel,
      confirmedIneligible: match?.matchScore != null && match.matchScore < 20,
      sourceTrustLevel: opp.source?.trustLevel,
      confidenceScore: trustBatch.get(opp.id)?.confidenceScore ?? null,
      conflictCount: trustBatch.get(opp.id)?.conflictCount ?? 0,
      verificationFreshness: trustBatch.get(opp.id)
        ? Math.max(0, 100 - (trustBatch.get(opp.id)!.freshnessScore ?? 100))
        : null,
      projectRelevance: linkedSet.has(opp.id) ? 85 : 20,
      userPreferenceScore,
      businessWealthScore: business.score,
      businessWealthExplanation: business.explanations.join("; ") || `Business wealth score ${business.score}`,
      pipelineStatus: opp.savedLoot?.status ?? null,
      scamRisk: opp.scamRisk,
      riskLevel: opp.riskLevel,
      isArchived: opp.savedLoot?.status === "ARCHIVED",
      isExcludedCategory,
      isExcludedSource,
      queryRelevance: query ? undefined : undefined,
    };
  });
}

export async function getRankedOpportunitiesForUser(
  input: GetRankedOpportunitiesInput,
): Promise<GetRankedOpportunitiesResult> {
  if (input.profileId) {
    await assertProfileOwned(input.userId, input.profileId);
  }
  const limit = Math.min(input.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
  const { opportunities, linkedSet } = await getOpportunityCandidates({
    userId: input.userId,
    profileId: input.profileId,
    context: input.context,
    filters: input.filters,
    cursor: input.cursor,
    candidateLimit: input.candidateLimit,
  });

  const rankable = await toRankableInputs(
    input.userId,
    opportunities,
    linkedSet,
    input.query ?? input.filters?.q,
  );

  const ranked = rankForUser({
    userId: input.userId,
    profileId: input.profileId,
    opportunities: rankable,
    options: {
      context: input.context,
      query: input.query ?? input.filters?.q,
    },
  });

  const active = ranked.filter((r) => !r.suppressed);
  const page = active.slice(0, limit);
  const nextCursor =
    active.length > limit ? page[page.length - 1]?.opportunityId ?? null : null;

  return {
    items: page,
    nextCursor,
    totalCandidates: opportunities.length,
  };
}

export function mergeRankingOntoItems<T extends { id: string }>(
  items: T[],
  rankings: UserRankingResult[],
): Array<T & { ranking: UserRankingResult }> {
  const map = new Map(rankings.map((r) => [r.opportunityId, r]));
  return items
    .map((item) => {
      const ranking = map.get(item.id);
      return ranking ? { ...item, ranking } : null;
    })
    .filter((x): x is T & { ranking: UserRankingResult } => x != null)
    .sort((a, b) => b.ranking.rankScore - a.ranking.rankScore);
}

export function filterExpiredForContext(
  deadline: Date | null,
  context: RankingContext,
  now = new Date(),
): boolean {
  if (!isExpired(deadline, now)) return true;
  return context === "COMMAND_CENTER" || context === "EXECUTIVE";
}
