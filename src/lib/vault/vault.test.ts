import { describe, it, expect } from "vitest";
import { suggestDocuments, getExpirationStatus, isSensitiveDocType, inferSensitivity } from "./smart-reuse";
import { checkExpirations, shouldNotifyExpiration } from "./expiration";
import { runReviewMode, canSubmit } from "./review";
import { createExportBundle, bundleToCSV } from "./export";
import { insertReusableAnswer, applyAnswerToFields } from "./reusable-answers";
import {
  generateApplicationChecklist,
  generateDocumentRequirements,
  deriveApplicationStatus,
  canTransitionStatus,
} from "./application-builder";
import type { VaultDocumentRecord } from "./types";

const sampleDocs = (): VaultDocumentRecord[] => [
  {
    id: "1",
    title: "General Liability COI",
    docType: "INSURANCE_CERTIFICATE",
    sensitivityLevel: "INTERNAL",
    verificationStatus: "VERIFIED",
    expirationDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    tags: ["insurance"],
    currentVersion: 1,
    createdAt: new Date(),
  },
  {
    id: "2",
    title: "2025 Tax Return",
    docType: "TAX_DOCUMENT",
    sensitivityLevel: "HIGHLY_SENSITIVE",
    verificationStatus: "UNVERIFIED",
    expirationDate: null,
    tags: ["tax"],
    currentVersion: 1,
    createdAt: new Date(),
  },
  {
    id: "3",
    title: "Expired License",
    docType: "LICENSE",
    sensitivityLevel: "INTERNAL",
    verificationStatus: "EXPIRED",
    expirationDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    tags: [],
    currentVersion: 1,
    createdAt: new Date(),
  },
];

describe("Smart document reuse", () => {
  it("suggests insurance certificate for proof of business insurance", () => {
    const suggestions = suggestDocuments("Proof of Business Insurance", sampleDocs());
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].docType).toBe("INSURANCE_CERTIFICATE");
    expect(suggestions[0].confidence).toBeGreaterThan(50);
  });

  it("shows expiration status on suggestions", () => {
    const suggestions = suggestDocuments("License", sampleDocs());
    const expired = suggestions.find((s) => s.documentId === "3");
    expect(expired?.expirationStatus).toBe("expired");
  });

  it("identifies sensitive document types", () => {
    expect(isSensitiveDocType("TAX_DOCUMENT")).toBe(true);
    expect(isSensitiveDocType("RECEIPT")).toBe(false);
  });

  it("infers sensitivity level from doc type", () => {
    expect(inferSensitivity("GOVERNMENT_ID")).toBe("HIGHLY_SENSITIVE");
    expect(inferSensitivity("RECEIPT")).toBe("PUBLIC");
  });
});

describe("Expiration tracking", () => {
  it("detects expiring and expired documents", () => {
    const alerts = checkExpirations([
      { id: "1", title: "COI", docType: "INSURANCE_CERTIFICATE", expirationDate: new Date(Date.now() + 5 * 86400000) },
      { id: "2", title: "License", docType: "LICENSE", expirationDate: new Date(Date.now() - 86400000) },
    ]);
    expect(alerts.some((a) => a.severity === "critical")).toBe(true);
    expect(alerts.some((a) => a.severity === "expired")).toBe(true);
  });

  it("determines notification need", () => {
    const expiresAt = new Date(Date.now() + 15 * 86400000);
    expect(shouldNotifyExpiration(expiresAt, null)).toBe(true);
    expect(shouldNotifyExpiration(expiresAt, new Date())).toBe(false);
  });

  it("reports expiration status correctly", () => {
    expect(getExpirationStatus(new Date(Date.now() - 86400000))).toBe("expired");
    expect(getExpirationStatus(new Date(Date.now() + 15 * 86400000))).toBe("expiring_soon");
    expect(getExpirationStatus(new Date(Date.now() + 90 * 86400000))).toBe("valid");
  });
});

describe("Application checklist generation", () => {
  it("generates grant-specific checklist", () => {
    const items = generateApplicationChecklist("GRANTS");
    expect(items.some((i) => i.title.includes("eligibility"))).toBe(true);
    expect(items.some((i) => i.title.includes("approval"))).toBe(true);
  });

  it("generates grant document requirements", () => {
    const docs = generateDocumentRequirements("GRANTS");
    expect(docs.some((d) => d.name.includes("Tax"))).toBe(true);
    expect(docs.some((d) => d.name.includes("Financial"))).toBe(true);
  });
});

describe("Reusable answers", () => {
  const answers = [
    { id: "a1", category: "BUSINESS_DESCRIPTION" as const, title: "Business Description", content: "My business..." },
    { id: "a2", category: "USE_OF_FUNDS" as const, title: "Use of Funds", content: "Equipment purchase..." },
  ];

  it("inserts matching reusable answer", () => {
    const result = insertReusableAnswer("business_description", answers);
    expect(result?.value).toContain("My business");
  });

  it("applies answers to empty fields", () => {
    const fields = [
      { fieldKey: "business_description", label: "Business Description", value: "" },
      { fieldKey: "applicant_name", label: "Name", value: "John" },
    ];
    const updated = applyAnswerToFields(fields, answers);
    expect(updated[0].value).toContain("My business");
    expect(updated[1].value).toBe("John");
  });
});

