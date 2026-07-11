/** Global query and pagination limits — enforced at service boundaries. */

export const PERF_LIMITS = {
  version: "perf-v1",
  timeline: { default: 50, max: 100 },
  notifications: { default: 50, max: 100 },
  opportunities: { default: 24, max: 100 },
  discoveryCandidates: { default: 250, max: 500 },
  pipeline: { max: 500 },
  connectorExecutions: { default: 50, max: 100 },
  savedSearches: { max: 500 },
  connectorInstallations: { max: 100 },
  reportsSample: { max: 10_000 },
  stressScale: {
    opportunities: 100_000,
    timelineEvents: 1_000_000,
    notifications: 100_000,
    projects: 50_000,
    savedSearches: 10_000,
    connectorExecutions: 5_000,
  },
} as const;

export function clampLimit(value: number | undefined, fallback: number, max: number): number {
  if (value == null || Number.isNaN(value)) return fallback;
  return Math.min(Math.max(Math.floor(value), 1), max);
}

export function clampPageSize(value: number | undefined, max = PERF_LIMITS.opportunities.max): number {
  return clampLimit(value, PERF_LIMITS.opportunities.default, max);
}
