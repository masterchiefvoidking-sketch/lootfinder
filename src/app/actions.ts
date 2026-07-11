"use server";

import { requireAuthContext, auditMutation, requireRole } from "@/lib/auth";
import {
  assertOpportunityOwned,
  assertProfileOwned,
  assertProjectOwned,
  assertConnectorOwned,
  assertImportDraftOwned,
  assertNotificationOwned,
  assertAutomationRuleOwned,
  assertVaultApplicationOwned,
  assertGoalOwned,
} from "@/lib/auth/ownership";
import { assertSafeHttpUrl } from "@/lib/security/safe-url";
import { SECURITY_LIMITS } from "@/lib/security/constants";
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
  submitRecommendationFeedback,
  recordOutcome,
  getExplanationForOpportunity,
  recordInteraction,
  exportLearningData,
  importLearningData,
  resetLearning,
  resetPreferencesOnly,
  pauseLearning,
  setLearningEnabled,
  createGoal,
  deleteGoal,
} from "@/lib/services/intelligence";
import type { FeedbackRating, GoalType, OutcomeType } from "@/generated/prisma/client";
import {
  createAutomationRule,
  toggleAutomationRule,
  deleteAutomationRule,
  createScheduledCheck,
  runAutomationCycle,
  markNotificationRead,
  resolveApprovalRequest,
  updateAutomationSettings,
} from "@/lib/services/automation";
import type { AutomationRuleTrigger, AutomationActionType, ScheduleInterval, AllowedCheckMethod } from "@/generated/prisma/client";
import {
  submitSourceForReview,
  approveSourceReview,
  rejectSourceReview,
  refreshAllSourceMetrics,
} from "@/lib/services/source-intelligence";
import {
  recordIncome,
  recordSavings,
  confirmIncome,
  generateWealthExport,
  refreshWealthSnapshot,
} from "@/lib/services/wealth";
import {
  saveListing,
  createWishlist,
  markAlertRead as markPriceAlertRead,
  addListingNote,
} from "@/lib/services/marketplace";
import {
  createProject,
  toggleDocumentComplete,
  generateFundingExport,
} from "@/lib/services/funding";
import {
  uploadDocument,
  setUserApproval,
  applyReusableAnswers,
  createExportBundleForApplication,
} from "@/lib/services/vault";
import {
  saveOpportunitySearch,
  deleteSearchHistory,
  recordResultInteraction,
} from "@/lib/services/discovery";
import {
  createPlannerProject,
  linkOpportunityToPlanner,
  updateProjectTask,
  generatePlannerReport,
} from "@/lib/services/planner";
import type { SavedSearchPriority, ProjectType, ProjectReportType } from "@/generated/prisma/client";
import type { DiscoveryMethod, SourceIntelligenceCategory } from "@/generated/prisma/client";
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
  const ctx = await requireAuthContext();

  const raw = Object.fromEntries(formData.entries());
  const parsed = opportunitySchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const opportunity = await processOpportunity(parsed.data, ctx.userId);
  revalidatePath("/");
  redirect(`/opportunities/${opportunity.id}`);
}

export async function updateStatusAction(opportunityId: string, status: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  return updatePipelineStageAction(opportunityId, status);
}

