import { prisma } from "@/lib/prisma";
import {
  analyzeOpportunity,
  opportunityToAnalystInput,
  compareOpportunities,
  type AnalystResult,
  type ComparisonResult,
} from "@/lib/analyst";
import { getActiveProfileForMatching } from "./profile";
import { calculateProfileMatch, opportunityToMatchingInput } from "@/lib/matching";
import { recordTimelineEvent } from "./timeline";
import { getVerificationSummary } from "@/lib/verification/query";
import type { AnalystRecommendation } from "@/generated/prisma/client";

export async function runOpportunityAnalysis(opportunityId: string): Promise<AnalystResult> {
  const [opp, profile, previousAnalysis] = await Promise.all([
    prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        score: true,
        riskFlags: true,
        source: true,
        attachments: true,
      },
    }),
    getActiveProfileForMatching(),
    prisma.opportunityAnalysis.findFirst({
      where: { opportunityId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!opp) throw new Error("Opportunity not found");

  let verificationSummary = null;
  try {
    verificationSummary = await getVerificationSummary(opportunityId, opp.userId);
  } catch {
    verificationSummary = null;
  }

  const profileMatch = profile
    ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
    : undefined;

  const input = opportunityToAnalystInput({
    ...opp,
    score: opp.score,
    riskFlags: opp.riskFlags,
    source: opp.source
      ? {
          name: opp.source.name,
          isVerified: opp.source.isVerified,
          trustLevel: opp.source.trustLevel,
          type: opp.source.type,
        }
      : null,
    attachments: opp.attachments.map((a) => ({
      filename: a.filename,
      type: a.type,
      linkUrl: a.linkUrl,
    })),
  });

  const result = analyzeOpportunity(input, {
    profile,
    profileMatch,
    verificationConfidence: verificationSummary?.confidence.score,
  });

  const lootScore = opp.score?.totalScore ?? 0;
  const previousLootScore = previousAnalysis?.lootScore ?? null;
  const scoreDelta = previousLootScore != null ? lootScore - previousLootScore : null;

  await prisma.opportunityAnalysis.create({
    data: {
      opportunityId,
      confidenceScore: result.executiveSummary.analysisCompleteness,
      recommendation: result.executiveSummary.overallRecommendation as AnalystRecommendation,
      lootScore,
      previousLootScore,
      scoreDelta,
      analysisData: JSON.stringify(result),
    },
  });

  await recordTimelineEvent(
    opportunityId,
    "SCORE_UPDATED",
    `AI analysis: ${result.executiveSummary.recommendationLabel} (analysis completeness ${result.executiveSummary.analysisCompleteness}%)`,
    {
      recommendation: result.executiveSummary.overallRecommendation,
      analysisCompleteness: result.executiveSummary.analysisCompleteness,
      verificationConfidence: result.executiveSummary.verificationConfidence,
    }
  );

  return result;
}

export async function getLatestAnalysis(opportunityId: string): Promise<AnalystResult | null> {
  const record = await prisma.opportunityAnalysis.findFirst({
    where: { opportunityId },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return null;
  return JSON.parse(record.analysisData) as AnalystResult;
}

export async function getAnalysisHistory(opportunityId: string) {
  return prisma.opportunityAnalysis.findMany({
    where: { opportunityId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export async function getOrRunAnalysis(opportunityId: string): Promise<AnalystResult> {
  const existing = await getLatestAnalysis(opportunityId);
  if (existing) return existing;
  return runOpportunityAnalysis(opportunityId);
}

export async function compareOpportunityIds(ids: string[]): Promise<ComparisonResult> {
  const profile = await getActiveProfileForMatching();

  const opportunities = await prisma.opportunity.findMany({
    where: { id: { in: ids } },
    include: { score: true, riskFlags: true, source: true, attachments: true },
  });

  const inputs = opportunities.map((opp) => {
    const profileMatch = profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined;
    return opportunityToAnalystInput({
      ...opp,
      score: opp.score,
      riskFlags: opp.riskFlags,
      source: opp.source
        ? {
            name: opp.source.name,
            isVerified: opp.source.isVerified,
            trustLevel: opp.source.trustLevel,
            type: opp.source.type,
          }
        : null,
      attachments: opp.attachments.map((a) => ({
        filename: a.filename,
        type: a.type,
        linkUrl: a.linkUrl,
      })),
    });
  });

  return compareOpportunities(inputs, { profile });
}
