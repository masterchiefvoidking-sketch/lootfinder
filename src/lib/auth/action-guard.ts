import { requireAuthContext, requireUser } from "./session";
import type { AuthContext, AuthenticatedPrincipal } from "./types";
import { recordSecurityAuditEvent } from "./audit";

export async function withAuthenticatedAction<T>(
  handler: (user: AuthenticatedPrincipal) => Promise<T>,
): Promise<T> {
  const user = await requireUser();
  return handler(user);
}

export async function withAuthContext<T>(handler: (ctx: AuthContext) => Promise<T>): Promise<T> {
  const ctx = await requireAuthContext();
  return handler(ctx);
}

export async function auditMutation(
  userId: string,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>,
) {
  await recordSecurityAuditEvent({
    userId,
    action,
    targetType,
    targetId,
    outcome: "success",
    metadata,
  });
}
