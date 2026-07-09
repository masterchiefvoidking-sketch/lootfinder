"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  processOpportunity,
  updatePipelineStage,
  markAlertRead,
} from "@/lib/services/opportunity";
import {
  upsertProfile,
  createProfile,
  setActiveProfile,
  deleteProfile,
  getAllProfiles,
} from "@/lib/services/profile";
import {
  createImportDraft,
  createImportBatch,
  importDraftsFromCsv,
  updateImportStatus,
  approveImportDraft,
  rejectImportDraft,
  markDraftScam,
  createSavedSearch,
  markSavedSearchChecked,
} from "@/lib/services/import-queue";
import { parseCsv } from "@/lib/sources/csv-parser";
import { extractFromNewsletter } from "@/lib/sources/newsletter-parser";
import {
  opportunitySchema,
  profileSchema,
  pipelineStageSchema,
  savedLootStatusSchema,
  importOpportunitySchema,
  manualDraftSchema,
  urlCaptureSchema,
  savedSearchSchema,
} from "@/lib/validations";
import { saveOpportunityFilter } from "@/lib/services/reports";
import { runOpportunityAnalysis } from "@/lib/services/analyst";
import {
  toggleChecklistItem,
  addChecklistItem,
  deleteChecklistItem,
} from "@/lib/services/checklist";
import { createNote } from "@/lib/services/notes";
import { createReminder, offsetDueDate } from "@/lib/services/reminders";
import { addLinkAttachment } from "@/lib/services/attachments";
import {
  batchArchive,
  batchRescore,
  batchAssignTags,
  batchCreateReminder,
  batchUpdateStage,
} from "@/lib/services/batch";
import type { ImportStatus, PipelineStage } from "@/generated/prisma/client";

export async function createOpportunityAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = opportunitySchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const opportunity = await processOpportunity(parsed.data);
  revalidatePath("/");
  redirect(`/opportunities/${opportunity.id}`);
}

export async function updateStatusAction(opportunityId: string, status: string) {
  return updatePipelineStageAction(opportunityId, status);
}

