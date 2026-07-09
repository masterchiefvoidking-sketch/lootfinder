import { prisma } from "@/lib/prisma";
import { calculateLootScore } from "@/lib/scoring";
import { detectRiskFlags, calculateOverallRiskLevel, isLikelyScam } from "@/lib/risk";
import { generateActionPlan, opportunityToScoringInput, opportunityToRiskInput } from "@/lib/actions/plan";
import { getActiveProfileForMatching } from "@/lib/services/profile";
import {
  calculateProfileMatch,
  opportunityToMatchingInput,
  type ProfileMatchResult,
} from "@/lib/matching";
import type { OpportunityFormData } from "@/lib/validations";
import type { SavedLootStatus } from "@/generated/prisma/client";

async function getProfileForScoring() {
  return getActiveProfileForMatching();
}

export async function processOpportunity(data: OpportunityFormData) {
  const deadline = data.deadline ? new Date(data.deadline) : null;

  const oppData = {
    title: data.title,
    category: data.category,
    summary: data.summary,
    estimatedValue: data.estimatedValue,
    effortLevel: data.effortLevel,
    deadline,
    locationLimits: data.locationLimits ?? "",
    eligibility: data.eligibility ?? "",
    sourceUrl: data.sourceUrl || null,
    recommendedAction: data.recommendedAction ?? "",
    competitionLevel: data.competitionLevel ?? 5,
    paperworkBurden: data.paperworkBurden ?? 5,
    contractBurden: data.contractBurden ?? 3,
    upfrontCost: data.upfrontCost ?? 0,
    scamRisk: data.scamRisk ?? 2,
    repeatability: data.repeatability ?? 5,
    isOfficialSource: data.isOfficialSource ?? true,
    hasVerifiedOrg: data.hasVerifiedOrg ?? true,
    requiresUpfrontFee: data.requiresUpfrontFee ?? false,
    hasVagueTerms: data.hasVagueTerms ?? false,
    requiresSensitiveInfo: data.requiresSensitiveInfo ?? false,
    hasHiddenSubscription: data.hasHiddenSubscription ?? false,
    hasLongContract: data.hasLongContract ?? false,
    requiresPersonalGuarantee: data.requiresPersonalGuarantee ?? false,
    predatoryApr: data.predatoryApr ?? false,
    fakeGrantLanguage: data.fakeGrantLanguage ?? false,
    sourceId: data.sourceId || null,
  };

  const profile = await getProfileForScoring();
  const scoreBreakdown = calculateLootScore(
    opportunityToScoringInput({
      ...oppData,
      title: data.title,
      summary: data.summary,
      requiresUpfrontFee: data.requiresUpfrontFee,
      hasVagueTerms: data.hasVagueTerms,
      requiresSensitiveInfo: data.requiresSensitiveInfo,
      hasHiddenSubscription: data.hasHiddenSubscription,
      hasLongContract: data.hasLongContract,
      requiresPersonalGuarantee: data.requiresPersonalGuarantee,
      predatoryApr: data.predatoryApr,
      fakeGrantLanguage: data.fakeGrantLanguage,
    }),
    profile
  );
  const riskFlags = detectRiskFlags(opportunityToRiskInput({ ...oppData, title: data.title, summary: data.summary }));
  const riskLevel = calculateOverallRiskLevel(riskFlags);
  const actionSteps = generateActionPlan({
    category: data.category,
    effortLevel: data.effortLevel,
    eligibility: data.eligibility ?? "",
    deadline,
    requiresUpfrontFee: data.requiresUpfrontFee ?? false,
  });

  const opportunity = await prisma.opportunity.create({
    data: {
      ...oppData,
      riskLevel,
      score: {
        create: {
          totalScore: scoreBreakdown.totalScore,
          valueScore: scoreBreakdown.valueScore,
          easeScore: scoreBreakdown.easeScore,
          legitimacyScore: scoreBreakdown.legitimacyScore,
          urgencyScore: scoreBreakdown.urgencyScore,
          matchScore: scoreBreakdown.matchScore,
          locationScore: scoreBreakdown.locationScore,
          businessRelevanceScore: scoreBreakdown.businessRelevanceScore,
          competitionScore: scoreBreakdown.competitionScore,
          paperworkScore: scoreBreakdown.paperworkScore,
          burdenScore: scoreBreakdown.burdenScore,
          upfrontScore: scoreBreakdown.upfrontScore,
          scamScore: scoreBreakdown.scamScore,
          repeatScore: scoreBreakdown.repeatScore,
          riskPenaltyTotal: scoreBreakdown.riskPenaltyTotal,
          scoreBand: scoreBreakdown.scoreBand,
          recommendedAction: scoreBreakdown.recommendedAction,
          explanation: scoreBreakdown.explanation,
          assumptions: JSON.stringify(scoreBreakdown.assumptions),
          missingData: JSON.stringify(scoreBreakdown.missingData),
          auditData: JSON.stringify(scoreBreakdown.audit),
        },
      },
      riskFlags: {
        create: riskFlags.map((f) => ({
          type: f.type,
          severity: f.severity,
          explanation: f.explanation,
        })),
      },
      actionSteps: {
        create: actionSteps.map((s) => ({
          order: s.order,
          title: s.title,
          description: s.description,
          isMinimalPath: s.isMinimalPath,
        })),
      },
      savedLoot: {
        create: {
          status: isLikelyScam(riskFlags) ? "SCAM_BAD_DEAL" : "NEW",
        },
      },
    },
    include: {
      score: true,
      riskFlags: true,
      actionSteps: true,
      savedLoot: true,
      source: true,
    },
  });

  if (scoreBreakdown.totalScore >= 75 && scoreBreakdown.recommendedAction !== "ignore") {
    await prisma.alert.create({
      data: {
        opportunityId: opportunity.id,
        type: "HIGH_SCORE",
        title: `Hot loot found: ${opportunity.title}`,
        message: `Scored ${scoreBreakdown.totalScore}/100 — ${scoreBreakdown.explanation}`,
      },
    });
  }

  if (deadline) {
    const daysUntil = (deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (daysUntil > 0 && daysUntil <= 7) {
      await prisma.alert.create({
        data: {
          opportunityId: opportunity.id,
          type: "DEADLINE_SOON",
          title: `Deadline soon: ${opportunity.title}`,
          message: `Only ${Math.ceil(daysUntil)} days left to act.`,
        },
      });
    }
  }

  return opportunity;
}

export async function getOpportunities(filters?: { status?: SavedLootStatus; minScore?: number }) {
  return prisma.opportunity.findMany({
    where: {
      ...(filters?.minScore
        ? { score: { totalScore: { gte: filters.minScore } } }
        : {}),
      ...(filters?.status ? { savedLoot: { status: filters.status } } : {}),
    },
    include: {
      score: true,
      riskFlags: true,
      savedLoot: true,
      source: true,
    },
    orderBy: { score: { totalScore: "desc" } },
  });
}

export type OpportunityWithMatch = Awaited<ReturnType<typeof getOpportunities>>[number] & {
  profileMatch?: ProfileMatchResult;
};

export async function getOpportunitiesWithMatches(filters?: {
  status?: SavedLootStatus;
  minScore?: number;
}): Promise<OpportunityWithMatch[]> {
  const [opportunities, profile] = await Promise.all([
    getOpportunities(filters),
    getActiveProfileForMatching(),
  ]);

  const withMatches = opportunities.map((opp) => {
    if (!profile) return { ...opp, profileMatch: undefined };
    const profileMatch = calculateProfileMatch(
      profile,
      opportunityToMatchingInput({
        title: opp.title,
        category: opp.category,
        summary: opp.summary,
        estimatedValue: opp.estimatedValue,
        effortLevel: opp.effortLevel,
        locationLimits: opp.locationLimits,
        eligibility: opp.eligibility,
        paperworkBurden: opp.paperworkBurden,
        contractBurden: opp.contractBurden,
        scamRisk: opp.scamRisk,
        riskLevel: opp.riskLevel,
        upfrontCost: opp.upfrontCost,
      })
    );
    return { ...opp, profileMatch };
  });

  return withMatches.sort((a, b) => {
    const matchA = a.profileMatch?.matchScore ?? 0;
    const matchB = b.profileMatch?.matchScore ?? 0;
    if (matchB !== matchA) return matchB - matchA;
    return (b.score?.totalScore ?? 0) - (a.score?.totalScore ?? 0);
  });
}

export async function getOpportunityMatch(opportunityId: string): Promise<ProfileMatchResult | undefined> {
  const [opp, profile] = await Promise.all([
    prisma.opportunity.findUnique({ where: { id: opportunityId } }),
    getActiveProfileForMatching(),
  ]);
  if (!opp || !profile) return undefined;
  return calculateProfileMatch(profile, opportunityToMatchingInput(opp));
}

export async function getOpportunityById(id: string) {
  return prisma.opportunity.findUnique({
    where: { id },
    include: {
      score: true,
      riskFlags: true,
      actionSteps: { orderBy: { order: "asc" } },
      savedLoot: true,
      source: true,
    },
  });
}

export async function updateSavedLootStatus(opportunityId: string, status: SavedLootStatus) {
  return prisma.savedLoot.upsert({
    where: { opportunityId },
    create: { opportunityId, status },
    update: { status },
  });
}

export async function getAlerts() {
  return prisma.alert.findMany({
    include: { opportunity: { include: { score: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function markAlertRead(id: string) {
  return prisma.alert.update({ where: { id }, data: { isRead: true } });
}

export async function getDashboardStats() {
  const [total, highScore, scams, pending] = await Promise.all([
    prisma.opportunity.count(),
    prisma.opportunity.count({ where: { score: { totalScore: { gte: 75 } } } }),
    prisma.savedLoot.count({ where: { status: "SCAM_BAD_DEAL" } }),
    prisma.savedLoot.count({ where: { status: { in: ["APPLY", "WORTH_REVIEWING"] } } }),
  ]);
  return { total, highScore, scams, pending };
}

export async function getSources() {
  return prisma.source.findMany({ orderBy: { name: "asc" } });
}

export async function importOpportunities(opportunities: OpportunityFormData[]) {
  const results = [];
  for (const opp of opportunities) {
    results.push(await processOpportunity(opp));
  }
  return results;
}
