import { prisma } from "@/lib/prisma";
import { forbidden } from "@/lib/auth/scoping";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { normalizeTitle, normalizeUrl, findDuplicate, type DedupCandidate } from "@/lib/sources/dedup";
import { processOpportunity } from "@/lib/services/opportunity";
import type {
  ImportMethod,
  ImportStatus,
  OpportunityCategory,
  EffortLevel,
} from "@/generated/prisma/client";
import type { OpportunityFormData } from "@/lib/validations";

export interface DraftInput {
  title: string;
  category?: OpportunityCategory;
  summary?: string;
  estimatedValue?: number;
  effortLevel?: EffortLevel;
  deadline?: string | null;
  locationLimits?: string;
  eligibility?: string;
  sourceUrl?: string | null;
  recommendedAction?: string;
  sourceId?: string | null;
  importMethod: ImportMethod;
  rawPayload?: Record<string, unknown>;
}

async function getDedupCandidates(userId: string): Promise<DedupCandidate[]> {
  const [drafts, opportunities] = await Promise.all([
    prisma.importDraft.findMany({
      where: {
        userId,
        importStatus: { notIn: ["REJECTED", "APPROVED"] },
      },
      select: {
        id: true,
        title: true,
        sourceUrl: true,
        estimatedValue: true,
        deadline: true,
        sourceId: true,
      },
    }),
    prisma.opportunity.findMany({
      where: { userId },
      select: {
        id: true,
        title: true,
        sourceUrl: true,
        estimatedValue: true,
        deadline: true,
        sourceId: true,
      },
    }),
  ]);

  return [
    ...drafts.map((d) => ({ ...d, id: `draft:${d.id}` })),
    ...opportunities.map((o) => ({ ...o, id: `opp:${o.id}` })),
  ];
}

function resolveDuplicateId(matchId: string): {
  duplicateOfDraftId?: string;
  duplicateOfOpportunityId?: string;
} {
  if (matchId.startsWith("draft:")) {
    return { duplicateOfDraftId: matchId.replace("draft:", "") };
  }
  if (matchId.startsWith("opp:")) {
    return { duplicateOfOpportunityId: matchId.replace("opp:", "") };
  }
  return {};
}

export async function createImportDraft(
  input: DraftInput,
  userId: string,
  batchId?: string,
): Promise<{ draft: Awaited<ReturnType<typeof prisma.importDraft.create>>; isDuplicate: boolean }> {
  const candidates = await getDedupCandidates(userId);
  const duplicate = findDuplicate(
    {
      title: input.title,
      sourceUrl: input.sourceUrl,
      estimatedValue: input.estimatedValue,
      deadline: input.deadline ? new Date(input.deadline) : null,
      sourceId: input.sourceId,
    },
    candidates
  );

  const duplicateRefs = duplicate ? resolveDuplicateId(duplicate.candidateId) : {};

  const draft = await prisma.importDraft.create({
    data: {
      userId,
      title: input.title,
      category: input.category ?? "FREEBIES",
      summary: input.summary ?? "",
      estimatedValue: input.estimatedValue ?? 0,
      effortLevel: input.effortLevel ?? "MEDIUM",
      deadline: input.deadline ? new Date(input.deadline) : null,
      locationLimits: input.locationLimits ?? "",
      eligibility: input.eligibility ?? "",
      sourceUrl: input.sourceUrl ?? null,
      recommendedAction: input.recommendedAction ?? "",
      normalizedTitle: normalizeTitle(input.title),
      normalizedUrl: normalizeUrl(input.sourceUrl),
      importMethod: input.importMethod,
      importStatus: duplicate ? "DUPLICATE" : "NEEDS_REVIEW",
      rawPayload: JSON.stringify(input.rawPayload ?? {}),
      duplicateNote: duplicate?.reason ?? "",
      ...duplicateRefs,
      sourceId: input.sourceId ?? null,
      importBatchId: batchId ?? null,
    },
    include: { source: true },
  });

  return { draft, isDuplicate: !!duplicate };
}

export async function createImportBatch(
  method: ImportMethod,
  itemCount: number,
  filename?: string,
  sourceId?: string
) {
  return prisma.importBatch.create({
    data: {
      importMethod: method,
      itemCount,
      filename: filename ?? null,
      sourceId: sourceId ?? null,
      notes: `Imported ${itemCount} items via ${method}`,
    },
  });
}

export async function importDraftsFromCsv(
  rows: DraftInput[],
  userId: string,
  filename?: string,
): Promise<{ created: number; duplicates: number; batchId: string }> {
  const batch = await createImportBatch("CSV_IMPORT", rows.length, filename);
  let created = 0;
  let duplicates = 0;

  for (const row of rows) {
    const { isDuplicate } = await createImportDraft(
      { ...row, importMethod: "CSV_IMPORT" },
      userId,
      batch.id,
    );
    if (isDuplicate) duplicates++;
    else created++;
  }

  return { created, duplicates, batchId: batch.id };
}