export async function updatePipelineStageAction(opportunityId: string, status: string) {
  const parsed = pipelineStageSchema.safeParse(status);
  if (!parsed.success) return { error: "Invalid status" };

  await updatePipelineStage(opportunityId, parsed.data);
  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function saveProfileAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const profileId = formData.get("profileId");
  const arrayFields = [
    "equipmentNeeds",
    "vehicleNeeds",
    "constructionInterests",
    "grantEligibilityTags",
    "personalInterests",
    "businessInterests",
    "homeImprovementNeeds",
    "preferredCategories",
    "excludedCategories",
  ] as const;

  const data: Record<string, unknown> = { ...raw };
  for (const field of arrayFields) {
    const value = formData.get(field);
    if (typeof value === "string" && value) {
      if (field === "preferredCategories" || field === "excludedCategories") {
        data[field] = value.split(",").map((s) => s.trim()).filter(Boolean);
      } else {
        data[field] = value.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }
  }

  const parsed = profileSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await upsertProfile(parsed.data, typeof profileId === "string" ? profileId : undefined);
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

export async function createProfileAction(formData: FormData) {
  const profileType = formData.get("profileType");
  if (typeof profileType !== "string") return { error: "Profile type required" };

  const template = {
    name: formData.get("name")?.toString() || "New Profile",
    profileType,
    location: "United States",
  };

  const parsed = profileSchema.safeParse(template);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const profiles = await getAllProfiles();
  const profile = await createProfile(parsed.data, profiles.length === 0);
  revalidatePath("/profile");
  return { success: true, profileId: profile.id };
}

export async function setActiveProfileAction(profileId: string) {
  await setActiveProfile(profileId);
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

export async function deleteProfileAction(profileId: string) {
  await deleteProfile(profileId);
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

export async function markAlertReadAction(id: string) {
  await markAlertRead(id);
  revalidatePath("/alerts");
  return { success: true };
}

export async function importOpportunitiesAction(jsonText: string) {
  let data: unknown;
  try {
    data = JSON.parse(jsonText);
  } catch {
    return { error: "Invalid JSON" };
  }

  const parsed = importOpportunitySchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid import data" };
  }

  const batch = await createImportBatch("JSON_IMPORT", parsed.data.opportunities.length);
  let created = 0;
  let duplicates = 0;

  for (const opp of parsed.data.opportunities) {
    const { isDuplicate } = await createImportDraft(
      {
        title: opp.title,
        category: opp.category,
        summary: opp.summary,
        estimatedValue: opp.estimatedValue,
        effortLevel: opp.effortLevel,
        deadline: opp.deadline,
        locationLimits: opp.locationLimits,
        eligibility: opp.eligibility,
        sourceUrl: opp.sourceUrl || null,
        recommendedAction: opp.recommendedAction,
        sourceId: opp.sourceId,
        importMethod: "JSON_IMPORT",
        rawPayload: opp as unknown as Record<string, unknown>,
      },
      batch.id
    );
    if (isDuplicate) duplicates++;
    else created++;
  }

  revalidatePath("/sources/review");
  return { success: true, count: created, duplicates, batchId: batch.id };
}

export async function createManualDraftAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = manualDraftSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { draft, isDuplicate } = await createImportDraft({
    ...parsed.data,
    importMethod: "MANUAL_ADD",
    sourceUrl: parsed.data.sourceUrl || null,
  });

  revalidatePath("/sources/review");
  if (isDuplicate) {
    return { success: true, draftId: draft.id, warning: "Possible duplicate detected" };
  }
  redirect(`/sources/review/${draft.id}`);
}

export async function createUrlCaptureAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = urlCaptureSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { draft } = await createImportDraft({
    title: parsed.data.title || new URL(parsed.data.url).hostname,
    summary: parsed.data.summary ?? "URL captured — add summary before approving.",
    sourceUrl: parsed.data.url,
    category: parsed.data.category,
    estimatedValue: parsed.data.estimatedValue ?? 0,
    deadline: parsed.data.deadline,
    eligibility: parsed.data.eligibility ?? "",
    importMethod: "URL_CAPTURE",
    rawPayload: parsed.data as unknown as Record<string, unknown>,
  });

  revalidatePath("/sources/review");
  redirect(`/sources/review/${draft.id}`);
}

export async function importCsvAction(csvText: string, filename?: string) {
  const { rows, errors } = parseCsv(csvText);
  if (rows.length === 0) {
    return { error: errors[0]?.message ?? "No valid rows in CSV" };
  }

  const result = await importDraftsFromCsv(
    rows.map((r) => ({
      title: r.title,
      category: r.category,
      summary: r.description,
      estimatedValue: r.value,
      deadline: r.deadline || null,
      locationLimits: r.location,
      eligibility: r.eligibility,
      sourceUrl: r.url || null,
      importMethod: "CSV_IMPORT" as const,
      rawPayload: r as unknown as Record<string, unknown>,
    })),
    filename
  );

  revalidatePath("/sources/review");
  return {
    success: true,
    created: result.created,
    duplicates: result.duplicates,
    parseErrors: errors,
  };
}

export async function importNewsletterAction(text: string) {
  const extracted = extractFromNewsletter(text);
  if (extracted.length === 0) {
    return { error: "No opportunities detected in newsletter text" };
  }

  const batch = await createImportBatch("NEWSLETTER_PASTE", extracted.length);
  let created = 0;
  let duplicates = 0;

  for (const item of extracted) {
    const { isDuplicate } = await createImportDraft(
      {
        title: item.title,
        category: item.category,
        summary: item.summary,
        estimatedValue: item.estimatedValue,
        sourceUrl: item.sourceUrl,
        deadline: item.deadline,
        eligibility: item.eligibility,
        importMethod: "NEWSLETTER_PASTE",
        rawPayload: { ...item, confidence: item.confidence },
      },
      batch.id
    );
    if (isDuplicate) duplicates++;
    else created++;
  }

  revalidatePath("/sources/review");
  return { success: true, count: created, duplicates, extracted: extracted.length };
}

export async function updateImportStatusAction(draftId: string, status: string) {
  const validStatuses = ["IMPORTED", "NEEDS_REVIEW", "APPROVED", "REJECTED", "DUPLICATE", "SCAM_BAD_SOURCE"];
  if (!validStatuses.includes(status)) return { error: "Invalid status" };

  if (status === "APPROVED") {
    const result = await approveImportDraft(draftId);
    revalidatePath("/");
    revalidatePath("/sources/review");
    if ("opportunityId" in result && result.opportunityId) {
      redirect(`/opportunities/${result.opportunityId}`);
    }
    return { success: true };
  }

  if (status === "REJECTED") await rejectImportDraft(draftId);
  else if (status === "SCAM_BAD_SOURCE") await markDraftScam(draftId);
  else await updateImportStatus(draftId, status as ImportStatus);

  revalidatePath("/sources/review");
  return { success: true };
}

export async function createSavedSearchAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = savedSearchSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await createSavedSearch(parsed.data);
  revalidatePath("/sources/saved-searches");
  return { success: true };
}

