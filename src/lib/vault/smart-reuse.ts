import type { VaultDocumentType, SensitivityLevel } from "./types";
import { REQUIREMENT_TO_DOC_TYPE, SENSITIVE_DOC_TYPES } from "./types";
import type { DocumentSuggestion, VaultDocumentRecord } from "./types";

export function suggestDocuments(
  requirementName: string,
  vaultDocs: VaultDocumentRecord[]
): DocumentSuggestion[] {
  const key = requirementName.toLowerCase();
  const matchedTypes = new Set<VaultDocumentType>();

  for (const [pattern, types] of Object.entries(REQUIREMENT_TO_DOC_TYPE)) {
    if (key.includes(pattern)) types.forEach((t) => matchedTypes.add(t));
  }

  if (matchedTypes.size === 0) {
    for (const doc of vaultDocs) {
      if (key.includes(doc.title.toLowerCase()) || doc.title.toLowerCase().includes(key)) {
        matchedTypes.add(doc.docType);
      }
    }
  }

  const candidates = vaultDocs.filter(
    (d) => matchedTypes.has(d.docType) || key.includes(d.title.toLowerCase().split(" ")[0])
  );

  return candidates
    .map((doc) => {
      const expStatus = getExpirationStatus(doc.expirationDate);
      let confidence = matchedTypes.has(doc.docType) ? 85 : 60;
      if (expStatus === "expired") confidence -= 40;
      else if (expStatus === "expiring_soon") confidence -= 15;
      if (doc.verificationStatus === "VERIFIED") confidence += 10;

      return {
        documentId: doc.id,
        title: doc.title,
        docType: doc.docType,
        confidence: Math.max(0, Math.min(100, confidence)),
        expirationStatus: expStatus,
        expirationDate: doc.expirationDate,
        reason: matchedTypes.has(doc.docType)
          ? `Type match: ${doc.docType}`
          : `Title similarity`,
      };
    })
    .sort((a, b) => b.confidence - a.confidence);
}

export function getExpirationStatus(expirationDate: Date | null): DocumentSuggestion["expirationStatus"] {
  if (!expirationDate) return "none";
  const now = Date.now();
  const exp = expirationDate.getTime();
  if (exp < now) return "expired";
  const daysLeft = (exp - now) / (1000 * 60 * 60 * 24);
  if (daysLeft <= 30) return "expiring_soon";
  return "valid";
}

export function isSensitiveDocType(docType: VaultDocumentType): boolean {
  return SENSITIVE_DOC_TYPES.includes(docType);
}

export function inferSensitivity(docType: VaultDocumentType): SensitivityLevel {
  if (["GOVERNMENT_ID", "TAX_DOCUMENT", "BANK_LETTER", "FINANCIAL_STATEMENT"].includes(docType)) {
    return "HIGHLY_SENSITIVE";
  }
  if (SENSITIVE_DOC_TYPES.includes(docType)) return "SENSITIVE";
  if (["BUSINESS_PLAN", "GRANT_APPLICATION", "LOAN_DOCUMENT"].includes(docType)) return "INTERNAL";
  return "PUBLIC";
}
