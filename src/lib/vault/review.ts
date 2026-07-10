import type { ReviewResult } from "./types";
import { isSensitiveDocType } from "./smart-reuse";
import type { VaultDocumentType } from "./types";

export interface ReviewInput {
  fields: { label: string; isRequired: boolean; isComplete: boolean; value: string }[];
  documents: {
    requirementName: string;
    isRequired: boolean;
    isAttached: boolean;
    attachedDoc?: { title: string; expirationDate: Date | null; docType: VaultDocumentType };
  }[];
  userApproved: boolean;
  hasContract: boolean;
  eligibilityUncertain: boolean;
}

export function runReviewMode(input: ReviewInput): ReviewResult {
  const missingFields = input.fields
    .filter((f) => f.isRequired && !f.isComplete)
    .map((f) => f.label);

  const missingDocuments = input.documents
    .filter((d) => d.isRequired && !d.isAttached)
    .map((d) => d.requirementName);

  const expiredDocuments: string[] = [];
  const riskFlags: string[] = [];
  const contractWarnings: string[] = [];
  const eligibilityWarnings: string[] = [];

  for (const doc of input.documents) {
    if (doc.attachedDoc?.expirationDate) {
      if (doc.attachedDoc.expirationDate.getTime() < Date.now()) {
        expiredDocuments.push(`${doc.requirementName}: ${doc.attachedDoc.title} (expired)`);
      }
    }
    if (doc.attachedDoc && isSensitiveDocType(doc.attachedDoc.docType)) {
      riskFlags.push(`Sensitive document attached: ${doc.attachedDoc.title}`);
    }
  }

  if (input.hasContract) {
    contractWarnings.push("Contract terms require manual review before submission");
  }
  if (input.eligibilityUncertain) {
    eligibilityWarnings.push("Eligibility has not been fully verified");
  }

  const hasBlockers =
    missingFields.length > 0 ||
    missingDocuments.length > 0 ||
    expiredDocuments.length > 0;

  return {
    canProceed: !hasBlockers && input.userApproved,
    missingFields,
    missingDocuments,
    expiredDocuments,
    riskFlags,
    contractWarnings,
    eligibilityWarnings,
    requiresUserApproval: true,
  };
}

export function canSubmit(review: ReviewResult, userApproved: boolean): boolean {
  return (
    userApproved &&
    review.missingFields.length === 0 &&
    review.missingDocuments.length === 0 &&
    review.expiredDocuments.length === 0
  );
}
