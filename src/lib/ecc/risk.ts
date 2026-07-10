import type { RiskItem } from "./types";
import type { ExecutiveNotificationPriority } from "@/generated/prisma/client";

const SEVERITY_ORDER: Record<ExecutiveNotificationPriority, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
  INFORMATIONAL: 4,
};

export function rankRisks(items: RiskItem[]): RiskItem[] {
  return [...items].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );
}

export function countRisksBySeverity(items: RiskItem[]): Record<ExecutiveNotificationPriority, number> {
  const counts: Record<ExecutiveNotificationPriority, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFORMATIONAL: 0,
  };
  for (const item of items) counts[item.severity] += 1;
  return counts;
}
