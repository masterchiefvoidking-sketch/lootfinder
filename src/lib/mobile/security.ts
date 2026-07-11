/** Mobile offline security helpers — complement server auth; not a replacement. */

export function isSensitiveField(key: string): boolean {
  return /password|token|ssn|account|routing|card/i.test(key);
}

export function redactOfflinePayload<T extends Record<string, unknown>>(payload: T): T {
  const out = { ...payload };
  for (const key of Object.keys(out)) {
    if (isSensitiveField(key)) out[key as keyof T] = "[redacted]" as T[keyof T];
  }
  return out;
}

export function offlineCacheKey(userId: string, namespace: string): string {
  return `lootfinder:${userId}:${namespace}:v1`;
}

export function shouldClearCacheOnLogout(): boolean {
  return true;
}