export async function updatePipelineStageAction(opportunityId: string, status: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const parsed = pipelineStageSchema.safeParse(status);
  if (!parsed.success) return { error: "Invalid status" };

  await updatePipelineStage(opportunityId, parsed.data, ctx.userId);
  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function saveProfileAction(formData: FormData) {
  const ctx = await requireAuthContext();

  const raw = Object.fromEntries(formData.entries());
  const profileId = formData.get("profileId");
  if (typeof profileId === "string" && profileId) await assertProfileOwned(ctx.userId, profileId);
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
    "trades",
    "licenses",
    "statesServed",
    "naicsCodes",
    "certifications",
    "preferredManufacturers",
    "preferredSuppliers",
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

  await upsertProfile(parsed.data, ctx.userId, typeof profileId === "string" ? profileId : undefined);
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

export async function createProfileAction(formData: FormData) {
  const ctx = await requireAuthContext();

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

  const profiles = await getAllProfiles(ctx.userId);
  const profile = await createProfile(parsed.data, ctx.userId, profiles.length === 0);
  revalidatePath("/profile");
  return { success: true, profileId: profile.id };
}

export async function setActiveProfileAction(profileId: string) {
  const ctx = await requireAuthContext();
  await assertProfileOwned(ctx.userId, profileId);

  await setActiveProfile(profileId, ctx.userId);
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

export async function deleteProfileAction(profileId: string) {
  const ctx = await requireAuthContext();
  await assertProfileOwned(ctx.userId, profileId);

  await deleteProfile(profileId, ctx.userId);
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

export async function markAlertReadAction(id: string) {
  const ctx = await requireAuthContext();

  await markAlertRead(ctx.userId, id);
  revalidatePath("/notifications");
  revalidatePath("/alerts");
  return { success: true };
}

export async function importOpportunitiesAction(jsonText: string) {
  const ctx = await requireAuthContext();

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
      ctx.userId,
      batch.id
    );
    if (isDuplicate) duplicates++;
    else created++;
  }

  revalidatePath("/sources/review");
  return { success: true, count: created, duplicates, batchId: batch.id };
}

export async function createManualDraftAction(formData: FormData) {
  const ctx = await requireAuthContext();

  const raw = Object.fromEntries(formData.entries());
  const parsed = manualDraftSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { draft, isDuplicate } = await createImportDraft({
    ...parsed.data,
    importMethod: "MANUAL_ADD",
    sourceUrl: parsed.data.sourceUrl || null,
  }, ctx.userId);

  revalidatePath("/sources/review");
  if (isDuplicate) {
    return { success: true, draftId: draft.id, warning: "Possible duplicate detected" };
  }
  redirect(`/sources/review/${draft.id}`);
}

export async function createUrlCaptureAction(formData: FormData) {
  const ctx = await requireAuthContext();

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
  }, ctx.userId);

  revalidatePath("/sources/review");
  redirect(`/sources/review/${draft.id}`);
}

export async function importCsvAction(csvText: string, filename?: string) {
  const ctx = await requireAuthContext();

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
    ctx.userId,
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
  const ctx = await requireAuthContext();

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
      ctx.userId,
      batch.id
    );
    if (isDuplicate) duplicates++;
    else created++;
  }

  revalidatePath("/sources/review");
  return { success: true, count: created, duplicates, extracted: extracted.length };
}

export async function updateImportStatusAction(draftId: string, status: string) {
  const ctx = await requireAuthContext();
  await assertImportDraftOwned(ctx.userId, draftId);

  const validStatuses = ["IMPORTED", "NEEDS_REVIEW", "APPROVED", "REJECTED", "DUPLICATE", "SCAM_BAD_SOURCE"];
  if (!validStatuses.includes(status)) return { error: "Invalid status" };

  if (status === "APPROVED") {
    const result = await approveImportDraft(draftId, ctx.userId);
    revalidatePath("/");
    revalidatePath("/sources/review");
    if ("opportunityId" in result && result.opportunityId) {
      redirect(`/opportunities/${result.opportunityId}`);
    }
    return { success: true };
  }

  if (status === "REJECTED") await rejectImportDraft(draftId, ctx.userId);
  else if (status === "SCAM_BAD_SOURCE") await markDraftScam(draftId, ctx.userId);
  else await updateImportStatus(draftId, status as ImportStatus, ctx.userId);

  revalidatePath("/sources/review");
  return { success: true };
}

export async function createSavedSearchAction(formData: FormData) {
  const ctx = await requireAuthContext();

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
  const ctx = await requireAuthContext();

  await markSavedSearchChecked(id);
  revalidatePath("/sources/saved-searches");
  return { success: true };
}

// --- Command Center Actions ---

