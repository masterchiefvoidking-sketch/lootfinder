import type { NotificationType } from "@/generated/prisma/client";
import type { NotificationInput, OpportunityForRules } from "./types";

export interface NotificationRecord {
  type: NotificationType;
  opportunityId?: string;
  createdAt: Date;
}

export function shouldSuppressNotification(
  input: NotificationInput,
  recent: NotificationRecord[],
  cooldownMinutes: number,
  suppressDuplicates: boolean
): { suppress: boolean; reason: string } {
  const cutoff = new Date(Date.now() - cooldownMinutes * 60 * 1000);

  if (suppressDuplicates && input.opportunityId) {
    const dupe = recent.find(
      (n) =>
        n.opportunityId === input.opportunityId &&
        n.type === input.type &&
        n.createdAt >= cutoff
    );
    if (dupe) {
      return { suppress: true, reason: "Duplicate notification within cooldown period" };
    }
  }

  const burst = recent.filter((n) => n.createdAt >= cutoff).length;
  if (burst >= 10) {
    return { suppress: true, reason: "Notification rate limit — too many in short period" };
  }

  return { suppress: false, reason: "Notification allowed" };
}

export function buildNotificationForOpportunity(
  opp: OpportunityForRules,
  type: NotificationType
): NotificationInput {
  switch (type) {
    case "LEGENDARY_LOOT":
      return {
        type,
        title: "Legendary Loot Found!",
        message: `"${opp.title}" scored ${opp.totalScore}/100 — worth immediate review.`,
        opportunityId: opp.id,
      };
    case "HIGH_VALUE_FOUND":
      return {
        type,
        title: "High-Value Opportunity",
        message: `"${opp.title}" — estimated ${opp.estimatedValue.toLocaleString()} value, score ${opp.totalScore}.`,
        opportunityId: opp.id,
      };
    case "DEADLINE_SOON":
      return {
        type,
        title: "Deadline Approaching",
        message: `"${opp.title}" deadline is coming up soon.`,
        opportunityId: opp.id,
      };
    case "RISK_DISCOVERED":
      return {
        type,
        title: "Risk Flag Discovered",
        message: `"${opp.title}" has elevated risk (${opp.riskLevel}). Review before proceeding.`,
        opportunityId: opp.id,
      };
    case "SCORE_IMPROVED":
      return {
        type,
        title: "Score Improved",
        message: `"${opp.title}" score increased.`,
        opportunityId: opp.id,
      };
    case "SCORE_DROPPED":
      return {
        type,
        title: "Score Dropped",
        message: `"${opp.title}" score decreased — review changes.`,
        opportunityId: opp.id,
      };
    case "DUPLICATE_FOUND":
      return {
        type,
        title: "Possible Duplicate",
        message: `A duplicate of "${opp.title}" may exist.`,
        opportunityId: opp.id,
      };
    case "FOLLOW_UP_DUE":
      return {
        type,
        title: "Follow-Up Due",
        message: `Time to follow up on "${opp.title}".`,
        opportunityId: opp.id,
      };
    default:
      return {
        type,
        title: "Automation Alert",
        message: opp.title,
        opportunityId: opp.id,
      };
  }
}
