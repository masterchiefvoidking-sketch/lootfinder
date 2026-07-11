import { prisma } from "@/lib/prisma";
import type { FieldCaptureType } from "@/generated/prisma/client";
import { requireProfileScope } from "@/lib/auth/profile-scope";
import { processOpportunity } from "@/lib/services/opportunity";
import type { OpportunityFormData } from "@/lib/validations";
import { detectFieldCaptureConflict, resolveFieldCaptureConflict } from "./conflict";
import type { FieldCapturePayload } from "./types";

export interface SyncFieldCaptureInput {
  clientMutationId: string;
  captureType: FieldCaptureType;
  title: string;
  notes?: string;
  ocrText?: string;
  metadata?: Record<string, unknown>;
  opportunityId?: string;
  projectId?: string;
  createOpportunity?: boolean;
  localVersion: number;
  profileId?: string | null;
}

export interface SyncFieldCaptureResult {
  ok: boolean;
  conflict?: boolean;
  conflictId?: string;
  fieldCaptureId?: string;
  opportunityId?: string;
  explanation?: string;
}

function inferCategoryFromCapture(type: FieldCaptureType, title: string, notes: string): OpportunityFormData["category"] {
  const text = `${title} ${notes}`.toLowerCase();
  if (type === "BID_NOTICE" || /rfp|bid|contract/.test(text)) return "BUSINESS_FUNDING";
  if (type === "REBATE_FLYER" || /rebate/.test(text)) return "REBATES";
  if (type === "EQUIPMENT_LISTING" || /equipment|excavator/.test(text)) return "TOOLS_EQUIPMENT";
  if (type === "SUPPLIER_PROMOTION" || /supplier|discount/.test(text)) return "CONTRACTOR_SUPPLIES";
  return "MARKETPLACE_DEALS";
}

function toPayload(row: {
  captureType: FieldCaptureType;
  title: string;
  notes: string;
  ocrText: string;
  metadataJson: string;
  opportunityId: string | null;
  projectId: string | null;
  localVersion: number;
}): FieldCapturePayload {
  let metadata: Record<string, unknown> = {};
  try {
    metadata = JSON.parse(row.metadataJson) as Record<string, unknown>;
  } catch {
    metadata = {};
  }
  return {
    captureType: row.captureType,
    title: row.title,
    notes: row.notes,
    ocrText: row.ocrText,
    metadata,
    opportunityId: row.opportunityId ?? undefined,
    projectId: row.projectId ?? undefined,
    localVersion: row.localVersion,
  };
}

/** Idempotent server sync for field captures from offline queue. */
export async function syncFieldCaptureFromClient(
  userId: string,
  input: SyncFieldCaptureInput,
): Promise<SyncFieldCaptureResult> {
  const { profileId } = await requireProfileScope(input.profileId);

  const existing = await prisma.fieldCapture.findFirst({
    where: { clientMutationId: input.clientMutationId, userId },
  });

  if (existing && existing.syncStatus === "SYNCED") {
    return {
      ok: true,
      fieldCaptureId: existing.id,
      opportunityId: existing.opportunityId ?? undefined,
    };
  }

  const localPayload: FieldCapturePayload = {
    captureType: input.captureType,
    title: input.title,
    notes: input.notes ?? "",
    ocrText: input.ocrText ?? "",
    metadata: input.metadata ?? {},
    opportunityId: input.opportunityId,
    projectId: input.projectId,
    createOpportunity: input.createOpportunity,
    localVersion: input.localVersion,
  };

  if (existing) {
    const serverPayload = toPayload(existing);
    const conflict = detectFieldCaptureConflict(localPayload, serverPayload);
    if (conflict.hasConflict && input.localVersion <= existing.localVersion) {
      const record = await prisma.fieldSyncConflict.create({
        data: {
          userId,
          clientMutationId: input.clientMutationId,
          fieldCaptureId: existing.id,
          localPayload: JSON.stringify(localPayload),
          serverPayload: JSON.stringify(serverPayload),
          explanation: conflict.explanation,
        },
      });
      await prisma.fieldCapture.update({
        where: { id: existing.id },
        data: { syncStatus: "CONFLICT" },
      });
      return {
        ok: false,
        conflict: true,
        conflictId: record.id,
        fieldCaptureId: existing.id,
        explanation: conflict.explanation,
      };
    }
  }

  let opportunityId = input.opportunityId;
  if (input.createOpportunity && !opportunityId) {
    const category = inferCategoryFromCapture(input.captureType, input.title, input.notes ?? "");
    const opp = await processOpportunity(
      {
        title: input.title,
        category,
        summary: input.notes || input.ocrText || `Field capture: ${input.captureType}`,
        estimatedValue: 0,
        effortLevel: "MEDIUM",
      } as OpportunityFormData,
      userId,
    );
    opportunityId = opp.id;
  }

  const data = {
    userId,
    profileId,
    captureType: input.captureType,
    title: input.title,
    notes: input.notes ?? "",
    ocrText: input.ocrText ?? "",
    metadataJson: JSON.stringify(input.metadata ?? {}),
    opportunityId,
    projectId: input.projectId,
    clientMutationId: input.clientMutationId,
    syncStatus: "SYNCED" as const,
    localVersion: input.localVersion,
    syncedAt: new Date(),
  };

  const capture = existing
    ? await prisma.fieldCapture.update({ where: { id: existing.id }, data })
    : await prisma.fieldCapture.create({ data });

  return {
    ok: true,
    fieldCaptureId: capture.id,
    opportunityId: capture.opportunityId ?? undefined,
  };
}

export async function resolveFieldSyncConflict(
  userId: string,
  conflictId: string,
  choice: "KEEP_LOCAL" | "KEEP_SERVER" | "MERGE",
) {
  const conflict = await prisma.fieldSyncConflict.findFirst({
    where: { id: conflictId, userId, resolution: "PENDING" },
    include: { fieldCapture: true },
  });
  if (!conflict) return null;

  const local = JSON.parse(conflict.localPayload) as FieldCapturePayload;
  const server = JSON.parse(conflict.serverPayload) as FieldCapturePayload;
  const resolved = resolveFieldCaptureConflict(local, server, choice);

  const capture = conflict.fieldCaptureId
    ? await prisma.fieldCapture.update({
        where: { id: conflict.fieldCaptureId },
        data: {
          title: resolved.title,
          notes: resolved.notes ?? "",
          ocrText: resolved.ocrText ?? "",
          metadataJson: JSON.stringify(resolved.metadata ?? {}),
          localVersion: resolved.localVersion,
          syncStatus: "SYNCED",
          syncedAt: new Date(),
        },
      })
    : null;

  await prisma.fieldSyncConflict.update({
    where: { id: conflictId },
    data: {
      resolution: choice,
      resolvedPayload: JSON.stringify(resolved),
      resolvedAt: new Date(),
    },
  });

  return { conflict, capture };
}

export async function listPendingSyncConflicts(userId: string) {
  return prisma.fieldSyncConflict.findMany({
    where: { userId, resolution: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}