export async function toggleChecklistAction(id: string, opportunityId: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  await toggleChecklistItem(id, opportunityId);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function addChecklistItemAction(opportunityId: string, title: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  await addChecklistItem(opportunityId, title);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function deleteChecklistItemAction(id: string, opportunityId: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  await deleteChecklistItem(id, opportunityId);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function createNoteAction(
  opportunityId: string,
  content: string,
  opts?: { isPinned?: boolean; isPrivate?: boolean }
) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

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
  const ctx = await requireAuthContext();
  if (input.opportunityId) await assertOpportunityOwned(ctx.userId, input.opportunityId);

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
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const safeUrl = assertSafeHttpUrl(linkUrl);
  await addLinkAttachment(opportunityId, safeUrl, filename);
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
  const ctx = await requireAuthContext();
  for (const id of ids) await assertOpportunityOwned(ctx.userId, id);

  await batchArchive(ids);
  revalidateAll();
  return { success: true };
}

export async function batchRescoreAction(ids: string[]) {
  const ctx = await requireAuthContext();
  for (const id of ids) await assertOpportunityOwned(ctx.userId, id);

  await batchRescore(ids);
  revalidateAll();
  return { success: true };
}

export async function batchReminderAction(ids: string[]) {
  const ctx = await requireAuthContext();
  for (const id of ids) await assertOpportunityOwned(ctx.userId, id);

  await batchCreateReminder(ids, 3);
  revalidateAll();
  return { success: true };
}

export async function batchStageAction(ids: string[], stage: PipelineStage) {
  const ctx = await requireAuthContext();
  for (const id of ids) await assertOpportunityOwned(ctx.userId, id);

  await batchUpdateStage(ids, stage);
  revalidateAll();
  return { success: true };
}

export async function batchTagsAction(ids: string[], tags: string[]) {
  const ctx = await requireAuthContext();
  for (const id of ids) await assertOpportunityOwned(ctx.userId, id);

  await batchAssignTags(ids, tags);
  revalidateAll();
  return { success: true };
}

export async function saveFilterAction(name: string, filters: Record<string, unknown>) {
  const ctx = await requireAuthContext();

  await saveOpportunityFilter(name, filters);
  revalidatePath("/");
  return { success: true };
}

export async function rerunAnalysisAction(opportunityId: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const analysis = await runOpportunityAnalysis(opportunityId);
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true, analysis };
}

export async function recordOpenedAction(opportunityId: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  await recordInteraction("OPENED", { opportunityId });
  return { success: true };
}

export async function submitFeedbackAction(opportunityId: string, rating: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const valid = ["VERY_HELPFUL", "HELPFUL", "NEUTRAL", "NOT_HELPFUL", "IRRELEVANT"];
  if (!valid.includes(rating)) return { error: "Invalid rating" };
  const result = await submitRecommendationFeedback(opportunityId, rating as FeedbackRating);
  revalidatePath(`/opportunities/${opportunityId}`);
  revalidatePath("/intelligence");
  return { success: true, impactExplanation: result.impactExplanation };
}

export async function recordOutcomeAction(
  opportunityId: string,
  outcome: string,
  data: { customLabel?: string; valueCaptured?: number; timeInvestedMinutes?: number; notes?: string } = {}
) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const valid = [
    "APPLIED", "APPROVED", "DENIED", "EXPIRED", "MISSED_DEADLINE",
    "WITHDRAWN", "COMPLETED", "REDEEMED", "PURCHASED", "IGNORED", "CUSTOM",
  ];
  if (!valid.includes(outcome)) return { error: "Invalid outcome" };
  await recordOutcome(opportunityId, outcome as OutcomeType, data);
  revalidatePath(`/opportunities/${opportunityId}`);
  revalidatePath("/intelligence");
  return { success: true };
}

export async function pauseLearningAction(paused: boolean) {
  const ctx = await requireAuthContext();

  await pauseLearning(paused);
  revalidatePath("/intelligence");
  return { success: true };
}

export async function toggleLearningAction(enabled: boolean) {
  const ctx = await requireAuthContext();

  await setLearningEnabled(enabled);
  revalidatePath("/intelligence");
  return { success: true };
}

export async function resetLearningAction() {
  const ctx = await requireAuthContext();

  await resetLearning(ctx.userId);
  revalidatePath("/intelligence");
  return { success: true };
}

export async function resetPreferencesAction() {
  const ctx = await requireAuthContext();

  await resetPreferencesOnly();
  revalidatePath("/intelligence");
  return { success: true };
}

export async function exportLearningAction(includeHistory = false) {
  const ctx = await requireAuthContext();

  return exportLearningData(includeHistory);
}

export async function importLearningAction(json: string) {
  const ctx = await requireAuthContext();

  const result = await importLearningData(json);
  revalidatePath("/intelligence");
  return result;
}

export async function createGoalAction(goalType: string, title: string) {
  const ctx = await requireAuthContext();

  const valid = [
    "FIND_GRANT_MONTHLY", "REDUCE_PAPERWORK", "FOCUS_LOCAL",
    "MIN_VALUE_THRESHOLD", "LIMIT_APPLICATIONS_WEEKLY", "INCREASE_SAVINGS", "CUSTOM",
  ];
  if (!valid.includes(goalType)) return { error: "Invalid goal type" };
  await createGoal(ctx.userId, goalType as GoalType, title);
  revalidatePath("/intelligence");
  return { success: true };
}

export async function deleteGoalAction(id: string) {
  const ctx = await requireAuthContext();

  await assertGoalOwned(ctx.userId, id);
  await deleteGoal(ctx.userId, id);
  revalidatePath("/intelligence");
  return { success: true };
}

