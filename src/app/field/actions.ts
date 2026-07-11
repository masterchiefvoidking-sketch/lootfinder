"use server";

import { revalidatePath } from "next/cache";
import { requireAuthContext } from "@/lib/auth";
import {
  getFieldDashboardForUser,
  syncFieldCaptureFromClient,
  resolveFieldSyncConflict,
  listPendingSyncConflicts,
} from "@/lib/mobile";
import type { SyncFieldCaptureInput } from "@/lib/mobile/sync-service";

export async function getFieldDashboardAction() {
  const ctx = await requireAuthContext();
  const dashboard = await getFieldDashboardForUser(ctx.userId, ctx.profileId);
  const conflicts = await listPendingSyncConflicts(ctx.userId);
  return { dashboard, conflicts };
}

export async function syncFieldCaptureAction(input: Omit<SyncFieldCaptureInput, "profileId">) {
  const ctx = await requireAuthContext();
  const result = await syncFieldCaptureFromClient(ctx.userId, {
    ...input,
    profileId: ctx.profileId,
  });
  revalidatePath("/field");
  revalidatePath("/business");
  return result;
}

export async function resolveSyncConflictAction(
  conflictId: string,
  choice: "KEEP_LOCAL" | "KEEP_SERVER" | "MERGE",
) {
  const ctx = await requireAuthContext();
  const result = await resolveFieldSyncConflict(ctx.userId, conflictId, choice);
  revalidatePath("/field");
  return result;
}

export async function getPendingConflictsAction() {
  const ctx = await requireAuthContext();
  return listPendingSyncConflicts(ctx.userId);
}
