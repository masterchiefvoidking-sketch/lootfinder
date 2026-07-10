import type { CollectionMethod } from "@/generated/prisma/client";
import { BLOCKED_AUTOMATION_ACTIONS, SAFE_AUTOMATION_ACTIONS } from "./types";
import type { AllowedCheckMethod } from "@/generated/prisma/client";
import { COLLECTION_TO_CHECK_METHOD } from "./types";

export interface SafetyCheckResult {
  allowed: boolean;
  blocked: boolean;
  reason: string;
}

export function isBlockedAction(action: string): boolean {
  const upper = action.toUpperCase();
  return BLOCKED_AUTOMATION_ACTIONS.some(
    (b) => upper.includes(b.replace(/_/g, "")) || upper === b || upper.includes(b)
  );
}

export function validateAutomationAction(action: string): SafetyCheckResult {
  if (isBlockedAction(action)) {
    return {
      allowed: false,
      blocked: true,
      reason: `Blocked: "${action}" violates automation safety rules. User must take final action.`,
    };
  }
  const safe = SAFE_AUTOMATION_ACTIONS.some((s) => action.toUpperCase().includes(s));
  return {
    allowed: true,
    blocked: false,
    reason: safe
      ? "Safe automation — prepares or reminds only"
      : "Allowed with user oversight",
  };
}

export function validateCheckMethod(
  collectionMethod: CollectionMethod
): SafetyCheckResult & { checkMethod: AllowedCheckMethod | null } {
  if (collectionMethod === "SCRAPING") {
    return {
      allowed: false,
      blocked: true,
      checkMethod: null,
      reason: "Scraping is not permitted. Use approved feeds, APIs, or manual import.",
    };
  }

  const checkMethod = COLLECTION_TO_CHECK_METHOD[collectionMethod] ?? null;
  if (!checkMethod) {
    return {
      allowed: false,
      blocked: true,
      checkMethod: null,
      reason: `Collection method "${collectionMethod}" has no safe automated check.`,
    };
  }

  return {
    allowed: true,
    blocked: false,
    checkMethod,
    reason: `Permitted check via ${checkMethod}`,
  };
}

export function requiresApproval(actionType: string): boolean {
  const needsApproval = [
    "APPLY",
    "SUBMIT_FORM",
    "CONTACT_LENDER",
    "SHARE_PII",
    "ACCEPT_LOAN",
    "PURCHASE",
    "BID",
    "SIGN_CONTRACT",
  ];
  return needsApproval.some((a) => actionType.toUpperCase().includes(a));
}

export function assertSafeAutomation(action: string): void {
  const check = validateAutomationAction(action);
  if (!check.allowed) {
    throw new Error(check.reason);
  }
}