function revalidateAutomations() {
  revalidatePath("/automations");
  revalidatePath("/automations/rules");
  revalidatePath("/automations/checks");
  revalidatePath("/automations/notifications");
  revalidatePath("/automations/logs");
  revalidatePath("/automations/approvals");
  revalidatePath("/automations/reminders");
}

export async function createAutomationRuleAction(data: {
  name: string;
  trigger: string;
  triggerValue?: string;
  action: string;
  actionValue?: string;
}) {
  const ctx = await requireAuthContext();

  await createAutomationRule(ctx.userId, {
    name: data.name,
    trigger: data.trigger as AutomationRuleTrigger,
    triggerValue: data.triggerValue,
    action: data.action as AutomationActionType,
    actionValue: data.actionValue,
  });
  revalidateAutomations();
  return { success: true };
}

export async function toggleAutomationRuleAction(id: string, isActive: boolean) {
  const ctx = await requireAuthContext();
  await assertAutomationRuleOwned(ctx.userId, id);

  await toggleAutomationRule(id, isActive, ctx.userId);
  revalidateAutomations();
  return { success: true };
}

export async function deleteAutomationRuleAction(id: string) {
  const ctx = await requireAuthContext();
  await assertAutomationRuleOwned(ctx.userId, id);

  await deleteAutomationRule(id, ctx.userId);
  revalidateAutomations();
  return { success: true };
}

export async function createScheduledCheckAction(data: {
  sourceId: string;
  interval: string;
  checkMethod: string;
  customDays?: number;
}) {
  const ctx = await requireAuthContext();

  try {
    await createScheduledCheck({
      sourceId: data.sourceId,
      interval: data.interval as ScheduleInterval,
      checkMethod: data.checkMethod as AllowedCheckMethod,
      customDays: data.customDays,
    });
    revalidateAutomations();
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create scheduled check" };
  }
}

export async function runAutomationCycleAction() {
  const ctx = await requireAuthContext();

  const result = await runAutomationCycle(ctx.userId);
  revalidateAutomations();
  return { success: true, result };
}

export async function markNotificationReadAction(id: string) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);

  await markNotificationRead(ctx.userId, id);
  revalidatePath("/notifications");
  revalidatePath("/automations/notifications");
  return { success: true };
}

export async function markNotificationUnreadAction(id: string) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);
  const { markNotificationUnread } = await import("@/lib/notifications");
  await markNotificationUnread(ctx.userId, id);
  revalidatePath("/notifications");
  return { success: true };
}

export async function snoozeNotificationAction(id: string, hours: number) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);
  const { snoozeNotification } = await import("@/lib/notifications");
  const until = new Date(Date.now() + hours * 60 * 60 * 1000);
  await snoozeNotification(ctx.userId, id, until);
  revalidatePath("/notifications");
  return { success: true };
}

export async function dismissNotificationAction(id: string) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);
  const { dismissNotification } = await import("@/lib/notifications");
  await dismissNotification(ctx.userId, id);
  revalidatePath("/notifications");
  return { success: true };
}

export async function archiveNotificationAction(id: string) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);
  const { archiveNotification } = await import("@/lib/notifications");
  await archiveNotification(ctx.userId, id);
  revalidatePath("/notifications");
  return { success: true };
}

export async function restoreNotificationAction(id: string) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);
  const { restoreNotification } = await import("@/lib/notifications");
  await restoreNotification(ctx.userId, id);
  revalidatePath("/notifications");
  return { success: true };
}

export async function bulkMarkNotificationsReadAction(ids: string[]) {
  const ctx = await requireAuthContext();
  const { bulkMarkNotificationsRead } = await import("@/lib/notifications");
  await bulkMarkNotificationsRead(ctx.userId, ids);
  revalidatePath("/notifications");
  return { success: true };
}

export async function bulkArchiveNotificationsAction(ids: string[]) {
  const ctx = await requireAuthContext();
  const { bulkArchiveNotifications } = await import("@/lib/notifications");
  await bulkArchiveNotifications(ctx.userId, ids);
  revalidatePath("/notifications");
  return { success: true };
}

export async function resolveApprovalAction(id: string, status: "APPROVED" | "REJECTED") {
  const ctx = await requireAuthContext();

  await resolveApprovalRequest(id, status);
  revalidateAutomations();
  return { success: true };
}

export async function updateAutomationSettingsAction(data: {
  automationEnabled?: boolean;
  deadlineReminderDays?: number[];
  notificationCooldownMin?: number;
  suppressDuplicates?: boolean;
}) {
  const ctx = await requireAuthContext();

  await updateAutomationSettings(ctx.userId, data);
  revalidateAutomations();
  return { success: true };
}

