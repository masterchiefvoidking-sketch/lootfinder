import { prisma } from "@/lib/prisma";
import type { FieldCaptureType } from "@/generated/prisma/client";
import { requireProfileScope } from "@/lib/auth/profile-scope";
import { processOpportunity } from "@/lib/services/opportunity";
import type { OpportunityFormData } from "@/lib/validations";

export async function createFieldCapture(
  userId: string,
  data: {
    captureType: FieldCaptureType;
    title: string;
    notes?: string;
    ocrText?: string;
    metadata?: Record<string, unknown>;
    opportunityId?: string;
    projectId?: string;
    profileId?: string | null;
    createOpportunity?: boolean;
    clientMutationId?: string;
    localVersion?: number;
  },
) {
  const { profileId } = await requireProfileScope(data.profileId);

  let opportunityId = data.opportunityId;
  if (data.createOpportunity && !opportunityId) {
    const category = inferCategoryFromCapture(data.captureType, data.title, data.notes ?? "");
    const opp = await processOpportunity(
      {
        title: data.title,
        category,
        summary: data.notes || `Field capture: ${data.captureType}`,
        estimatedValue: 0,
        effortLevel: "MEDIUM",
      } as OpportunityFormData,
      userId,
    );
    opportunityId = opp.id;
  }

  const capture = await prisma.fieldCapture.create({
    data: {
      userId,
      profileId,
      captureType: data.captureType,
      title: data.title,
      notes: data.notes ?? "",
      ocrText: data.ocrText ?? "",
      metadataJson: JSON.stringify(data.metadata ?? {}),
      opportunityId,
      projectId: data.projectId,
      clientMutationId: data.clientMutationId,
      syncStatus: data.clientMutationId ? "SYNCED" : "SYNCED",
      localVersion: data.localVersion ?? 1,
      syncedAt: new Date(),
    },
  });

  return { capture, opportunityId };
}

function inferCategoryFromCapture(type: FieldCaptureType, title: string, notes: string): OpportunityFormData["category"] {
  const text = `${title} ${notes}`.toLowerCase();
  if (type === "BID_NOTICE" || /rfp|bid|contract/.test(text)) return "BUSINESS_FUNDING";
  if (type === "REBATE_FLYER" || /rebate/.test(text)) return "REBATES";
  if (type === "EQUIPMENT_LISTING" || /equipment|excavator/.test(text)) return "TOOLS_EQUIPMENT";
  if (type === "SUPPLIER_PROMOTION" || /supplier|discount/.test(text)) return "CONTRACTOR_SUPPLIES";
  return "MARKETPLACE_DEALS";
}

export async function listFieldCaptures(userId: string, limit = 20) {
  return prisma.fieldCapture.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
