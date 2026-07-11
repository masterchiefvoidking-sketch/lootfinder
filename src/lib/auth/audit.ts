import { prisma } from "@/lib/prisma";
import type { AuthorizationReasonCode } from "./authorization";
import { AuthorizationError } from "./authorization";

export type SecurityEventOutcome = "SUCCESS" | "DENIED" | "FAILED";

export type SecurityEventCategory =
  | "authentication"
  | "authorization"
  | "export"
  | "delete"
  | "connector"
  | "credential"
  | "financial"
  | "application"
  | "document"
  | "automation"
  | "approval"
  | "administrative";

/** @deprecated Use SecurityEventOutcome */
export type AuditOutcome = "success" | "denied";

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
];

const ALLOWED_METADATA_KEYS = new Set([
  "reasonCode",
  "category",
  "format",
  "count",
  "method",
  "status",
  "jobName",
  "email",
]);

function sanitizeMetadata(metadata?: Record<string, unknown>): Record<string, unknown> {
  if (!metadata) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    const lower = key.toLowerCase();
    if (BLOCKED_METADATA_KEYS.some((b) => lower.includes(b))) continue;
    if (!ALLOWED_METADATA_KEYS.has(key) && typeof value === "object") continue;
    out[key] = value;
  }
  return out;
}

function normalizeOutcome(outcome?: SecurityEventOutcome | AuditOutcome): string {
  if (!outcome) return "SUCCESS";
  const map: Record<string, string> = {
    success: "SUCCESS",
    denied: "DENIED",
    SUCCESS: "SUCCESS",
    DENIED: "DENIED",
    FAILED: "FAILED",
  };
  return map[outcome] ?? "SUCCESS";
}

export type SecurityEventInput = {
  actorUserId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  outcome?: SecurityEventOutcome | AuditOutcome;
  reasonCode?: AuthorizationReasonCode | string;
  category?: SecurityEventCategory;
  metadata?: Record<string, unknown>;
};

/** Canonical security audit entry point. */
export async function recordSecurityEvent(data: SecurityEventInput) {
  const metadata = sanitizeMetadata({
    ...data.metadata,
    ...(data.reasonCode ? { reasonCode: data.reasonCode } : {}),
    ...(data.category ? { category: data.category } : {}),
  });

  return prisma.securityAuditEvent.create({
    data: {
      userId: data.actorUserId ?? null,
      action: data.action,
      targetType: data.targetType ?? "",
      targetId: data.targetId ?? "",
      outcome: normalizeOutcome(data.outcome),
      metadata: JSON.stringify(metadata),
    },
  });
}

/** Backward-compatible alias. */
export async function recordSecurityAuditEvent(data: {
  userId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  outcome?: AuditOutcome | SecurityEventOutcome;
  metadata?: Record<string, unknown>;
}) {
  return recordSecurityEvent({
    actorUserId: data.userId,
    action: data.action,
    targetType: data.targetType,
    targetId: data.targetId,
    outcome: data.outcome,
    metadata: data.metadata,
  });
}

/**
 * High-risk mutations: audit write failure causes mutation failure.
 * Policy documented in docs/security/AUDIT_EVENT_CATALOG.md
 */
export async function recordSecurityEventRequired(data: SecurityEventInput) {
  try {
    return await recordSecurityEvent(data);
  } catch {
    throw new AuthorizationError("AUDIT_WRITE_FAILED", "Action could not be completed");
  }
}

export async function auditDeniedAccess(
  actorUserId: string | undefined,
  action: string,
  targetType: string,
  targetId: string,
  reasonCode: AuthorizationReasonCode,
) {
  try {
    await recordSecurityEvent({
      actorUserId,
      action,
      targetType,
      targetId,
      outcome: "DENIED",
      reasonCode,
      category: "authorization",
    });
  } catch {
    // Non-critical: denial audit failure must not mask the authorization error
  }
}

export async function auditSensitiveMutation(
  actorUserId: string,
  category: SecurityEventCategory,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>,
) {
  await recordSecurityEventRequired({
    actorUserId,
    action,
    targetType,
    targetId,
    outcome: "SUCCESS",
    category,
    metadata,
  });
}
