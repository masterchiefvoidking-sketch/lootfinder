"use server";

import { revalidatePath } from "next/cache";
import { requireAuthContext } from "@/lib/auth";
import { createFieldCapture, createBundle, createVendor, addVendorPromotion } from "@/lib/business";
import type { FieldCaptureType, BundleItemRole, VendorType } from "@/generated/prisma/client";
import { z } from "zod";

const fieldCaptureSchema = z.object({
  captureType: z.enum([
    "REBATE_FLYER",
    "EQUIPMENT_LISTING",
    "SUPPLIER_PROMOTION",
    "BID_NOTICE",
    "VOICE_NOTE",
    "RECEIPT",
    "PHOTO",
    "OTHER",
  ]),
  title: z.string().min(2),
  notes: z.string().optional(),
  createOpportunity: z.coerce.boolean().optional(),
});

const vendorSchema = z.object({
  name: z.string().min(2),
  vendorType: z.string().optional(),
  website: z.string().optional(),
  isPreferred: z.coerce.boolean().optional(),
  reliabilityEvidence: z.string().optional(),
});

const bundleSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  projectId: z.string().optional(),
  playbookSlug: z.string().optional(),
});

export async function createFieldCaptureAction(formData: FormData) {
  const ctx = await requireAuthContext();
  const parsed = fieldCaptureSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await createFieldCapture(ctx.userId, {
    ...parsed.data,
    profileId: ctx.profileId,
    createOpportunity: parsed.data.createOpportunity ?? true,
  });

  revalidatePath("/business");
  revalidatePath("/pipeline");
  return { success: true, captureId: result.capture.id, opportunityId: result.opportunityId };
}

export async function createVendorAction(formData: FormData) {
  const ctx = await requireAuthContext();
  const parsed = vendorSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const vendor = await createVendor(ctx.userId, {
    ...parsed.data,
    vendorType: (parsed.data.vendorType as VendorType) ?? "OTHER",
    profileId: ctx.profileId,
  });

  revalidatePath("/business");
  return { success: true, vendorId: vendor.id };
}

export async function createBundleAction(formData: FormData) {
  const ctx = await requireAuthContext();
  const parsed = bundleSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const bundle = await createBundle(ctx.userId, {
    ...parsed.data,
    profileId: ctx.profileId,
    items: [],
  });

  revalidatePath("/business");
  revalidatePath("/projects");
  return { success: true, bundleId: bundle.id };
}

export async function addPromotionAction(formData: FormData) {
  const ctx = await requireAuthContext();
  const title = formData.get("title");
  if (typeof title !== "string" || title.length < 2) return { error: "Title required" };

  const promotion = await addVendorPromotion(ctx.userId, {
    vendorId: formData.get("vendorId")?.toString() || undefined,
    title,
    description: formData.get("description")?.toString() ?? "",
    valueEstimate: Number(formData.get("valueEstimate") ?? 0),
    evidenceUrl: formData.get("evidenceUrl")?.toString() ?? "",
  });

  revalidatePath("/business");
  return { success: true, promotionId: promotion.id };
}
