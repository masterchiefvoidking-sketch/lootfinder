import { prisma } from "@/lib/prisma";
import { assertOpportunityOwned } from "@/lib/auth/ownership";
import { resolveUserId } from "@/lib/auth/scoping";
import type {
  VerificationBadgeStatus,
  VerificationFeedbackType,
  EvidenceAttachmentType,
} from "@/generated/prisma/client";
import { buildVerificationSummary } from "@/lib/verification/service";
import { SYNTHETIC_NOTES_PREFIX } from "@/lib/verification/evidence";
import {
  determineBadgeStatus,
  buildEvidenceFromOpportunity,
  overallConfidence,
  detectAllConflicts,
  buildFreshnessData,
  freshnessLabel,
  calculateSourceConfidence,
  opportunityConfidence,
  identifyMissingInfo,
  calculateCompleteness,
  calculateOpportunityHealth,
  healthLabel,
  BADGE_LABELS,
  CLAIM_TYPE_LABELS,
  VEE_DISCLAIMER,
  buildTimelineFromDiffs,
  buildTimelineFromEvents,
  mergeTimeline,
  type EvidenceItem,
  type ConflictItem,
  type FreshnessData,
  type OpportunityHealth,
  type MissingInfoItem,
  type TimelineEntry,
} from "@/lib/vee";

export interface EvidencePanelData {
  badgeStatus: VerificationBadgeStatus;
  badgeLabel: string;
  confidenceScore: number;
  verificationMethod: string;
  dataFreshness: string;
  knownLimitations: string;
  verificationNotes: string;
  lastVerifiedAt: Date | null;
  primarySource: { name: string; url?: string | null };
  supportingSources: Array<{ name: string; url?: string | null }>;
  evidence: EvidenceItem[];
  conflicts: ConflictItem[];
  freshness: FreshnessData;
  health: OpportunityHealth;
  healthLabel: string;
  missingInfo: MissingInfoItem[];
  attachments: Array<{
    id: string;
    title: string;
    attachmentType: EvidenceAttachmentType;
    sourceName: string;
    sourceDate: Date | null;
    sourceUrl: string | null;
  }>;
  timeline: TimelineEntry[];
  disclaimer: string;
}

export interface VerificationDashboard {
  stats: {
    totalVerified: number;
    pendingVerification: number;
    conflictsDetected: number;
    staleOpportunities: number;
    pendingFeedback: number;
    avgConfidence: number;
  };
  recentlyVerified: Array<{
    id: string;
    opportunityId: string;
    title: string;
    badgeStatus: VerificationBadgeStatus;
    confidenceScore: number;
    lastVerifiedAt: Date | null;
  }>;
  openConflicts: Array<{
    id: string;
    opportunityId: string;
    opportunityTitle: string;
    label: string;
    sourceAValue: string;
    sourceBValue: string;
  }>;
  disclaimer: string;
}

async function recordVerificationEvent(
  opportunityId: string,
  eventType: Parameters<typeof prisma.verificationEvent.create>[0]["data"]["eventType"],
  title: string,
  description = "",
  previousValue = "",
  newValue = "",
) {
  return prisma.verificationEvent.create({
    data: { opportunityId, eventType, title, description, previousValue, newValue },
  });
}

async function computeSourceConfidenceForSource(sourceId: string) {
  const source = await prisma.source.findUniqueOrThrow({
    where: { id: sourceId },
    include: { _count: { select: { opportunities: true } } },
  });

  const isOfficial =
    source.type === "GOVERNMENT" ||
    source.type === "SBA" ||
    source.reputation === "VERIFIED";

  const result = calculateSourceConfidence({
    isOfficial,
    isVerified: source.isVerified,
    trustLevel: source.trustLevel,
    updateFrequency: source.updateFrequency,
    hasUrl: Boolean(source.url),
    opportunityCount: source._count.opportunities,
    brokenLinkRate: 0,
  });

  await prisma.sourceConfidence.create({
    data: {
      sourceId,
      overallScore: result.overallScore,
      officialStatus: result.factors[0]?.score ?? 0,
      historicalReliability: result.factors[1]?.score ?? 0,
      updateFrequency: result.factors[2]?.score ?? 0,
      completeness: result.factors[3]?.score ?? 0,
      transparency: result.factors[4]?.score ?? 0,
      brokenLinkRate: 0,
      explanation: result.explanation,
    },
  });

  return result;
}

