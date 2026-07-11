import { recordSecurityEventRequired } from "./audit";
import type { SecurityEventCategory } from "./audit";

export type { SecurityEventCategory, SecurityEventOutcome } from "./audit";
export {
  recordSecurityEvent,
  recordSecurityAuditEvent,
  recordSecurityEventRequired,
  auditDeniedAccess,
  auditSensitiveMutation,
} from "./audit";

export async function auditMutation(
  userId: string,
  action: string,
  targetType: string,
  targetId: string,
  category: SecurityEventCategory = "administrative",
  metadata?: Record<string, unknown>,
) {
  await recordSecurityEventRequired({
    actorUserId: userId,
    action,
    targetType,
    targetId,
    outcome: "SUCCESS",
    category,
    metadata,
  });
}