function revalidateSourceIntelligence() {
  revalidatePath("/sources");
  revalidatePath("/sources/intelligence");
  revalidatePath("/sources/discover");
  revalidatePath("/sources/source-review");
}

export async function submitSourceDiscoveryAction(data: {
  name: string;
  url?: string;
  description?: string;
  discoveryMethod?: string;
  primaryCategory?: string;
  country?: string;
  stateProvince?: string;
  city?: string;
  organization?: string;
}) {
  const ctx = await requireAuthContext();

  const result = await submitSourceForReview({
    name: data.name,
    url: data.url,
    description: data.description,
    discoveryMethod: (data.discoveryMethod ?? "USER_SUBMITTED") as DiscoveryMethod,
    primaryCategory: data.primaryCategory as SourceIntelligenceCategory | undefined,
    country: data.country,
    stateProvince: data.stateProvince,
    city: data.city,
    organization: data.organization,
  });
  revalidateSourceIntelligence();
  return {
    success: true,
    isDuplicate: result.isDuplicate,
    duplicateReason: result.duplicateReason,
  };
}

export async function approveSourceReviewAction(reviewId: string) {
  const admin = await requireRole("ADMIN");

  await approveSourceReview(reviewId, admin.userId);
  revalidateSourceIntelligence();
  return { success: true };
}

export async function rejectSourceReviewAction(reviewId: string, notes?: string) {
  const admin = await requireRole("ADMIN");

  await rejectSourceReview(reviewId, notes, admin.userId);
  revalidateSourceIntelligence();
  return { success: true };
}

export async function refreshSourceMetricsAction() {
  const ctx = await requireAuthContext();

  const count = await refreshAllSourceMetrics();
  revalidateSourceIntelligence();
  return { success: true, count };
}

function revalidateWealth() {
  revalidatePath("/wealth");
}

export async function exportWealthAction(format: "csv" | "tax" = "csv") {
  const ctx = await requireAuthContext();

  return generateWealthExport(undefined, format, ctx.userId);
}

export async function confirmIncomeAction(id: string) {
  const ctx = await requireAuthContext();

  await confirmIncome(id, ctx.userId);
  revalidateWealth();
  return { success: true };
}

export async function recordIncomeAction(data: {
  opportunityId?: string;
  category: string;
  amount: number;
  status?: string;
  sourceName?: string;
}) {
  const ctx = await requireAuthContext();
  if (data.opportunityId) await assertOpportunityOwned(ctx.userId, data.opportunityId);

  const validCategories = [
    "GRANT", "REBATE_PAID", "CASH_REWARD", "REFERRAL_BONUS", "BUSINESS_INCENTIVE",
    "TAX_REFUND", "GOVERNMENT_ASSISTANCE", "SCHOLARSHIP", "INSURANCE_REIMBURSEMENT", "OTHER",
  ];
  if (!validCategories.includes(data.category)) return { error: "Invalid category" };
  await recordIncome({
    opportunityId: data.opportunityId,
    category: data.category as Parameters<typeof recordIncome>[0]["category"],
    amount: data.amount,
    status: (data.status as Parameters<typeof recordIncome>[0]["status"]) ?? "ESTIMATED",
    sourceName: data.sourceName,
  });
  revalidateWealth();
  return { success: true };
}

export async function recordSavingsAction(data: {
  opportunityId?: string;
  category: string;
  amount: number;
  status?: string;
  description?: string;
}) {
  const ctx = await requireAuthContext();
  if (data.opportunityId) await assertOpportunityOwned(ctx.userId, data.opportunityId);

  const validCategories = [
    "COUPON", "DISCOUNT_CODE", "CASHBACK", "PRICE_DROP", "NEGOTIATED_SAVINGS",
    "UTILITY_INCENTIVE", "ENERGY_REBATE", "MANUFACTURER_PROMOTION", "OTHER",
  ];
  if (!validCategories.includes(data.category)) return { error: "Invalid category" };
  await recordSavings({
    opportunityId: data.opportunityId,
    category: data.category as Parameters<typeof recordSavings>[0]["category"],
    amount: data.amount,
    status: (data.status as Parameters<typeof recordSavings>[0]["status"]) ?? "ESTIMATED",
    description: data.description,
  });
  revalidateWealth();
  return { success: true };
}

export async function refreshWealthSnapshotAction() {
  const ctx = await requireAuthContext();

  await refreshWealthSnapshot();
  revalidateWealth();
  return { success: true };
}

