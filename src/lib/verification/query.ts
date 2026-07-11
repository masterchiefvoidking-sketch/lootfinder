import { prisma } from "@/lib/prisma";
import { assertOpportunityOwned } from "@/lib/auth/ownership";
import type { VerificationSummary, VerificationTrustInput } from "./types";
import { buildVerificationSummary } from "./service";
import { computeSourceTrustScore, getSourceTrustInput } from "./source-trust";

export async function getVerificationSummary(
  opportunityId: string,
  userId: string,
): Promise<VerificationSummary> {
  await assertOpportunityOwned(userId, opportunityId);

  const [opp, verification, evidence, conflicts] = await Promise.all([
    prisma.opportunity.findUniqueOrThrow({
      where: { id: opportunityId, userId },
      include: { source: true, savedLoot: true },
    }),
    prisma.opportunityVerification.findUnique({ where: { opportunityId } }),
    prisma.evidenceRecord.findMany({
      where: { opportunityId },
      orderBy: [{ isPrimary: "desc" }, { confidence: "desc" }],
    }),
    prisma.conflictRecord.findMany({
      where: { opportunityId, isResolved: false },
      orderBy: { detectedAt: "desc" },
    }),
  ]);

  let sourceTrustScore = 50;
  if (opp.source) {
    const count = await prisma.opportunity.count({ where: { sourceId: opp.sourceId } });
    sourceTrustScore = computeSourceTrustScore(
      getSourceTrustInput({
        id: opp.source.id,
        type: opp.source.type,
        isVerified: opp.source.isVerified,
        trustLevel: opp.source.trustLevel,
        updateFrequency: opp.source.updateFrequency,
        url: opp.source.url,
        opportunityCount: count,
        reputation: opp.source.reputation,
      }),
    );
  }

  return buildVerificationSummary({
    opportunityId,
    opportunity: {
      title: opp.title,
      summary: opp.summary,
      estimatedValue: opp.estimatedValue,
      eligibility: opp.eligibility,
      deadline: opp.deadline,
      sourceUrl: opp.sourceUrl,
      isOfficialSource: opp.isOfficialSource,
      hasVerifiedOrg: opp.hasVerifiedOrg,
      createdAt: opp.createdAt,
      updatedAt: opp.updatedAt,
      source: opp.source,
      savedLootStatus: opp.savedLoot?.status ?? null,
    },
    verification,
    evidenceRecords: evidence,
    conflicts,
    sourceTrustScore,
  });
}

export async function getVerificationTrustBatch(
  userId: string,
  opportunityIds: string[],
): Promise<Map<string, VerificationTrustInput>> {
  if (opportunityIds.length === 0) return new Map();

  const owned = await prisma.opportunity.findMany({
    where: { id: { in: opportunityIds }, userId },
    select: { id: true },
  });
  const ownedIds = owned.map((o) => o.id);
  if (ownedIds.length === 0) return new Map();

  const [verifications, conflictCounts, staleCounts] = await Promise.all([
    prisma.opportunityVerification.findMany({
      where: { opportunityId: { in: ownedIds }, opportunity: { userId } },
    }),
    prisma.conflictRecord.groupBy({
      by: ["opportunityId"],
      where: { opportunityId: { in: ownedIds }, isResolved: false, opportunity: { userId } },
      _count: { id: true },
    }),
    prisma.freshnessSnapshot.findMany({
      where: { opportunityId: { in: ownedIds }, isStale: true, opportunity: { userId } },
      distinct: ["opportunityId"],
      select: { opportunityId: true },
    }),
  ]);

  const conflictMap = new Map(conflictCounts.map((c) => [c.opportunityId, c._count.id]));
  const staleSet = new Set(staleCounts.map((s) => s.opportunityId));
  const result = new Map<string, VerificationTrustInput>();

  for (const id of ownedIds) {
    const v = verifications.find((x) => x.opportunityId === id);
    const conflicts = conflictMap.get(id) ?? 0;
    const isStale = staleSet.has(id) || (v?.freshnessScore ?? 0) >= 70;
    result.set(id, {
      opportunityId: id,
      confidenceScore: v?.confidenceScore ?? 0,
      freshnessScore: v?.freshnessScore ?? 100,
      conflictCount: conflicts,
      verificationStatus: conflicts > 0 ? "CONFLICTED" : isStale ? "STALE" : v ? "PARTIALLY_VERIFIED" : "UNVERIFIED",
      isStale,
    });
  }

  return result;
}

export async function getEvidenceForOpportunity(opportunityId: string, userId: string) {
  await assertOpportunityOwned(userId, opportunityId);
  return prisma.evidenceRecord.findMany({
    where: { opportunityId, opportunity: { userId } },
    orderBy: [{ isPrimary: "desc" }, { capturedAt: "desc" }],
  });
}
