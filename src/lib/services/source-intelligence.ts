import { prisma } from "@/lib/prisma";
import { recordSecurityAuditEvent } from "@/lib/auth/audit";
import type {
  DiscoveryMethod,
  SourceIntelligenceCategory,
  SourceOrgType,
  SourceReputation,
  SourceHistoryEventType,
  SourceRelationshipType,
  CollectionMethod,
} from "@/generated/prisma/client";
import {
  calculateSourceMetrics,
  rankSources,
  calculateHealthScore,
  needsReview,
  buildHealthDashboard,
  calculateGrowthRate,
  recommendSources,
  buildComplianceInfo,
  isCollectionAllowed,
  inferComplianceStatus,
  defaultAllowedMethods,
  createHistoryEntry,
  reputationChangeEntry,
  inferReputationFromEvidence,
  findDuplicateSource,
  buildRelationshipTree,
  findLayeredOpportunities,
  inferRelationshipType,
  type SourceForRanking,
  type SourceHealthSnapshot,
} from "@/lib/source-intelligence";
import { getActiveProfileForMatching } from "./profile";
import { getLearnedPreferences } from "./intelligence";

async function recordSourceHistory(
  sourceId: string,
  entry: ReturnType<typeof createHistoryEntry>
) {
  return prisma.sourceHistory.create({
    data: {
      sourceId,
      eventType: entry.eventType,
      field: entry.field,
      previousValue: entry.previousValue,
      newValue: entry.newValue,
      explanation: entry.explanation,
    },
  });
}

export async function refreshSourceMetrics(sourceId: string) {
  const [source, opportunities, outcomes] = await Promise.all([
    prisma.source.findUnique({ where: { id: sourceId } }),
    prisma.opportunity.findMany({
      where: { sourceId },
      include: { score: true, savedLoot: true, riskFlags: true },
    }),
    prisma.opportunityOutcome.findMany({
      where: { opportunity: { sourceId } },
      select: { outcome: true, valueCaptured: true },
    }),
  ]);

  if (!source) return null;

  const metrics = calculateSourceMetrics(opportunities, outcomes);

  const previous = await prisma.sourceMetrics.findUnique({ where: { sourceId } });
  const growthRate = calculateGrowthRate(
    metrics.totalOpportunities,
    previous?.totalOpportunities ?? 0
  );

  await prisma.sourceMetrics.upsert({
    where: { sourceId },
    create: { sourceId, ...metrics },
    update: metrics,
  });

  const healthScore = calculateHealthScore(
    metrics,
    source.reputation,
    source.complianceStatus,
    source.isActive
  );

  await prisma.sourceHealth.create({
    data: {
      sourceId,
      healthScore,
      productivityRank: 0,
      trustScore: metrics.intelligenceScore,
      growthRate,
      needsReview: needsReview(metrics, source.reputation, source.complianceStatus, source.lastCheckedAt),
      snapshotData: JSON.stringify(metrics),
    },
  });

  if (previous) {
    await recordSourceHistory(
      sourceId,
      createHistoryEntry(
        "PERFORMANCE_UPDATED",
        "metrics",
        String(previous.intelligenceScore),
        String(metrics.intelligenceScore),
        `Intelligence score updated to ${metrics.intelligenceScore}`
      )
    );
  }

  const newRep = inferReputationFromEvidence(
    metrics,
    source.reputation,
    source.isVerified,
    source.orgType === "GOVERNMENT"
  );
  if (newRep && newRep !== source.reputation) {
    await prisma.source.update({
      where: { id: sourceId },
      data: { reputation: newRep as SourceReputation },
    });
    await recordSourceHistory(
      sourceId,
      reputationChangeEntry(source.reputation, newRep, "Evidence-based reputation update")
    );
  }

  return metrics;
}

export async function refreshAllSourceMetrics() {
  const sources = await prisma.source.findMany({ select: { id: true } });
  for (const s of sources) {
    await refreshSourceMetrics(s.id);
  }
  return sources.length;
}