export async function markSavedSearchCheckedAction(id: string) {
  await markSavedSearchChecked(id);
  revalidatePath("/sources/saved-searches");
  return { success: true };
}

// --- Command Center Actions ---

export async function toggleChecklistAction(id: string, opportunityId: string) {
  await toggleChecklistItem(id, opportunityId);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function addChecklistItemAction(opportunityId: string, title: string) {
  await addChecklistItem(opportunityId, title);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function deleteChecklistItemAction(id: string, opportunityId: string) {
  await deleteChecklistItem(id, opportunityId);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function createNoteAction(
  opportunityId: string,
  content: string,
  opts?: { isPinned?: boolean; isPrivate?: boolean }
) {
  await createNote(opportunityId, content, opts);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function createReminderAction(input: {
  opportunityId?: string;
  title: string;
  preset?: "tomorrow" | "threeDays" | "oneWeek";
  dueAt?: string;
  recurrence?: "NONE" | "DAILY" | "WEEKLY" | "MONTHLY";
}) {
  const days = input.preset === "tomorrow" ? 1 : input.preset === "threeDays" ? 3 : input.preset === "oneWeek" ? 7 : 0;
  const dueAt = input.dueAt ? new Date(input.dueAt) : offsetDueDate(days || 1);
  await createReminder({
    opportunityId: input.opportunityId,
    title: input.title,
    dueAt,
    recurrence: input.recurrence ?? "NONE",
  });
  if (input.opportunityId) revalidatePath(`/opportunities/${input.opportunityId}`);
  revalidatePath("/");
  return { success: true };
}

export async function addLinkAttachmentAction(opportunityId: string, linkUrl: string, filename: string) {
  await addLinkAttachment(opportunityId, linkUrl, filename);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath("/saved");
  revalidatePath("/watchlist");
}

export async function batchArchiveAction(ids: string[]) {
  await batchArchive(ids);
  revalidateAll();
  return { success: true };
}

export async function batchRescoreAction(ids: string[]) {
  await batchRescore(ids);
  revalidateAll();
  return { success: true };
}

export async function batchReminderAction(ids: string[]) {
  await batchCreateReminder(ids, 3);
  revalidateAll();
  return { success: true };
}

export async function batchStageAction(ids: string[], stage: PipelineStage) {
  await batchUpdateStage(ids, stage);
  revalidateAll();
  return { success: true };
}

export async function batchTagsAction(ids: string[], tags: string[]) {
  await batchAssignTags(ids, tags);
  revalidateAll();
  return { success: true };
}

export async function saveFilterAction(name: string, filters: Record<string, unknown>) {
  await saveOpportunityFilter(name, filters);
  revalidatePath("/");
  return { success: true };
}

export async function rerunAnalysisAction(opportunityId: string) {
  const analysis = await runOpportunityAnalysis(opportunityId);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true, analysis };
}
