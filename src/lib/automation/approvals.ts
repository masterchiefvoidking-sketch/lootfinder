import type { ApprovalType } from "@/generated/prisma/client";
import { requiresApproval } from "./safety";
import { APPROVAL_TYPE_LABELS } from "./types";

export function actionRequiresApproval(action: string): ApprovalType | null {
  const upper = action.toUpperCase();
  if (upper.includes("APPLY") && !upper.includes("AUTO")) return "APPLY";
  if (upper.includes("SUBMIT") && upper.includes("FORM")) return "SUBMIT_FORM";
  if (upper.includes("LENDER") || upper.includes("CONTACT")) return "CONTACT_LENDER";
  if (upper.includes("PII") || upper.includes("PERSONAL") || upper.includes("SENSITIVE")) return "SHARE_PII";
  if (upper.includes("LOAN") && upper.includes("ACCEPT")) return "ACCEPT_LOAN";
  if (upper.includes("PURCHASE") || upper.includes("BUY")) return "PURCHASE";
  if (upper.includes("BID")) return "BID";
  if (upper.includes("SIGN") || upper.includes("CONTRACT")) return "SIGN_CONTRACT";
  return requiresApproval(action) ? "APPLY" : null;
}

export function buildApprovalTitle(type: ApprovalType, opportunityTitle: string): string {
  return `${APPROVAL_TYPE_LABELS[type]}: ${opportunityTitle}`;
}

export function canAutomateWithoutApproval(action: string): boolean {
  return actionRequiresApproval(action) === null;
}
