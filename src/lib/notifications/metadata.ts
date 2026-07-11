const BLOCKED_METADATA_KEYS = [
  "password",
  "token",
  "secret",
  "credential",
  "content",
  "raw",
  "ssn",
  "taxid",
  "bank",
  "accountnumber",
  "filecontents",
  "stack",
  "prisma",
];

export function sanitizeNotificationMetadata(
  metadata?: Record<string, unknown>,
): Record<string, unknown> {
  if (!metadata) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    const lower = key.toLowerCase();
    if (BLOCKED_METADATA_KEYS.some((b) => lower.includes(b))) continue;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out[key] = sanitizeNotificationMetadata(value as Record<string, unknown>);
    } else if (typeof value === "string" && value.length > 500) {
      out[key] = `${value.slice(0, 500)}…`;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function serializeMetadata(metadata?: Record<string, unknown>): string {
  return JSON.stringify(sanitizeNotificationMetadata(metadata));
}

export function parseMetadata(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}
