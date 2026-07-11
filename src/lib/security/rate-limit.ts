import { SECURITY_LIMITS } from "./constants";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function prune(key: string, now: number) {
  const b = buckets.get(key);
  if (b && now >= b.resetAt) buckets.delete(key);
}

/** Sliding-window in-memory rate limiter (per-process; use Redis in multi-instance prod). */
export function checkRateLimit(
  key: string,
  maxAttempts = SECURITY_LIMITS.signInMaxAttempts,
  windowMs = SECURITY_LIMITS.signInWindowMs,
): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  prune(key, now);
  const existing = buckets.get(key);
  if (!existing) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }
  if (existing.count >= maxAttempts) {
    return { allowed: false, retryAfterMs: Math.max(0, existing.resetAt - now) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}