export async function getImportQueue(userId: string, status?: ImportStatus) {
  return prisma.importDraft.findMany({
    where: { userId, ...(status ? { importStatus: status } : {}) },
    include: { source: true, importBatch: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getImportQueueStats(userId: string) {
  const counts = await prisma.importDraft.groupBy({
    by: ["importStatus"],
    where: { userId },
    _count: true,
  });
  const map: Record<string, number> = {};
  for (const c of counts) map[c.importStatus] = c._count;
  return {
    imported: map.IMPORTED ?? 0,
    needsReview: map.NEEDS_REVIEW ?? 0,
    approved: map.APPROVED ?? 0,
    rejected: map.REJECTED ?? 0,
    duplicate: map.DUPLICATE ?? 0,
    scam: map.SCAM_BAD_SOURCE ?? 0,
    total: Object.values(map).reduce((a, b) => a + b, 0),
  };
}

export async function updateImportStatus(draftId: string, status: ImportStatus, userId: string) {
  const draft = await prisma.importDraft.findFirst({ where: { id: draftId, userId } });
  if (!draft) forbidden();
  return prisma.importDraft.update({
    where: { id: draftId },
    data: { importStatus: status },
  });
}

export async function approveImportDraft(draftId: string, userId: string) {
  const draft = await prisma.importDraft.findFirst({ where: { id: draftId, userId } });
  if (!draft) throw new Error("Draft not found");
  if (draft.importStatus === "APPROVED") return { alreadyApproved: true };

  const formData: OpportunityFormData = {
    title: draft.title,
    category: draft.category,
    summary: (draft.summary || draft.title).length >= 10
      ? (draft.summary || draft.title)
      : `${draft.summary || draft.title} — review and verify details before acting.`,
    estimatedValue: draft.estimatedValue,
    effortLevel: draft.effortLevel,
    deadline: draft.deadline?.toISOString().split("T")[0],
    locationLimits: draft.locationLimits,
    eligibility: draft.eligibility,
    sourceUrl: draft.sourceUrl ?? "",
    recommendedAction: draft.recommendedAction,
    sourceId: draft.sourceId ?? undefined,
    isOfficialSource: !!draft.sourceUrl,
    hasVerifiedOrg: true,
  };

  const opportunity = await processOpportunity(formData, userId);

  await prisma.importDraft.update({
    where: { id: draftId },
    data: {
      importStatus: "APPROVED",
      approvedOpportunityId: opportunity.id,
    },
  });

  await auditSensitiveMutation(
    userId,
    "approval",
    "import_draft.approve",
    "ImportDraft",
    draftId,
    { opportunityId: opportunity.id },
  );

  return { opportunityId: opportunity.id };
}

export async function rejectImportDraft(draftId: string, userId: string) {
  return updateImportStatus(draftId, "REJECTED", userId);
}

export async function markDraftScam(draftId: string, userId: string) {
  return updateImportStatus(draftId, "SCAM_BAD_SOURCE", userId);
}

export async function getImportDraftById(id: string, userId: string) {
  return prisma.importDraft.findFirst({
    where: { id, userId },
    include: { source: true, importBatch: true },
  });
}

// Saved searches
export async function createSavedSearch(data: {
  name: string;
  url: string;
  notes?: string;
  reminderNotes?: string;
  sourceId?: string;
}) {
  return prisma.savedSearch.create({ data });
}

export async function getSavedSearches() {
  return prisma.savedSearch.findMany({
    where: { isActive: true },
    include: { source: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function markSavedSearchChecked(id: string) {
  return prisma.savedSearch.update({
    where: { id },
    data: { lastCheckedAt: new Date() },
  });
}

export async function getSourcesWithDetails() {
  return prisma.source.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { importDrafts: true, savedSearches: true, opportunities: true } },
    },
  });
}

export async function upsertSource(data: {
  name: string;
  type: string;
  category?: OpportunityCategory;
  url?: string;
  collectionMethod: string;
  updateFrequency?: string;
  trustLevel?: string;
  geographicScope?: string;
  termsRules?: string;
  notes?: string;
  connectorId?: string;
}) {
  return prisma.source.create({
    data: {
      name: data.name,
      type: data.type as import("@/generated/prisma/client").SourceType,
      category: data.category,
      url: data.url,
      collectionMethod: data.collectionMethod as import("@/generated/prisma/client").CollectionMethod,
      updateFrequency: (data.updateFrequency ?? "MANUAL") as import("@/generated/prisma/client").UpdateFrequency,
      trustLevel: (data.trustLevel ?? "MEDIUM") as import("@/generated/prisma/client").TrustLevel,
      geographicScope: data.geographicScope ?? "",
      termsRules: data.termsRules ?? "",
      notes: data.notes ?? "",
      connectorId: data.connectorId,
      isActive: true,
    },
  });
}
