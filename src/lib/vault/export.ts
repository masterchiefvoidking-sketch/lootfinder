import type { ExportBundleData, SensitivityLevel } from "./types";
import { isSensitiveDocType } from "./smart-reuse";
import type { VaultDocumentType, ExportBundleFormat } from "./types";
import { DOCUMENT_TYPE_LABELS } from "./types";

export interface BundleInput {
  applicationTitle: string;
  format: ExportBundleFormat;
  documents: {
    id: string;
    title: string;
    docType: VaultDocumentType;
    sensitivityLevel: SensitivityLevel;
    filePath: string;
  }[];
  fields: { label: string; value: string }[];
  checklist: { title: string; isCompleted: boolean }[];
  includeSensitive: boolean;
  userConfirmed: boolean;
}

export function createExportBundle(input: BundleInput): ExportBundleData | { error: string } {
  const sensitiveDocs = input.documents.filter(
    (d) => isSensitiveDocType(d.docType) || d.sensitivityLevel === "HIGHLY_SENSITIVE" || d.sensitivityLevel === "SENSITIVE"
  );

  if (sensitiveDocs.length > 0 && input.includeSensitive && !input.userConfirmed) {
    return {
      error: `Export blocked: ${sensitiveDocs.length} sensitive document(s) require explicit user confirmation`,
    };
  }

  const includedDocs = input.includeSensitive
    ? input.documents
    : input.documents.filter(
        (d) => !isSensitiveDocType(d.docType) && d.sensitivityLevel !== "HIGHLY_SENSITIVE" && d.sensitivityLevel !== "SENSITIVE"
      );

  const coverSheet = [
    `Application Packet: ${input.applicationTitle}`,
    `Generated: ${new Date().toISOString()}`,
    `Documents included: ${includedDocs.length}`,
    sensitiveDocs.length > 0 && input.includeSensitive
      ? `Sensitive documents: ${sensitiveDocs.length} (user confirmed)`
      : sensitiveDocs.length > 0
        ? `Sensitive documents excluded: ${sensitiveDocs.length}`
        : "",
    "",
    "IMPORTANT: This packet was prepared by LootFinder for your review.",
    "You must manually submit all applications. LootFinder does not submit on your behalf.",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    title: `${input.applicationTitle} - ${input.format}`,
    format: input.format,
    documents: includedDocs.map((d) => ({
      id: d.id,
      title: d.title,
      docType: DOCUMENT_TYPE_LABELS[d.docType],
      sensitivity: d.sensitivityLevel,
    })),
    checklist: input.checklist.map((c) => `${c.isCompleted ? "[x]" : "[ ]"} ${c.title}`),
    coverSheet,
    includesSensitive: sensitiveDocs.length > 0 && input.includeSensitive,
    userConfirmed: input.userConfirmed,
  };
}

export function bundleToCSV(data: ExportBundleData): string {
  const lines = [
    "LootFinder Application Export",
    `Title,${data.title}`,
    `Format,${data.format}`,
    `Includes Sensitive,${data.includesSensitive}`,
    `User Confirmed,${data.userConfirmed}`,
    "",
    "COVER SHEET",
    data.coverSheet,
    "",
    "DOCUMENTS",
    "ID,Title,Type,Sensitivity",
    ...data.documents.map((d) => `${d.id},"${d.title}",${d.docType},${d.sensitivity}`),
    "",
    "CHECKLIST",
    ...data.checklist,
  ];
  return lines.join("\n");
}

export function bundleToChecklistText(data: ExportBundleData): string {
  return [
    `Document Checklist - ${data.title}`,
    "",
    ...data.checklist,
    "",
    `Total documents: ${data.documents.length}`,
  ].join("\n");
}
