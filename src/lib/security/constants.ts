/** Campaign 3 security limits — enforced server-side only. */
export const SECURITY_LIMITS = {
  version: "sec-v1",
  /** Max pasted import content (characters). */
  maxImportContentChars: 2 * 1024 * 1024,
  /** Max filename length for imports. */
  maxImportFileNameLength: 255,
  /** Sign-in attempts per identifier per window. */
  signInMaxAttempts: 10,
  signInWindowMs: 15 * 60 * 1000,
  /** Connector manual sync cooldown per user (ms). */
  connectorSyncCooldownMs: 30_000,
} as const;
