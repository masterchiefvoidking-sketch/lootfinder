"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  processOpportunity,
  updateSavedLootStatus,
  upsertProfile,
  markAlertRead,
  importOpportunities,
} from "@/lib/services/opportunity";
import {
  opportunitySchema,
  profileSchema,
  savedLootStatusSchema,
  importOpportunitySchema,
} from "@/lib/validations";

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
  const parsed = savedLootStatusSchema.safeParse(status);
  if (!parsed.success) return { error: "Invalid status" };

  await updateSavedLootStatus(opportunityId, parsed.data);
  revalidatePath("/");
  revalidatePath(`/opportunities/${opportunityId}`);
  return { success: true };
}

export async function saveProfileAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const arrayFields = [
    "equipmentNeeds",
    "vehicleNeeds",
    "constructionInterests",
    "grantEligibilityTags",
  ] as const;

  const data: Record<string, unknown> = { ...raw };
  for (const field of arrayFields) {
    const value = formData.get(field);
    if (typeof value === "string" && value) {
      data[field] = value.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }

  const parsed = profileSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await upsertProfile(parsed.data);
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

  const results = await importOpportunities(parsed.data.opportunities);
  revalidatePath("/");
  return { success: true, count: results.length };
}
