import type { VaultApplicationStatus } from "./types";
import type { OpportunityCategory } from "@/generated/prisma/client";

export interface ChecklistItem {
  title: string;
  isRequired: boolean;
  sortOrder: number;
}

export interface DocRequirement {
  name: string;
  isRequired: boolean;
}

export interface FieldTemplate {
  fieldKey: string;
  label: string;
  isRequired: boolean;
  sortOrder: number;
}

const BASE_CHECKLIST: ChecklistItem[] = [
  { title: "Review eligibility requirements", isRequired: true, sortOrder: 1 },
  { title: "Gather required documents", isRequired: true, sortOrder: 2 },
  { title: "Complete all application fields", isRequired: true, sortOrder: 3 },
  { title: "Review before submission", isRequired: true, sortOrder: 4 },
  { title: "User approval confirmed", isRequired: true, sortOrder: 5 },
];

const BASE_FIELDS: FieldTemplate[] = [
  { fieldKey: "applicant_name", label: "Applicant Name", isRequired: true, sortOrder: 1 },
  { fieldKey: "business_description", label: "Business Description", isRequired: false, sortOrder: 2 },
  { fieldKey: "project_description", label: "Project Description", isRequired: true, sortOrder: 3 },
  { fieldKey: "use_of_funds", label: "Use of Funds", isRequired: true, sortOrder: 4 },
];

const CATEGORY_DOCS: Partial<Record<OpportunityCategory, DocRequirement[]>> = {
  GRANTS: [
    { name: "Business Registration", isRequired: true },
    { name: "Tax Documents", isRequired: true },
    { name: "Financial Statements", isRequired: true },
    { name: "Project Plan", isRequired: true },
  ],
  REBATES: [
    { name: "Quote", isRequired: true },
    { name: "Invoice", isRequired: false },
    { name: "Proof of Purchase", isRequired: true },
    { name: "Rebate Form", isRequired: true },
  ],
  LOANS: [
    { name: "Financial Statements", isRequired: true },
    { name: "Tax Documents", isRequired: true },
    { name: "Business Plan", isRequired: true },
    { name: "Bank Letter", isRequired: false },
  ],
  TAX_CREDITS: [
    { name: "Tax Documents", isRequired: true },
    { name: "Invoice", isRequired: true },
    { name: "Proof of Installation", isRequired: true },
  ],
  BUSINESS_FUNDING: [
    { name: "Business Registration", isRequired: true },
    { name: "EIN Confirmation", isRequired: true },
    { name: "Financial Statements", isRequired: true },
    { name: "Business Plan", isRequired: true },
  ],
};

const CATEGORY_FIELDS: Partial<Record<OpportunityCategory, FieldTemplate[]>> = {
  GRANTS: [
    { fieldKey: "impact_statement", label: "Impact Statement", isRequired: true, sortOrder: 10 },
    { fieldKey: "need_statement", label: "Need Statement", isRequired: true, sortOrder: 11 },
  ],
  LOANS: [
    { fieldKey: "revenue_summary", label: "Revenue Summary", isRequired: true, sortOrder: 10 },
    { fieldKey: "collateral_description", label: "Collateral Description", isRequired: false, sortOrder: 11 },
  ],
};

export function generateApplicationChecklist(category?: OpportunityCategory): ChecklistItem[] {
  const extra: ChecklistItem[] = [];
  if (category === "GRANTS") {
    extra.push({ title: "Verify grant eligibility", isRequired: true, sortOrder: 0 });
  }
  if (category === "REBATES") {
    extra.push({ title: "Confirm rebate program is active", isRequired: true, sortOrder: 0 });
  }
  return [...extra, ...BASE_CHECKLIST].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function generateDocumentRequirements(category?: OpportunityCategory): DocRequirement[] {
  if (!category || !CATEGORY_DOCS[category]) {
    return [
      { name: "Proof of Identity", isRequired: false },
      { name: "Supporting Documents", isRequired: false },
    ];
  }
  return CATEGORY_DOCS[category]!;
}

export function generateFieldTemplates(category?: OpportunityCategory): FieldTemplate[] {
  const extras = category ? CATEGORY_FIELDS[category] ?? [] : [];
  return [...BASE_FIELDS, ...extras].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function deriveApplicationStatus(data: {
  missingDocs: number;
  missingFields: number;
  userApproved: boolean;
  submitted: boolean;
  outcome?: string;
}): VaultApplicationStatus {
  if (data.submitted) {
    if (data.outcome === "approved") return "APPROVED";
    if (data.outcome === "denied") return "DENIED";
    return "WAITING";
  }
  if (data.missingDocs > 0) return "NEEDS_DOCUMENTS";
  if (data.missingFields > 0) return "DRAFT";
  if (!data.userApproved) return "NEEDS_REVIEW";
  return "READY_TO_SUBMIT";
}

export const VALID_STATUS_TRANSITIONS: Partial<Record<VaultApplicationStatus, VaultApplicationStatus[]>> = {
  DRAFT: ["NEEDS_DOCUMENTS", "NEEDS_REVIEW", "ARCHIVED"],
  NEEDS_DOCUMENTS: ["DRAFT", "NEEDS_REVIEW", "ARCHIVED"],
  NEEDS_REVIEW: ["READY_TO_SUBMIT", "DRAFT", "ARCHIVED"],
  READY_TO_SUBMIT: ["SUBMITTED", "NEEDS_REVIEW", "WITHDRAWN"],
  SUBMITTED: ["WAITING", "APPROVED", "DENIED", "WITHDRAWN"],
  WAITING: ["APPROVED", "DENIED", "EXPIRED"],
};

export function canTransitionStatus(from: VaultApplicationStatus, to: VaultApplicationStatus): boolean {
  const allowed = VALID_STATUS_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}