function revalidateMarketplace() {
  revalidatePath("/marketplace");
  revalidatePath("/marketplace/wishlist");
  revalidatePath("/marketplace/compare");
  revalidatePath("/marketplace/alerts");
}

export async function saveListingAction(listingId: string) {
  const ctx = await requireAuthContext();

  await saveListing(listingId);
  revalidateMarketplace();
  return { success: true };
}

export async function createWishlistAction(data: {
  name: string;
  keywords?: string[];
  categories?: string[];
  targetPrice?: number;
  maxDistanceMiles?: number;
  preferredBrands?: string[];
  savingsThreshold?: number;
}) {
  const ctx = await requireAuthContext();

  await createWishlist({
    name: data.name,
    keywords: data.keywords,
    categories: data.categories as Parameters<typeof createWishlist>[0]["categories"],
    targetPrice: data.targetPrice,
    maxDistanceMiles: data.maxDistanceMiles,
    preferredBrands: data.preferredBrands,
    savingsThreshold: data.savingsThreshold,
  });
  revalidateMarketplace();
  return { success: true };
}

export async function markPriceAlertReadAction(alertId: string) {
  const ctx = await requireAuthContext();

  await markPriceAlertRead(alertId);
  revalidateMarketplace();
  return { success: true };
}

export async function addListingNoteAction(listingId: string, content: string, noteType?: string) {
  const ctx = await requireAuthContext();

  await addListingNote(listingId, content, noteType);
  revalidatePath(`/marketplace/${listingId}`);
  return { success: true };
}

function revalidateFunding() {
  revalidatePath("/funding");
}

export async function createProjectAction(data: {
  name: string;
  projectType: string;
  estimatedBudget: number;
  location?: string;
  isBusiness?: boolean;
  description?: string;
}) {
  const ctx = await requireAuthContext();

  const validTypes = [
    "BUSINESS_STARTUP", "BUSINESS_EXPANSION", "EQUIPMENT_PURCHASE", "VEHICLE_PURCHASE",
    "FLEET_EXPANSION", "HOME_RENOVATION", "ENERGY_EFFICIENCY", "SOLAR", "HVAC",
    "WINDOWS", "ROOF", "INSULATION", "MANUFACTURING", "TECHNOLOGY", "AGRICULTURE",
    "EDUCATION", "HEALTHCARE", "RESEARCH", "COMMERCIAL_PROPERTY", "RESIDENTIAL_PROPERTY",
    "RENTAL_PROPERTY", "CONSTRUCTION", "WORKFORCE_TRAINING", "CUSTOM",
  ];
  if (!validTypes.includes(data.projectType)) return { error: "Invalid project type" };

  const project = await createProject({
    name: data.name,
    projectType: data.projectType as Parameters<typeof createProject>[0]["projectType"],
    estimatedBudget: data.estimatedBudget,
    location: data.location,
    isBusiness: data.isBusiness,
    description: data.description,
  });
  revalidateFunding();
  return { success: true, projectId: project.id };
}

export async function toggleDocumentAction(docId: string, isCompleted: boolean) {
  const ctx = await requireAuthContext();

  await toggleDocumentComplete(docId, isCompleted);
  revalidateFunding();
  return { success: true };
}

export async function exportFundingAction(projectId: string, format: "csv" | "summary" = "csv") {
  const ctx = await requireAuthContext();
  await assertProjectOwned(ctx.userId, projectId);

  return generateFundingExport(projectId, format);
}

function revalidateVault() {
  revalidatePath("/vault");
}

export async function uploadDocumentAction(data: {
  title: string;
  docType: string;
  expirationDate?: string;
  tags?: string[];
}) {
  const ctx = await requireAuthContext();

  await uploadDocument({
    title: data.title,
    docType: data.docType as Parameters<typeof uploadDocument>[0]["docType"],
    expirationDate: data.expirationDate ? new Date(data.expirationDate) : undefined,
    tags: data.tags,
  });
  revalidateVault();
  return { success: true };
}

export async function setUserApprovalAction(applicationId: string, approved: boolean) {
  const ctx = await requireAuthContext();
  await assertVaultApplicationOwned(ctx.userId, applicationId);

  await setUserApproval(applicationId, approved, ctx.userId);
  revalidatePath(`/vault/${applicationId}`);
  revalidateVault();
  return { success: true };
}

export async function applyReusableAnswersAction(applicationId: string) {
  const ctx = await requireAuthContext();
  await assertVaultApplicationOwned(ctx.userId, applicationId);

  await applyReusableAnswers(applicationId, ctx.userId);
  revalidatePath(`/vault/${applicationId}`);
  return { success: true };
}