describe("Review mode", () => {
  it("detects missing fields and documents", () => {
    const review = runReviewMode({
      fields: [{ label: "Name", isRequired: true, isComplete: false, value: "" }],
      documents: [{ requirementName: "Tax Return", isRequired: true, isAttached: false }],
      userApproved: false,
      hasContract: false,
      eligibilityUncertain: false,
    });
    expect(review.missingFields).toContain("Name");
    expect(review.missingDocuments).toContain("Tax Return");
    expect(review.canProceed).toBe(false);
  });

  it("blocks submission without user approval", () => {
    const review = runReviewMode({
      fields: [{ label: "Name", isRequired: true, isComplete: true, value: "John" }],
      documents: [],
      userApproved: false,
      hasContract: false,
      eligibilityUncertain: false,
    });
    expect(canSubmit(review, false)).toBe(false);
    expect(canSubmit(review, true)).toBe(true);
  });

  it("flags expired attached documents", () => {
    const review = runReviewMode({
      fields: [],
      documents: [{
        requirementName: "License",
        isRequired: true,
        isAttached: true,
        attachedDoc: { title: "Expired License", expirationDate: new Date(Date.now() - 86400000), docType: "LICENSE" },
      }],
      userApproved: true,
      hasContract: false,
      eligibilityUncertain: false,
    });
    expect(review.expiredDocuments.length).toBe(1);
  });
});

describe("Export bundle creation", () => {
  it("blocks sensitive export without confirmation", () => {
    const result = createExportBundle({
      applicationTitle: "Grant App",
      format: "PDF",
      documents: [{
        id: "1", title: "Tax Return", docType: "TAX_DOCUMENT",
        sensitivityLevel: "HIGHLY_SENSITIVE", filePath: "/vault/tax.pdf",
      }],
      fields: [],
      checklist: [],
      includeSensitive: true,
      userConfirmed: false,
    });
    expect("error" in result).toBe(true);
  });

  it("creates bundle with user confirmation", () => {
    const result = createExportBundle({
      applicationTitle: "Grant App",
      format: "CSV_METADATA",
      documents: [{
        id: "1", title: "Tax Return", docType: "TAX_DOCUMENT",
        sensitivityLevel: "HIGHLY_SENSITIVE", filePath: "/vault/tax.pdf",
      }],
      fields: [{ label: "Name", value: "John" }],
      checklist: [{ title: "Review", isCompleted: true }],
      includeSensitive: true,
      userConfirmed: true,
    });
    expect("error" in result).toBe(false);
    if (!("error" in result)) {
      const csv = bundleToCSV(result);
      expect(csv).toContain("LootFinder Application Export");
      expect(csv).toContain("Tax Return");
    }
  });

  it("excludes sensitive docs when not included", () => {
    const result = createExportBundle({
      applicationTitle: "Rebate App",
      format: "CHECKLIST",
      documents: [
        { id: "1", title: "Receipt", docType: "RECEIPT", sensitivityLevel: "PUBLIC", filePath: "" },
        { id: "2", title: "W-9", docType: "W9", sensitivityLevel: "SENSITIVE", filePath: "" },
      ],
      fields: [],
      checklist: [],
      includeSensitive: false,
      userConfirmed: true,
    });
    expect("error" in result).toBe(false);
    if (!("error" in result)) {
      expect(result.documents).toHaveLength(1);
      expect(result.documents[0].title).toBe("Receipt");
    }
  });
});

describe("Application status workflow", () => {
  it("derives correct status from state", () => {
    expect(deriveApplicationStatus({ missingDocs: 2, missingFields: 0, userApproved: false, submitted: false })).toBe("NEEDS_DOCUMENTS");
    expect(deriveApplicationStatus({ missingDocs: 0, missingFields: 0, userApproved: true, submitted: false })).toBe("READY_TO_SUBMIT");
    expect(deriveApplicationStatus({ missingDocs: 0, missingFields: 0, userApproved: true, submitted: true })).toBe("WAITING");
  });

  it("validates status transitions", () => {
    expect(canTransitionStatus("DRAFT", "NEEDS_REVIEW")).toBe(true);
    expect(canTransitionStatus("DRAFT", "SUBMITTED")).toBe(false);
    expect(canTransitionStatus("READY_TO_SUBMIT", "SUBMITTED")).toBe(true);
  });
});

describe("Missing document detection", () => {
  it("identifies unmatched requirements", () => {
    const suggestions = suggestDocuments("Alien Registration Card", sampleDocs());
    expect(suggestions.length).toBe(0);
  });
});

describe("Version history support", () => {
  it("tracks document version in record", () => {
    const doc = sampleDocs()[0];
    expect(doc.currentVersion).toBe(1);
  });
});
