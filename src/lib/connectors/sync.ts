import type { ImportRecordInput, SyncResult } from "./types";

export interface SyncOptions {
  incremental: boolean;
  dryRun: boolean;
  maxRecords?: number;
}

export interface DuplicateCheck {
  externalId: string;
  recordType: string;
  title: string;
}

export function detectDuplicate(
  record: DuplicateCheck,
  existing: DuplicateCheck[],
): boolean {
  return existing.some(
    (e) =>
      (e.externalId && e.externalId === record.externalId && e.recordType === record.recordType) ||
      (e.title.toLowerCase() === record.title.toLowerCase() && e.recordType === record.recordType),
  );
}

export function detectDuplicates(
  records: ImportRecordInput[],
  existing: DuplicateCheck[],
): { unique: ImportRecordInput[]; duplicates: ImportRecordInput[] } {
  const seen = new Set<string>();
  const unique: ImportRecordInput[] = [];
  const duplicates: ImportRecordInput[] = [];

  for (const record of records) {
    const key = `${record.recordType}:${record.externalId || record.title.toLowerCase()}`;
    if (seen.has(key) || detectDuplicate(record, existing)) {
      duplicates.push(record);
    } else {
      seen.add(key);
      unique.push(record);
    }
  }

  return { unique, duplicates };
}

export interface SyncConflict {
  externalId: string;
  recordType: string;
  localData: Record<string, unknown>;
  remoteData: Record<string, unknown>;
}

export function detectConflicts(
  local: ImportRecordInput[],
  remote: ImportRecordInput[],
): SyncConflict[] {
  const localMap = new Map(local.map((r) => [`${r.recordType}:${r.externalId}`, r]));
  const conflicts: SyncConflict[] = [];

  for (const remoteRecord of remote) {
    const key = `${remoteRecord.recordType}:${remoteRecord.externalId}`;
    const localRecord = localMap.get(key);
    if (localRecord && JSON.stringify(localRecord.rawData) !== JSON.stringify(remoteRecord.rawData)) {
      conflicts.push({
        externalId: remoteRecord.externalId,
        recordType: remoteRecord.recordType,
        localData: localRecord.rawData,
        remoteData: remoteRecord.rawData,
      });
    }
  }

  return conflicts;
}

export function buildSyncResult(
  found: number,
  imported: number,
  skipped: number,
  failed: number,
  duplicates: number,
  conflicts: number,
  startMs: number,
): SyncResult {
  return {
    recordsFound: found,
    recordsImported: imported,
    recordsSkipped: skipped,
    recordsFailed: failed,
    duplicates,
    conflicts,
    latencyMs: Date.now() - startMs,
  };
}

export function shouldRetry(error: string, attempt: number, maxAttempts = 3): boolean {
  if (attempt >= maxAttempts) return false;
  const retryable = ["timeout", "rate limit", "503", "502", "network", "ECONNRESET"];
  return retryable.some((r) => error.toLowerCase().includes(r));
}

export function nextRetryDelay(attempt: number): number {
  return Math.min(30000, 1000 * Math.pow(2, attempt));
}

export const SYNC_TYPE_LABELS: Record<string, string> = {
  manual: "Manual Sync",
  scheduled: "Scheduled Sync",
  incremental: "Incremental Sync",
  full: "Full Sync",
};