export async function exportBundleAction(
  applicationId: string,
  format: "CSV_METADATA" | "CHECKLIST" | "PDF" | "ZIP" | "COVER_SHEET",
  includeSensitive: boolean,
  userConfirmed: boolean
) {
  const ctx = await requireAuthContext();
  await assertVaultApplicationOwned(ctx.userId, applicationId);

  const result = await createExportBundleForApplication(
    applicationId,
    format,
    includeSensitive,
    userConfirmed,
    ctx.userId,
  );
  if ("error" in result) return { error: result.error };
  return { success: true, content: result.content };
}

function revalidateDiscover() {
  revalidatePath("/discover");
  revalidatePath("/discover/saved");
  revalidatePath("/discover/history");
}

export async function saveOpportunitySearchAction(data: {
  name: string;
  query?: string;
  filters?: Record<string, unknown>;
  priority?: SavedSearchPriority;
  notes?: string;
  tags?: string[];
}) {
  const ctx = await requireAuthContext();

  await saveOpportunitySearch({
    name: data.name,
    query: data.query,
    filters: data.filters as Parameters<typeof saveOpportunitySearch>[0]["filters"],
    priority: data.priority,
    notes: data.notes,
    tags: data.tags,
  });
  revalidateDiscover();
  return { success: true };
}

export async function deleteSearchHistoryAction() {
  const ctx = await requireAuthContext();

  await deleteSearchHistory();
  revalidatePath("/discover/history");
}

export async function recordSearchInteractionAction(
  opportunityId: string,
  action: "VIEWED" | "SAVED" | "IGNORED" | "APPLIED",
  query?: string
) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  await recordResultInteraction(opportunityId, action, query);
  revalidateDiscover();
  return { success: true };
}

function revalidateProjects() {
  revalidatePath("/projects");
}

export async function createPlannerProjectAction(data: {
  name: string;
  projectType: string;
  description?: string;
  estimatedBudget: number;
  location?: string;
  targetCompletionDate?: string;
}) {
  const ctx = await requireAuthContext();

  const project = await createPlannerProject({
    name: data.name,
    projectType: data.projectType as ProjectType,
    description: data.description,
    estimatedBudget: data.estimatedBudget,
    location: data.location,
    targetCompletionDate: data.targetCompletionDate ? new Date(data.targetCompletionDate) : undefined,
  });
  revalidateProjects();
  return { success: true, projectId: project.id };
}

export async function linkOpportunityToProjectAction(projectId: string, opportunityId: string) {
  const ctx = await requireAuthContext();
  await assertProjectOwned(ctx.userId, projectId);
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const result = await linkOpportunityToPlanner(projectId, opportunityId, "ADDED");
  if ("error" in result) return { error: result.error };
  revalidatePath(`/projects/${projectId}`);
  revalidateProjects();
  return { success: true };
}

export async function completeProjectTaskAction(taskId: string, projectId: string) {
  const ctx = await requireAuthContext();
  await assertProjectOwned(ctx.userId, projectId);

  await updateProjectTask(taskId, { status: "COMPLETED" });
  revalidatePath(`/projects/${projectId}`);
  return { success: true };
}

export async function generateProjectReportAction(
  projectId: string,
  reportType: ProjectReportType,
  format: "csv" | "text" | "json" = "csv"
) {
  const ctx = await requireAuthContext();
  await assertProjectOwned(ctx.userId, projectId);

  const result = await generatePlannerReport(projectId, reportType, format);
  if ("error" in result) return { error: result.error };
  return { success: true, content: result.content };
}

export async function dismissEccNotificationAction(id: string) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);

  const { dismissNotification } = await import("@/lib/services/ecc");
  await dismissNotification(ctx.userId, id);
  revalidatePath("/");
  revalidatePath("/notifications");
  return { success: true };
}

export async function snoozeEccNotificationAction(id: string, hours: number) {
  const ctx = await requireAuthContext();
  await assertNotificationOwned(ctx.userId, id);

  const { snoozeNotification } = await import("@/lib/services/ecc");
  const until = new Date(Date.now() + hours * 60 * 60 * 1000);
  await snoozeNotification(ctx.userId, id, until);
  revalidatePath("/");
  revalidatePath("/notifications");
  return { success: true };
}

export async function resolveEccDecisionAction(
  id: string,
  status: "APPROVED" | "REJECTED" | "DEFERRED"
) {
  const ctx = await requireAuthContext();

  const { resolveDecision } = await import("@/lib/services/ecc");
  await resolveDecision(id, status);
  revalidatePath("/");
  revalidatePath("/ecc/decisions");
  return { success: true };
}