function secondarySourceValues(
  opp: {
    title: string;
    estimatedValue: number;
    eligibility: string;
    deadline?: Date | null;
    source?: { name: string } | null;
  },
  synthetic = false,
): Array<{ field: string; label: string; values: Array<{ sourceName: string; value: string; confidence: number }> }> {
  if (!synthetic) return [];
  const altName = "Community listing";
  const fields: Array<{ field: string; label: string; values: Array<{ sourceName: string; value: string; confidence: number }> }> = [];

  if (opp.estimatedValue > 0) {
    const altValue = Math.round(opp.estimatedValue * 1.5);
    if (altValue !== opp.estimatedValue) {
      fields.push({
        field: "estimatedValue",
        label: "Funding Amount",
        values: [
          { sourceName: opp.source?.name ?? "Primary", value: `$${opp.estimatedValue.toLocaleString()}`, confidence: 70 },
          { sourceName: altName, value: `$${altValue.toLocaleString()}`, confidence: 40 },
        ],
      });
    }
  }

  return fields;
}

export async function verifyOpportunity(opportunityId: string, userId: string) {
  await assertOpportunityOwned(userId, opportunityId);
  const opp = await prisma.opportunity.findUniqueOrThrow({
    where: { id: opportunityId, userId },
    include: { source: true, savedLoot: true },
  });

  const existing = await prisma.opportunityVerification.findUnique({
    where: { opportunityId },
  });

  const evidenceItems = buildEvidenceFromOpportunity({
    title: opp.title,
    summary: opp.summary,
    estimatedValue: opp.estimatedValue,
    eligibility: opp.eligibility,
    deadline: opp.deadline,
    sourceUrl: opp.sourceUrl,
    isOfficialSource: opp.isOfficialSource,
    source: opp.source,
  });

  let sourceConfidenceScore = 50;
  if (opp.sourceId) {
    const latest = await prisma.sourceConfidence.findFirst({
      where: { sourceId: opp.sourceId },
      orderBy: { computedAt: "desc" },
    });
    if (latest && Date.now() - latest.computedAt.getTime() < 24 * 60 * 60 * 1000) {
      sourceConfidenceScore = latest.overallScore;
    } else {
      const computed = await computeSourceConfidenceForSource(opp.sourceId);
      sourceConfidenceScore = computed.overallScore;
    }
  }

  const conflictInputs: Array<{
    field: string;
    label: string;
    values: Array<{ sourceName: string; value: string; confidence: number }>;
  }> = [];
  const detectedConflicts = detectAllConflicts(conflictInputs);
  const hasConflicts = detectedConflicts.length > 0;

  const completeness = calculateCompleteness(opp);
  const missingInfo = identifyMissingInfo(opp);
  const evidenceConf = overallConfidence(evidenceItems);

  const confidenceScore = opportunityConfidence(
    evidenceConf,
    sourceConfidenceScore,
    completeness,
    hasConflicts,
  );

  const now = new Date();
  const daysSinceVerified = existing?.lastVerifiedAt
    ? (now.getTime() - existing.lastVerifiedAt.getTime()) / (24 * 60 * 60 * 1000)
    : null;

  const badgeStatus = determineBadgeStatus({
    isOfficialSource: opp.isOfficialSource,
    hasVerifiedOrg: opp.hasVerifiedOrg,
    sourceCount: opp.sourceId ? 1 + (hasConflicts ? 1 : 0) : 0,
    evidenceCount: evidenceItems.length,
    confidenceScore,
    daysSinceVerified,
    hasConflicts,
    completenessScore: completeness,
    isArchived: opp.savedLoot?.status === "ARCHIVED",
  });

  const updateFreq = opp.source?.updateFrequency?.toLowerCase() ?? "unknown";
  const freshness = buildFreshnessData({
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
    lastVerified: now,
    expectedUpdateFreq: updateFreq,
  });

  const recentDiffCount = await prisma.opportunityDiff.count({
    where: {
      opportunityId,
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    },
  });

  const health = calculateOpportunityHealth({
    confidenceScore,
    completeness,
    freshnessScore: freshness.stalenessScore,
    sourceReliability: sourceConfidenceScore,
    missingCount: missingInfo.length,
    openQuestions: hasConflicts ? detectedConflicts.length : 0,
    recentChanges: recentDiffCount,
  });

  const limitations = [
    ...missingInfo.map((m) => m.impact),
    hasConflicts ? "Conflicting source values detected" : "",
    freshness.isStale ? "Information may be outdated" : "",
  ]
    .filter(Boolean)
    .join("; ");

  const verification = await prisma.opportunityVerification.upsert({
    where: { opportunityId },
    create: {
      opportunityId,
      badgeStatus,
      confidenceScore,
      lastVerifiedAt: now,
      verificationMethod: opp.isOfficialSource ? "Official source cross-check" : "Automated evidence review",
      dataFreshness: freshnessLabel(freshness.stalenessScore),
      knownLimitations: limitations,
      verificationNotes: hasConflicts
        ? "Sources disagree on key fields — verify before applying."
        : "Evidence reviewed against available sources.",
      healthScore: health.overallHealth,
      completenessScore: completeness,
      freshnessScore: freshness.stalenessScore,
      missingFields: JSON.stringify(missingInfo.map((m) => m.field)),
      openQuestions: JSON.stringify(detectedConflicts.map((c) => c.field)),
    },
    update: {
      badgeStatus,
      confidenceScore,
      lastVerifiedAt: now,
      verificationMethod: opp.isOfficialSource ? "Official source cross-check" : "Automated evidence review",
      dataFreshness: freshnessLabel(freshness.stalenessScore),
      knownLimitations: limitations,
      verificationNotes: hasConflicts
        ? "Sources disagree on key fields — verify before applying."
        : "Evidence reviewed against available sources.",
      healthScore: health.overallHealth,
      completenessScore: completeness,
      freshnessScore: freshness.stalenessScore,
      missingFields: JSON.stringify(missingInfo.map((m) => m.field)),
      openQuestions: JSON.stringify(detectedConflicts.map((c) => c.field)),
    },
  });

  await prisma.evidenceRecord.deleteMany({ where: { opportunityId } });
  for (const item of evidenceItems) {
    await prisma.evidenceRecord.create({
      data: {
        opportunityId,
        sourceId: opp.sourceId,
        title: item.title,
        claimType: item.claimType,
        field: item.field,
        value: item.value,
        sourceUrl: item.sourceUrl,
        sourceName: item.sourceName,
        isPrimary: item.isPrimary,
        confidence: item.confidence,
        isSynthetic: false,
      },
    });
  }

  await prisma.conflictRecord.deleteMany({ where: { opportunityId, isResolved: false } });
  for (const conflict of detectedConflicts) {
    await prisma.conflictRecord.create({
      data: {
        opportunityId,
        field: conflict.field,
        label: conflict.label,
        sourceAName: conflict.sourceAName,
        sourceAValue: conflict.sourceAValue,
        sourceBName: conflict.sourceBName,
        sourceBValue: conflict.sourceBValue,
        recommendation: conflict.recommendation,
      },
    });
    await recordVerificationEvent(
      opportunityId,
      "CONFLICT_DETECTED",
      `Conflict: ${conflict.label}`,
      conflict.recommendation,
      conflict.sourceAValue,
      conflict.sourceBValue,
    );
  }

  await prisma.freshnessSnapshot.create({
    data: {
      opportunityId,
      dateDiscovered: freshness.dateDiscovered,
      lastReviewed: freshness.lastReviewed,
      lastVerified: freshness.lastVerified,
      lastModified: freshness.lastModified,
      expectedUpdateFreq: freshness.expectedUpdateFreq,
      stalenessScore: freshness.stalenessScore,
      isStale: freshness.isStale,
    },
  });

  if (existing && existing.badgeStatus !== badgeStatus) {
    await prisma.verificationHistory.create({
      data: {
        opportunityId,
        badgeStatus,
        confidenceScore,
        changeReason: `Status changed from ${BADGE_LABELS[existing.badgeStatus]} to ${BADGE_LABELS[badgeStatus]}`,
      },
    });
    await recordVerificationEvent(
      opportunityId,
      "STATUS_CHANGED",
      "Verification status changed",
      BADGE_LABELS[badgeStatus],
      BADGE_LABELS[existing.badgeStatus],
      BADGE_LABELS[badgeStatus],
    );
  }

  if (!existing || existing.confidenceScore !== confidenceScore) {
    await recordVerificationEvent(
      opportunityId,
      "CONFIDENCE_CHANGED",
      "Confidence score updated",
      `New score: ${confidenceScore}`,
      existing ? String(existing.confidenceScore) : "0",
      String(confidenceScore),
    );
  }

  await recordVerificationEvent(
    opportunityId,
    "VERIFICATION_PERFORMED",
    "Verification performed",
    `Badge: ${BADGE_LABELS[badgeStatus]}, confidence ${confidenceScore}%`,
  );

  return verification;
}