export async function getSourceWithIntelligence(sourceId: string) {
  const source = await prisma.source.findUnique({
    where: { id: sourceId },
    include: {
      metrics: true,
      history: { orderBy: { createdAt: "desc" }, take: 20 },
      parentRelationships: { include: { child: { select: { id: true, name: true } } } },
      childRelationships: { include: { parent: { select: { id: true, name: true } } } },
      healthSnapshots: { orderBy: { createdAt: "desc" }, take: 5 },
      opportunities: {
        include: { score: true, savedLoot: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });
  if (!source) return null;

  const compliance = buildComplianceInfo(source);
  const layered = await getLayeredSources(sourceId);

  return { ...source, compliance, layered };
}

export async function getRankedSources(): Promise<SourceForRanking[]> {
  const sources = await prisma.source.findMany({
    include: { metrics: true },
    where: { isActive: true },
  });

  const ranked = rankSources(
    sources.map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url,
      reputation: s.reputation,
      trustLevel: s.trustLevel,
      popularity: s.popularity,
      isActive: s.isActive,
      complianceStatus: s.complianceStatus,
      primaryCategory: s.primaryCategory,
      country: s.country,
      stateProvince: s.stateProvince,
      city: s.city,
      collectionMethod: s.collectionMethod,
      metrics: s.metrics,
    }))
  );

  return ranked;
}

