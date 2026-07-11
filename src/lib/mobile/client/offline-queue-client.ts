import type { OfflineMutation } from "../types";
import { STORES, idbGetAll, idbPut, idbDelete } from "./offline-store";
import { nextMutationStatus } from "../offline-queue";

export async function enqueueMutation(
  mutation: OfflineMutation,
): Promise<OfflineMutation> {
  const item = { ...mutation, status: nextMutationStatus(mutation.status, "enqueue") };
  await idbPut(STORES.mutations, item);
  return item;
}

export async function listQueuedMutations(): Promise<OfflineMutation[]> {
  return idbGetAll<OfflineMutation>(STORES.mutations);
}

export async function updateMutation(mutation: OfflineMutation): Promise<void> {
  await idbPut(STORES.mutations, mutation);
}

export async function removeMutation(id: string): Promise<void> {
  await idbDelete(STORES.mutations, id);
}
