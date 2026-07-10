import type { MappingRuleDef } from "./types";

export const DEFAULT_MAPPING_RULES: MappingRuleDef[] = [
  { sourceField: "email.subject", targetType: "application_confirmation", targetField: "title" },
  { sourceField: "email.body", targetType: "application_confirmation", targetField: "status" },
  { sourceField: "calendar.title", targetType: "reminder", targetField: "title" },
  { sourceField: "calendar.start", targetType: "reminder", targetField: "dueAt" },
  { sourceField: "calendar.start", targetType: "project_milestone", targetField: "targetDate" },
  { sourceField: "receipt.amount", targetType: "financial_event", targetField: "amount" },
  { sourceField: "receipt.vendor", targetType: "financial_event", targetField: "description" },
  { sourceField: "transaction.amount", targetType: "financial_event", targetField: "amount" },
  { sourceField: "transaction.description", targetType: "financial_event", targetField: "description" },
  { sourceField: "file.name", targetType: "vault_document", targetField: "title" },
  { sourceField: "file.path", targetType: "vault_document", targetField: "filePath" },
  { sourceField: "grant.title", targetType: "opportunity", targetField: "title" },
  { sourceField: "grant.deadline", targetType: "opportunity", targetField: "deadline" },
  { sourceField: "listing.title", targetType: "marketplace_listing", targetField: "title" },
  { sourceField: "listing.price", targetType: "marketplace_listing", targetField: "price" },
];

export function applyMapping(
  data: Record<string, unknown>,
  rules: MappingRuleDef[],
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const rule of rules) {
    if (!rule.isActive && "isActive" in rule && rule.isActive === false) continue;
    const value = getNestedValue(data, rule.sourceField);
    if (value !== undefined) {
      result[rule.targetField] = transformValue(value, rule.transform);
    }
  }

  return result;
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function transformValue(value: unknown, transform?: string): unknown {
  if (!transform) return value;
  switch (transform) {
    case "lowercase":
      return String(value).toLowerCase();
    case "uppercase":
      return String(value).toUpperCase();
    case "number":
      return Number(value) || 0;
    case "date":
      return new Date(String(value)).toISOString();
    default:
      return value;
  }
}

export function getRulesForTargetType(
  rules: MappingRuleDef[],
  targetType: string,
): MappingRuleDef[] {
  return rules.filter((r) => r.targetType === targetType);
}

export const MAPPING_CHAIN_EXAMPLES = [
  { from: "Email", through: "Application Confirmation", to: "Opportunity Timeline" },
  { from: "Calendar Event", through: "Reminder", to: "Project Milestone" },
  { from: "Receipt", through: "Financial Event", to: "ROI Dashboard" },
  { from: "Grant Record", through: "Opportunity", to: "Pipeline" },
  { from: "File", through: "Vault Document", to: "Application Packet" },
];