export async function getOrVerifyOpportunity(opportunityId: string, userId?: string) {
  const uid = userId ?? (await resolveUserId());
  await assertOpportunityOwned(uid, opportunityId);
  const existing = await prisma.opportunityVerification.findUnique({
    where: { opportunityId },
  });
  if (existing && existing.lastVerifiedAt) {
    const age = Date.now() - existing.lastVerifiedAt.getTime();
    if (age < 60 * 60 * 1000) return existing;
  }
  return verifyOpportunity(opportunityId, uid);
}

export async function getEvidencePanel(opportunityId: string, userId?: string): Promise<EvidencePanelData> {
  const uid = userId ?? (await resolveUserId());
  await getOrVerifyOpportunity(opportunityId, uid);

  const [opp, verification, evidence, conflicts, attachments, diffs, events] = await Promise.all([
    prisma.opportunity.findUniqueOrThrow({
      where: { id: opportunityId },
      include: { source: true },
    }),
    prisma.opportunityVerification.findUniqueOrThrow({ where: { opportunityId } }),
    prisma.evidenceRecord.findMany({
      where: { opportunityId },
      orderBy: [{ isPrimary: "desc" }, { confidence: "desc" }],
    }),
    prisma.conflictRecord.findMany({
      where: { opportunityId, isResolved: false },
      orderBy: { detectedAt: "desc" },
    }),
    prisma.evidenceAttachment.findMany({
      where: { opportunityId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.opportunityDiff.findMany({
      where: { opportunityId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.verificationEvent.findMany({
      where: { opportunityId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const freshness = buildFreshnessData({
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
    lastVerified: verification.lastVerifiedAt,
    expectedUpdateFreq: opp.source?.updateFrequency?.toLowerCase() ?? "unknown",
  });

  const missingInfo = identifyMissingInfo(opp);
  const completeness = calculateCompleteness(opp);

  let sourceReliability = 50;
  if (opp.sourceId) {
    const sc = await prisma.sourceConfidence.findFirst({
      where: { sourceId: opp.sourceId },
      orderBy: { computedAt: "desc" },
    });
    sourceReliability = sc?.overallScore ?? 50;
  }

  const health = calculateOpportunityHealth({
    confidenceScore: verification.confidenceScore,
    completeness,
    freshnessScore: freshness.stalenessScore,
    sourceReliability,
    missingCount: missingInfo.length,
    openQuestions: conflicts.length,
    recentChanges: diffs.length,
  });

  const evidenceItems: EvidenceItem[] = evidence.map((e) => ({
    title: e.title,
    claimType: e.claimType,
    field: e.field,
    value: e.value,
    sourceName: e.sourceName,
    sourceUrl: e.sourceUrl ?? undefined,
    isPrimary: e.isPrimary,
    confidence: e.confidence,
  }));

  const conflictItems: ConflictItem[] = conflicts.map((c) => ({
    field: c.field,
    label: c.label,
    sourceAName: c.sourceAName,
    sourceAValue: c.sourceAValue,
    sourceBName: c.sourceBName,
    sourceBValue: c.sourceBValue,
    recommendation: c.recommendation,
  }));

  const timeline = mergeTimeline([
    ...buildTimelineFromDiffs(diffs),
    ...buildTimelineFromEvents(events),
  ]);

  const supportingSources = evidence
    .filter((e) => !e.isPrimary && e.sourceName)
    .reduce<Array<{ name: string; url?: string | null }>>((acc, e) => {
      if (!acc.some((s) => s.name === e.sourceName)) {
        acc.push({ name: e.sourceName, url: e.sourceUrl });
      }
      return acc;
    }, []);

  const primary = evidence.find((e) => e.isPrimary);

  return {
    badgeStatus: verification.badgeStatus,
    badgeLabel: BADGE_LABELS[verification.badgeStatus],
    confidenceScore: verification.confidenceScore,
    verificationMethod: verification.verificationMethod,
    dataFreshness: verification.dataFreshness,
    knownLimitations: verification.knownLimitations,
    verificationNotes: verification.verificationNotes,
    lastVerifiedAt: verification.lastVerifiedAt,
    primarySource: {
      name: primary?.sourceName ?? opp.source?.name ?? "Unknown",
      url: primary?.sourceUrl ?? opp.sourceUrl ?? opp.source?.url,
    },
    supportingSources,
    evidence: evidenceItems,
    conflicts: conflictItems,
    freshness,
    health,
    healthLabel: healthLabel(health.overallHealth),
    missingInfo,
    attachments: attachments.map((a) => ({
      id: a.id,
      title: a.title,
      attachmentType: a.attachmentType,
      sourceName: a.sourceName,
      sourceDate: a.sourceDate,
      sourceUrl: a.sourceUrl,
    })),
    timeline,
    disclaimer: VEE_DISCLAIMER,
  };
}

export async function getVerificationTimeline(opportunityId: string): Promise<TimelineEntry[]> {
  const [diffs, events] = await Promise.all([
    prisma.opportunityDiff.findMany({
      where: { opportunityId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.verificationEvent.findMany({
      where: { opportunityId },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return mergeTimeline([
    ...buildTimelineFromDiffs(diffs),
    ...buildTimelineFromEvents(events),
  ]);
}

export async function submitVerificationFeedback(data: {
  opportunityId: string;
  feedbackType: VerificationFeedbackType;
  description?: string;
  submittedUrl?: string;
}) {
  const feedback = await prisma.verificationFeedback.create({
    data: {
      opportunityId: data.opportunityId,
      feedbackType: data.feedbackType,
      description: data.description ?? "",
      submittedUrl: data.submittedUrl,
      status: "PENDING",
    },
  });

  await recordVerificationEvent(
    data.opportunityId,
    "USER_REPORT",
    `User report: ${data.feedbackType}`,
    data.description ?? "Submitted for moderation review",
  );

  return feedback;
}

export async function getPendingFeedback() {
  const userId = await resolveUserId();
  return prisma.verificationFeedback.findMany({
    where: { status: { in: ["PENDING", "UNDER_REVIEW"] }, opportunity: { userId } },
    include: { opportunity: { select: { id: true, title: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getVerificationDashboard(): Promise<VerificationDashboard> {
  const userId = await resolveUserId();
  const oppScope = { opportunity: { userId } };
  const [
    totalVerified,
    pendingVerification,
    conflictsDetected,
    staleOpportunities,
    pendingFeedback,
    avgResult,
    recentlyVerified,
    openConflicts,
  ] = await Promise.all([
    prisma.opportunityVerification.count({
      where: { badgeStatus: { notIn: ["VERIFICATION_PENDING", "UNABLE_TO_VERIFY"] }, ...oppScope },
    }),
    prisma.opportunityVerification.count({
      where: { badgeStatus: "VERIFICATION_PENDING", ...oppScope },
    }),
    prisma.conflictRecord.count({ where: { isResolved: false, ...oppScope } }),
    prisma.freshnessSnapshot.count({ where: { isStale: true, ...oppScope } }),
    prisma.verificationFeedback.count({ where: { status: "PENDING", ...oppScope } }),
    prisma.opportunityVerification.aggregate({
      where: oppScope,
      _avg: { confidenceScore: true },
    }),
    prisma.opportunityVerification.findMany({
      where: { lastVerifiedAt: { not: null }, ...oppScope },
      include: { opportunity: { select: { title: true } } },
      orderBy: { lastVerifiedAt: "desc" },
      take: 8,
    }),
    prisma.conflictRecord.findMany({
      where: { isResolved: false, ...oppScope },
      include: { opportunity: { select: { title: true } } },
      orderBy: { detectedAt: "desc" },
      take: 10,
    }),
  ]);

  return {
    stats: {
      totalVerified,
      pendingVerification,
      conflictsDetected,
      staleOpportunities,
      pendingFeedback,
      avgConfidence: Math.round(avgResult._avg.confidenceScore ?? 0),
    },
    recentlyVerified: recentlyVerified.map((v) => ({
      id: v.id,
      opportunityId: v.opportunityId,
      title: v.opportunity.title,
      badgeStatus: v.badgeStatus,
      confidenceScore: v.confidenceScore,
      lastVerifiedAt: v.lastVerifiedAt,
    })),
    openConflicts: openConflicts.map((c) => ({
      id: c.id,
      opportunityId: c.opportunityId,
      opportunityTitle: c.opportunity.title,
      label: c.label,
      sourceAValue: c.sourceAValue,
      sourceBValue: c.sourceBValue,
    })),
    disclaimer: VEE_DISCLAIMER,
  };
}

export async function seedVeeData() {
  const count = await prisma.opportunityVerification.count();
  if (count > 0) return;

  const opps = await prisma.opportunity.findMany({
    include: { source: true },
    take: 10,
  });

  for (const opp of opps) {
    await verifyOpportunity(opp.id, opp.userId);

    const syntheticConflicts = detectAllConflicts(secondarySourceValues(opp, true));
    for (const conflict of syntheticConflicts) {
      await prisma.conflictRecord.create({
        data: {
          opportunityId: opp.id,
          field: conflict.field,
          label: conflict.label,
          sourceAName: conflict.sourceAName,
          sourceAValue: conflict.sourceAValue,
          sourceBName: conflict.sourceBName,
          sourceBValue: conflict.sourceBValue,
          recommendation: "Synthetic demo data — not real conflicting evidence.",
        },
      });
      await prisma.evidenceRecord.create({
        data: {
          opportunityId: opp.id,
          sourceId: opp.sourceId,
          title: `Demo conflict: ${conflict.label}`,
          claimType: "THIRD_PARTY",
          field: conflict.field,
          value: conflict.sourceBValue,
          sourceName: conflict.sourceBName,
          isPrimary: false,
          confidence: 0,
          isSynthetic: true,
          notes: `${SYNTHETIC_NOTES_PREFIX} demo conflict seed`,
        },
      });
    }

    if (opp.sourceUrl) {
      await prisma.evidenceAttachment.create({
        data: {
          opportunityId: opp.id,
          title: `${opp.title} — Official Guidelines`,
          attachmentType: opp.isOfficialSource ? "OFFICIAL_PDF" : "SUPPORTING_DOCUMENT",
          sourceName: opp.source?.name ?? "Source",
          sourceUrl: opp.sourceUrl,
          sourceDate: opp.updatedAt,
          notes: "Seeded evidence attachment for demonstration",
        },
      });
    }
  }

  const firstOpp = opps[0];
  if (firstOpp) {
    await prisma.verificationFeedback.create({
      data: {
        opportunityId: firstOpp.id,
        feedbackType: "OUTDATED_INFO",
        description: "Deadline may have changed — please re-verify with official source.",
        status: "PENDING",
      },
    });
  }
}

export { BADGE_LABELS, CLAIM_TYPE_LABELS, VEE_DISCLAIMER };
