import type { OfflineMutation, OfflineMutationStatus } from "./types";

export const MAX_SYNC_ATTEMPTS = 5;
export const RETRY_BACKOFF_MS = [2000, 5000, 15000, 30000, 60000];

export function nextMutationStatus(
  current: OfflineMutationStatus,
  event: "enqueue" | "start" | "success" | "conflict" | "fail",
): OfflineMutationStatus {
  if (event === "enqueue") return "queued";
  if (event === "start") return "syncing";
  if (event === "success") return "synced";
  if (event === "conflict") return "conflict";
  return current === "conflict" ? "conflict" : "failed";
}

export function shouldRetryMutation(mutation: OfflineMutation): boolean {
  return mutation.status === "failed" && mutation.attempts < MAX_SYNC_ATTEMPTS;
}

export function retryDelayMs(attempts: number): number {
  return RETRY_BACKOFF_MS[Math.min(attempts, RETRY_BACKOFF_MS.length - 1)] ?? 60000;
}

export function countPendingMutations(mutations: OfflineMutation[]): {
  pending: number;
  conflict: number;
  failed: number;
} {
  let pending = 0;
  let conflict = 0;
  let failed = 0;
  for (const m of mutations) {
    if (m.status === "queued" || m.status === "syncing") pending++;
    else if (m.status === "conflict") conflict++;
    else if (m.status === "failed") failed++;
  }
  return { pending, conflict, failed };
}

export function sortMutationsForSync(mutations: OfflineMutation[]): OfflineMutation[] {
  return [...mutations].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}
