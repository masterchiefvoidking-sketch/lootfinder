import { prisma } from "@/lib/prisma";

export type AuditOutcome = "success" | "denied";

export async function recordSecurityAuditEvent(data: {
  userId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  outcome?: AuditOutcome;
  metadata?: Record<string, unknown>;
}) {
  const safeMetadata = data.metadata
    ? JSON.stringify(
        Object.fromEntries(
          Object.entries(data.metadata).filter(
            ([key]) =>
              !["password", "token", "secret", "credential", "content", "raw"].some((b) =>
                key.toLowerCase().includes(b),
              ),
          ),
        ),
      )
    : "{}";

  return prisma.securityAuditEvent.create({
    data: {
      userId: data.userId ?? null,
      action: data.action,
      targetType: data.targetType ?? "",
      targetId: data.targetId ?? "",
      outcome: data.outcome ?? "success",
      metadata: safeMetadata,
    },
  });
}