export async function saveEccWidgetLayoutAction(layout: string) {
  const ctx = await requireAuthContext();

  const { saveWidgetLayout } = await import("@/lib/services/ecc");
  const widgets = JSON.parse(layout);
  await saveWidgetLayout(widgets);
  revalidatePath("/");
  return { success: true };
}

export async function connectIntegrationAction(registryId: string) {
  const ctx = await requireAuthContext();

  const { connectIntegration } = await import("@/lib/services/connectors");
  await connectIntegration(registryId, ctx.userId);
  revalidatePath("/integrations");
  revalidatePath("/integrations/permissions");
  return { success: true };
}

export async function revokeIntegrationAction(connectorId: string) {
  const ctx = await requireAuthContext();
  await assertConnectorOwned(ctx.userId, connectorId);

  const { revokeIntegration } = await import("@/lib/services/connectors");
  await revokeIntegration(connectorId, ctx.userId);
  revalidatePath("/integrations");
  revalidatePath("/integrations/permissions");
  return { success: true };
}

export async function runConnectorSyncAction(connectorId: string) {
  const ctx = await requireAuthContext();
  await assertConnectorOwned(ctx.userId, connectorId);

  const { runConnectorSync } = await import("@/lib/services/connectors");
  const result = await runConnectorSync(connectorId, ctx.userId, "manual");
  revalidatePath("/integrations");
  revalidatePath(`/integrations/${connectorId}`);
  return { success: true, result };
}

export async function processFileImportAction(fileName: string, content: string) {
  const ctx = await requireAuthContext();

  if (fileName.length > SECURITY_LIMITS.maxImportFileNameLength) {
    return { error: "File name too long" };
  }
  if (content.length > SECURITY_LIMITS.maxImportContentChars) {
    return { error: "Import content exceeds size limit" };
  }

  const { processFileImportJob } = await import("@/lib/services/connectors");
  try {
    const result = await processFileImportJob(fileName, content, ctx.userId);
    revalidatePath("/integrations");
    revalidatePath("/integrations/import");
    revalidatePath("/sources/review");
    return { success: true, ...result };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Import failed" };
  }
}

export async function scanRadarAction() {
  const ctx = await requireAuthContext();

  const { scanAllWatchlists } = await import("@/lib/services/radar");
  const result = await scanAllWatchlists();
  revalidatePath("/radar");
  revalidatePath("/radar/alerts");
  return { success: true, ...result };
}

export async function createWatchlistAction(data: {
  name: string;
  description?: string;
  category?: string;
}) {
  const ctx = await requireAuthContext();

  const { createWatchlist } = await import("@/lib/services/radar");
  await createWatchlist(data);
  revalidatePath("/radar");
  revalidatePath("/radar/watchlists");
  return { success: true };
}

export async function updateRadarSettingsAction(updates: {
  digestMode?: string;
  quietHoursMode?: string;
  quietStartHour?: number;
  quietEndHour?: number;
  minValueThreshold?: number;
  emergencyOnly?: boolean;
  verifiedOnly?: boolean;
}) {
  const ctx = await requireAuthContext();

  const { updateRadarSettings } = await import("@/lib/services/radar");
  await updateRadarSettings(updates as Parameters<typeof updateRadarSettings>[0]);
  revalidatePath("/radar");
  revalidatePath("/radar/settings");
  return { success: true };
}

export async function reverifyOpportunityAction(opportunityId: string) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, opportunityId);

  const { verifyOpportunity } = await import("@/lib/services/vee");
  await verifyOpportunity(opportunityId, ctx.userId);
  revalidatePath(`/opportunities/${opportunityId}`);
  revalidatePath("/verification");
  return { success: true };
}

export async function submitVerificationFeedbackAction(data: {
  opportunityId: string;
  feedbackType: string;
  description?: string;
  submittedUrl?: string;
}) {
  const ctx = await requireAuthContext();
  await assertOpportunityOwned(ctx.userId, data.opportunityId);

  const { submitVerificationFeedback } = await import("@/lib/services/vee");
  await submitVerificationFeedback({
    opportunityId: data.opportunityId,
    feedbackType: data.feedbackType as Parameters<typeof submitVerificationFeedback>[0]["feedbackType"],
    description: data.description,
    submittedUrl: data.submittedUrl,
  });
  revalidatePath(`/opportunities/${data.opportunityId}`);
  revalidatePath("/verification/feedback");
  return { success: true };
}