export async function getSourceHealthDashboard() {
  const sources = await prisma.source.findMany({
    include: { metrics: true, healthSnapshots: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  const snapshots: SourceHealthSnapshot[] = sources.map((s) => {
    const metrics = s.metrics ?? {
      totalOpportunities: 0,
      intelligenceScore: 0,
      averageValue: 0,
      winRate: 0,
      scamFlags: 0,
      approvedOpportunities: 0,
      rejectedOpportunities: 0,
      averageLootScore: 0,
      averageUserRating: 0,
      highestValueFound: 0,
      avgDaysBetweenFinds: 0,
      averagePaperwork: 0,
      averageEffort: 0,
      averageRoiEstimate: 0,
    };
    const latestHealth = s.healthSnapshots[0];

    return {
      sourceId: s.id,
      sourceName: s.name,
      healthScore: latestHealth?.healthScore ?? calculateHealthScore(metrics, s.reputation, s.complianceStatus, s.isActive),
      productivityRank: latestHealth?.productivityRank ?? 0,
      trustScore: latestHealth?.trustScore ?? metrics.intelligenceScore,
      growthRate: latestHealth?.growthRate ?? 0,
      needsReview: needsReview(metrics, s.reputation, s.complianceStatus, s.lastCheckedAt),
      intelligenceScore: metrics.intelligenceScore,
      totalOpportunities: metrics.totalOpportunities,
      averageValue: metrics.averageValue,
      winRate: metrics.winRate,
    };
  });

  return buildHealthDashboard(snapshots);
}

export async function getSourceRecommendations(limit = 5) {
  const [sources, profile, prefs] = await Promise.all([
    getRankedSources(),
    getActiveProfileForMatching(),
    getLearnedPreferences(),
  ]);

  const successfulCategories = Object.entries(prefs.favoriteCategories)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([category, weight]) => ({ category, wins: Math.round(weight * 10) }));

  const recommendations = recommendSources(
    sources,
    {
      location: profile?.location,
      industry: profile?.industry,
      businessType: profile?.businessType,
      preferredCategories: profile?.preferredCategories ?? [],
      favoriteSourceIds: Object.keys(prefs.favoriteSources),
      successfulCategories,
    },
    limit
  );

  for (const rec of recommendations) {
    const existing = await prisma.sourceRecommendation.findFirst({
      where: { sourceId: rec.sourceId, isDismissed: false },
      orderBy: { createdAt: "desc" },
    });
    if (existing) {
      await prisma.sourceRecommendation.update({
        where: { id: existing.id },
        data: {
          score: rec.score,
          explanation: rec.explanation,
          factors: JSON.stringify(rec.factors),
        },
      });
    } else {
      await prisma.sourceRecommendation.create({
        data: {
          sourceId: rec.sourceId,
          score: rec.score,
          explanation: rec.explanation,
          factors: JSON.stringify(rec.factors),
        },
      });
    }
  }

  return recommendations;
}

export async function submitSourceForReview(data: {
  name: string;
  url?: string;
  description?: string;
  discoveryMethod?: DiscoveryMethod;
  primaryCategory?: SourceIntelligenceCategory;
  country?: string;
  stateProvince?: string;
  city?: string;
  organization?: string;
  orgType?: SourceOrgType;
}) {
  const existing = await prisma.source.findMany({
    select: { id: true, name: true, url: true },
  });

  const duplicate = findDuplicateSource(existing, { name: data.name, url: data.url });

  const review = await prisma.sourceReview.create({
    data: {
      name: data.name,
      url: data.url ?? "",
      description: data.description ?? "",
      discoveryMethod: data.discoveryMethod ?? "USER_SUBMITTED",
      primaryCategory: data.primaryCategory,
      country: data.country ?? "",
      stateProvince: data.stateProvince ?? "",
      city: data.city ?? "",
      organization: data.organization ?? "",
      orgType: data.orgType,
      status: "PENDING",
      duplicateOfId: duplicate?.id,
      reviewNotes: duplicate ? `Possible duplicate: ${duplicate.reason}` : "",
      submittedData: JSON.stringify(data),
    },
  });

  return { review, isDuplicate: !!duplicate, duplicateReason: duplicate?.reason };
}

export async function approveSourceReview(reviewId: string, adminUserId?: string) {
  const review = await prisma.sourceReview.findUnique({ where: { id: reviewId } });
  if (!review || review.status !== "PENDING") {
    throw new Error("Review not found or already processed");
  }

  const collectionMethod = inferCollectionMethod(review.discoveryMethod);
  const reputation = review.orgType === "GOVERNMENT" ? "OFFICIAL_GOVERNMENT" : "UNVERIFIED";

  const source = await prisma.source.create({
    data: {
      name: review.name,
      type: "OTHER",
      url: review.url || null,
      description: review.description,
      country: review.country,
      stateProvince: review.stateProvince,
      city: review.city,
      organization: review.organization,
      orgType: review.orgType,
      primaryCategory: review.primaryCategory,
      collectionMethod,
      reputation: reputation as SourceReputation,
      complianceStatus: inferComplianceStatus(collectionMethod, reputation),
      allowedMethods: JSON.stringify(defaultAllowedMethods(collectionMethod)),
      manualReviewRequired: true,
      isVerified: review.orgType === "GOVERNMENT",
      apiAvailable: review.discoveryMethod === "PUBLIC_API",
      rssAvailable: review.discoveryMethod === "RSS_FEED",
      manualOnly: collectionMethod === "MANUAL_IMPORT" || collectionMethod === "BROWSER_PASTE",
    },
  });

  await prisma.sourceReview.update({
    where: { id: reviewId },
    data: { status: "APPROVED", approvedSourceId: source.id },
  });

  await recordSourceHistory(
    source.id,
    createHistoryEntry("ADDED", "source", "", source.name, `Discovered via ${review.discoveryMethod}`)
  );

  await prisma.sourceMetrics.create({ data: { sourceId: source.id } });

  await recordSecurityAuditEvent({
    userId: adminUserId,
    action: "source_review.approve",
    targetType: "SourceReview",
    targetId: reviewId,
    outcome: "success",
    metadata: { sourceId: source.id },
  });

  return source;
}

export async function rejectSourceReview(reviewId: string, notes?: string, adminUserId?: string) {
  const result = await prisma.sourceReview.update({
    where: { id: reviewId },
    data: { status: "REJECTED", reviewNotes: notes ?? "Rejected" },
  });

  await recordSecurityAuditEvent({
    userId: adminUserId,
    action: "source_review.reject",
    targetType: "SourceReview",
    targetId: reviewId,
    outcome: "success",
  });

  return result;
}

function inferCollectionMethod(method: DiscoveryMethod): CollectionMethod {
  switch (method) {
    case "PUBLIC_API": return "OFFICIAL_API";
    case "RSS_FEED": return "RSS_FEED";
    case "OPEN_DATA_CATALOG": return "GOVERNMENT_DATASET";
    case "GOVERNMENT_AGENCY": return "OFFICIAL_API";
    default: return "MANUAL_IMPORT";
  }
}

export async function getSourceReviewQueue(status?: string) {
  return prisma.sourceReview.findMany({
    where: status ? { status: status as never } : { status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });
}

export async function addSourceRelationship(
  parentId: string,
  childId: string,
  relationType?: SourceRelationshipType,
  description?: string
) {
  const [parent, child] = await Promise.all([
    prisma.source.findUnique({ where: { id: parentId } }),
    prisma.source.findUnique({ where: { id: childId } }),
  ]);
  if (!parent || !child) throw new Error("Source not found");

  const type =
    relationType ??
    inferRelationshipType(parent.primaryCategory, child.primaryCategory);

  return prisma.sourceRelationship.create({
    data: {
      parentId,
      childId,
      relationType: type,
      description: description ?? `${parent.name} → ${child.name}`,
    },
  });
}

export async function getLayeredSources(sourceId: string) {
  const all = await prisma.sourceRelationship.findMany({
    include: {
      parent: { select: { id: true, name: true } },
      child: { select: { id: true, name: true } },
    },
  });

  const relatedIds = findLayeredOpportunities(
    sourceId,
    all.map((r) => ({ parentId: r.parentId, childId: r.childId, relationType: r.relationType }))
  );

  const relatedSources = await prisma.source.findMany({
    where: { id: { in: relatedIds } },
    include: { metrics: true },
  });

  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  const tree = source
    ? buildRelationshipTree(
        sourceId,
        source.name,
        all.map((r) => ({
          parentId: r.parentId,
          childId: r.childId,
          parentName: r.parent.name,
          childName: r.child.name,
          relationType: r.relationType,
        }))
      )
    : null;

  return { relatedSources, tree };
}

export async function enforceCompliance(sourceId: string, method: CollectionMethod) {
  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!source) return { allowed: false, reason: "Source not found" };

  const compliance = buildComplianceInfo(source);
  return isCollectionAllowed(compliance, method);
}

export async function getSourceIntelligenceDashboard() {
  const [health, ranked, recommendations, reviewQueue, totalSources] = await Promise.all([
    getSourceHealthDashboard(),
    getRankedSources(),
    getSourceRecommendations(5),
    getSourceReviewQueue(),
    prisma.source.count(),
  ]);

  return {
    health,
    topSources: ranked.slice(0, 10),
    recommendations,
    pendingReviews: reviewQueue.length,
    totalSources,
    activeSources: ranked.filter((s) => s.isActive).length,
  };
}

export async function updateSourceReputation(
  sourceId: string,
  reputation: SourceReputation,
  reason: string
) {
  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error("Source not found");

  await prisma.source.update({ where: { id: sourceId }, data: { reputation } });
  await recordSourceHistory(
    sourceId,
    reputationChangeEntry(source.reputation, reputation, reason)
  );
}

export async function seedSourceIntelligenceForExisting() {
  const sources = await prisma.source.findMany();
  for (const s of sources) {
    const metrics = await prisma.sourceMetrics.findUnique({ where: { sourceId: s.id } });
    if (!metrics) {
      await refreshSourceMetrics(s.id);
    }

    const updates: Record<string, unknown> = {};
    if (!s.country && s.geographicScope) {
      updates.country = s.geographicScope.includes("Canada") ? "Canada" : "United States";
    }
    if (!s.primaryCategory && s.type === "GOVERNMENT") {
      updates.primaryCategory = "GOVERNMENT";
      updates.orgType = "GOVERNMENT";
      updates.reputation = "OFFICIAL_GOVERNMENT";
    }
    if (s.isVerified && s.reputation === "UNVERIFIED") {
      updates.reputation = "VERIFIED";
    }
    if (s.collectionMethod === "OFFICIAL_API") updates.apiAvailable = true;
    if (s.collectionMethod === "RSS_FEED") updates.rssAvailable = true;
    if (s.allowedMethods === "[]") {
      updates.allowedMethods = JSON.stringify(defaultAllowedMethods(s.collectionMethod));
    }

    if (Object.keys(updates).length > 0) {
      await prisma.source.update({ where: { id: s.id }, data: updates });
    }
  }
}
