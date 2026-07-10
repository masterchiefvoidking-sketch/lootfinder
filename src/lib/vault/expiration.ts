import type { VaultDocumentType } from "./types";
import { EXPIRABLE_DOC_TYPES } from "./types";

export interface ExpirationAlert {
  documentId: string;
  title: string;
  docType: VaultDocumentType;
  expiresAt: Date;
  daysUntilExpiry: number;
  severity: "warning" | "critical" | "expired";
}

export function checkExpirations(
  documents: { id: string; title: string; docType: VaultDocumentType; expirationDate: Date | null }[],
  warningDays = 30
): ExpirationAlert[] {
  const now = Date.now();
  const alerts: ExpirationAlert[] = [];

  for (const doc of documents) {
    if (!doc.expirationDate) continue;
    if (!EXPIRABLE_DOC_TYPES.includes(doc.docType) && !doc.expirationDate) continue;

    const daysUntil = Math.ceil((doc.expirationDate.getTime() - now) / (1000 * 60 * 60 * 24));

    if (daysUntil < 0) {
      alerts.push({
        documentId: doc.id,
        title: doc.title,
        docType: doc.docType,
        expiresAt: doc.expirationDate,
        daysUntilExpiry: daysUntil,
        severity: "expired",
      });
    } else if (daysUntil <= 7) {
      alerts.push({
        documentId: doc.id,
        title: doc.title,
        docType: doc.docType,
        expiresAt: doc.expirationDate,
        daysUntilExpiry: daysUntil,
        severity: "critical",
      });
    } else if (daysUntil <= warningDays) {
      alerts.push({
        documentId: doc.id,
        title: doc.title,
        docType: doc.docType,
        expiresAt: doc.expirationDate,
        daysUntilExpiry: daysUntil,
        severity: "warning",
      });
    }
  }

  return alerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);
}

export function shouldNotifyExpiration(
  expiresAt: Date,
  lastNotifiedAt: Date | null,
  warningDays = 30
): boolean {
  const daysUntil = (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (daysUntil > warningDays || daysUntil < 0) return false;
  if (!lastNotifiedAt) return true;
  const daysSinceNotify = (Date.now() - lastNotifiedAt.getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceNotify >= 7;
}
