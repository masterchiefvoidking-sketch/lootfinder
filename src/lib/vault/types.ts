import type {
  VaultDocumentType,
  SensitivityLevel,
  DocumentVerificationStatus,
  VaultApplicationStatus,
  ReusableAnswerCategory,
  ExportBundleFormat,
} from "@/generated/prisma/client";

export type {
  VaultDocumentType,
  SensitivityLevel,
  DocumentVerificationStatus,
  VaultApplicationStatus,
  ReusableAnswerCategory,
  ExportBundleFormat,
};

export interface VaultDocumentRecord {
  id: string;
  title: string;
  docType: VaultDocumentType;
  sensitivityLevel: SensitivityLevel;
  verificationStatus: DocumentVerificationStatus;
  expirationDate: Date | null;
  tags: string[];
  currentVersion: number;
  createdAt: Date;
}

export interface DocumentSuggestion {
  documentId: string;
  title: string;
  docType: VaultDocumentType;
  confidence: number;
  expirationStatus: "valid" | "expiring_soon" | "expired" | "none";
  expirationDate: Date | null;
  reason: string;
}

export interface ReviewResult {
  canProceed: boolean;
  missingFields: string[];
  missingDocuments: string[];
  expiredDocuments: string[];
  riskFlags: string[];
  contractWarnings: string[];
  eligibilityWarnings: string[];
  requiresUserApproval: boolean;
}

export interface ExportBundleData {
  title: string;
  format: ExportBundleFormat;
  documents: { id: string; title: string; docType: string; sensitivity: SensitivityLevel }[];
  checklist: string[];
  coverSheet: string;
  includesSensitive: boolean;
  userConfirmed: boolean;
}

export const CORE_RULE =
  "LootFinder helps prepare and organize applications but never submits forms, signs agreements, shares sensitive information, or accepts terms without explicit user approval.";

export const SENSITIVE_DOC_TYPES: VaultDocumentType[] = [
  "TAX_DOCUMENT",
  "BANK_LETTER",
  "GOVERNMENT_ID",
  "FINANCIAL_STATEMENT",
  "LOAN_DOCUMENT",
  "PAY_STUB",
  "W9",
];

export const EXPIRABLE_DOC_TYPES: VaultDocumentType[] = [
  "INSURANCE_CERTIFICATE",
  "LICENSE",
  "PERMIT",
  "BANK_LETTER",
  "QUOTE",
];

export const DOCUMENT_TYPE_LABELS: Record<VaultDocumentType, string> = {
  BUSINESS_REGISTRATION: "Business Registration",
  EIN_CONFIRMATION: "EIN Confirmation",
  W9: "W-9",
  TAX_DOCUMENT: "Tax Document",
  INSURANCE_CERTIFICATE: "Insurance Certificate",
  BANK_LETTER: "Bank Letter",
  PAY_STUB: "Pay Stub",
  PROOF_OF_ADDRESS: "Proof of Address",
  UTILITY_BILL: "Utility Bill",
  QUOTE: "Quote",
  INVOICE: "Invoice",
  RECEIPT: "Receipt",
  PHOTO: "Photo",
  PROJECT_PLAN: "Project Plan",
  BUSINESS_PLAN: "Business Plan",
  LICENSE: "License",
  PERMIT: "Permit",
  LOAN_DOCUMENT: "Loan Document",
  GRANT_APPLICATION: "Grant Application",
  REBATE_FORM: "Rebate Form",
  AUCTION_PAPERWORK: "Auction Paperwork",
  CONTRACT: "Contract",
  GOVERNMENT_ID: "Government ID",
  FINANCIAL_STATEMENT: "Financial Statement",
  OTHER: "Other",
};

export const SENSITIVITY_LABELS: Record<SensitivityLevel, string> = {
  PUBLIC: "Public",
  INTERNAL: "Internal",
  SENSITIVE: "Sensitive",
  HIGHLY_SENSITIVE: "Highly Sensitive",
};

export const APPLICATION_STATUS_LABELS: Record<VaultApplicationStatus, string> = {
  DRAFT: "Draft",
  NEEDS_DOCUMENTS: "Needs Documents",
  NEEDS_REVIEW: "Needs Review",
  READY_TO_SUBMIT: "Ready to Submit",
  SUBMITTED: "Submitted",
  WAITING: "Waiting",
  APPROVED: "Approved",
  DENIED: "Denied",
  WITHDRAWN: "Withdrawn",
  EXPIRED: "Expired",
  ARCHIVED: "Archived",
};

export const ANSWER_CATEGORY_LABELS: Record<ReusableAnswerCategory, string> = {
  BUSINESS_DESCRIPTION: "Business Description",
  MISSION_STATEMENT: "Mission Statement",
  PROJECT_DESCRIPTION: "Project Description",
  USE_OF_FUNDS: "Use of Funds",
  OWNER_BIO: "Owner Bio",
  REVENUE_SUMMARY: "Revenue Summary",
  SERVICE_AREA: "Service Area",
  CUSTOMER_BASE: "Customer Base",
  IMPACT_STATEMENT: "Impact Statement",
  NEED_STATEMENT: "Need Statement",
  CUSTOM: "Custom",
};

export const REQUIREMENT_TO_DOC_TYPE: Record<string, VaultDocumentType[]> = {
  "proof of insurance": ["INSURANCE_CERTIFICATE"],
  "business insurance": ["INSURANCE_CERTIFICATE"],
  "general liability": ["INSURANCE_CERTIFICATE"],
  "w-9": ["W9"],
  "w9": ["W9"],
  "tax return": ["TAX_DOCUMENT"],
  "tax document": ["TAX_DOCUMENT"],
  "ein": ["EIN_CONFIRMATION"],
  "business registration": ["BUSINESS_REGISTRATION"],
  "bank letter": ["BANK_LETTER"],
  "proof of address": ["PROOF_OF_ADDRESS", "UTILITY_BILL"],
  "utility bill": ["UTILITY_BILL"],
  "quote": ["QUOTE"],
  "invoice": ["INVOICE"],
  "receipt": ["RECEIPT"],
  "project plan": ["PROJECT_PLAN"],
  "business plan": ["BUSINESS_PLAN"],
  "license": ["LICENSE"],
  "permit": ["PERMIT"],
  "financial statement": ["FINANCIAL_STATEMENT"],
  "pay stub": ["PAY_STUB"],
  "contract": ["CONTRACT"],
  "grant application": ["GRANT_APPLICATION"],
  "rebate form": ["REBATE_FORM"],
};
