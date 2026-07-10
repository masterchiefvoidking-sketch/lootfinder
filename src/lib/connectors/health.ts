import type { HealthMetrics } from "./types";

export function computeHealthScore(metrics: Omit<HealthMetrics, "healthScore">): number {
  let score = 100;

  if (metrics.authFailures > 0) score -= Math.min(30, metrics.authFailures * 10);
  if (metrics.expiredTokens > 0) score -= 20;
  if (metrics.apiErrors > 0) score -= Math.min(25, metrics.apiErrors * 5);
  if (metrics.importFailures > 0) score -= Math.min(20, metrics.importFailures * 5);
  if (metrics.uptimePercent < 99) score -= Math.round((99 - metrics.uptimePercent) * 2);
  if (metrics.dataFreshnessHours > 24) score -= Math.min(15, Math.floor(metrics.dataFreshnessHours / 24) * 5);
  if (metrics.syncLatencyMs > 5000) score -= 10;

  return Math.max(0, Math.min(100, score));
}

export function healthStatusFromScore(score: number): string {
  if (score >= 90) return "healthy";
  if (score >= 70) return "degraded";
  if (score >= 40) return "unhealthy";
  return "critical";
}

export function buildHealthMetrics(input: {
  authFailures?: number;
  expiredTokens?: number;
  apiErrors?: number;
  importFailures?: number;
  uptimePercent?: number;
  syncLatencyMs?: number;
  dataFreshnessHours?: number;
  lastSyncAt?: Date | null;
}): HealthMetrics {
  const dataFreshnessHours = input.dataFreshnessHours ??
    (input.lastSyncAt
      ? (Date.now() - input.lastSyncAt.getTime()) / (1000 * 60 * 60)
      : 999);

  const partial = {
    status: "healthy",
    uptimePercent: input.uptimePercent ?? 100,
    authFailures: input.authFailures ?? 0,
    expiredTokens: input.expiredTokens ?? 0,
    apiErrors: input.apiErrors ?? 0,
    importFailures: input.importFailures ?? 0,
    syncLatencyMs: input.syncLatencyMs ?? 0,
    dataFreshnessHours,
  };

  const healthScore = computeHealthScore(partial);
  return {
    ...partial,
    healthScore,
    status: healthStatusFromScore(healthScore),
  };
}

export function isTokenExpired(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() < Date.now();
}

export function tokenExpiresWithin(expiresAt: Date | null | undefined, hours: number): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() < Date.now() + hours * 60 * 60 * 1000;
}
