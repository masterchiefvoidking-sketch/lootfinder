import { prisma } from "@/lib/prisma";
import type {
  VaultDocumentType,
  SensitivityLevel,
  VaultApplicationStatus,
  ReusableAnswerCategory,
  ExportBundleFormat,
} from "@/generated/prisma/client";
import {
  suggestDocuments,
  checkExpirations,
  shouldNotifyExpiration,
  inferSensitivity,
  isSensitiveDocType,
  runReviewMode,
  canSubmit,
  createExportBundle,
  bundleToCSV,
  bundleToChecklistText,
  applyAnswerToFields,
  generateApplicationChecklist,
  generateDocumentRequirements,
  generateFieldTemplates,
  deriveApplicationStatus,
  DEFAULT_REUSABLE_ANSWERS,
  type VaultDocumentRecord,
} from "@/lib/vault";
import { getActiveProfile } from "./profile";
import { resolveUserId } from "@/lib/auth/scoping";
import { parseJsonArray } from "@/lib/utils";

async function getProfileId(profileId?: string | null): Promise<string | null> {
  const userId = await resolveUserId();
  if (profileId) {
    const profile = await prisma.userProfile.findFirst({ where: { id: profileId, userId } });
    return profile?.id ?? null;
  }
  const profile = await getActiveProfile(userId);
  return profile?.id ?? null;
}

export async function uploadDocument(data: {
  title: string;
  docType: VaultDocumentType;
  filePath?: string;
  source?: string;
  expirationDate?: Date;
  notes?: string;
  tags?: string[];
  projectId?: string;
  profileId?: string;
}) {
  const profileId = await getProfileId(data.profileId);
  const sensitivity = inferSensitivity(data.docType);

  const doc = await prisma.vaultDocument.create({
    data: {
      profileId,
      projectId: data.projectId,
      title: data.title,
      docType: data.docType,
      filePath: data.filePath ?? "",
      source: data.source ?? "user_upload",
      sensitivityLevel: sensitivity,
      expirationDate: data.expirationDate,
      notes: data.notes ?? "",
      tags: JSON.stringify(data.tags ?? []),
      encryptionImplemented: false,
    },
  });

  await prisma.documentVersion.create({
    data: {
      documentId: doc.id,
      version: 1,
      filePath: data.filePath ?? "",
      changeNotes: "Initial upload",
    },
  });

  if (data.tags) {
    for (const tag of data.tags) {
      await prisma.documentTag.create({ data: { documentId: doc.id, tag } });
    }
  }

  if (data.expirationDate) {
    await prisma.documentExpiration.create({
      data: { documentId: doc.id, expiresAt: data.expirationDate },
    });
  }

  return doc;
}

export async function addDocumentVersion(documentId: string, filePath: string, changeNotes?: string) {
  const doc = await prisma.vaultDocument.findUnique({ where: { id: documentId } });
  if (!doc) return null;

  const newVersion = doc.currentVersion + 1;
  await prisma.documentVersion.create({
    data: { documentId, version: newVersion, filePath, changeNotes: changeNotes ?? "" },
  });

  return prisma.vaultDocument.update({
    where: { id: documentId },
    data: { currentVersion: newVersion, filePath },
  });
}

export async function getVaultDocuments(profileId?: string) {
  const pid = await getProfileId(profileId);
  return prisma.vaultDocument.findMany({
    where: pid ? { profileId: pid } : {},
    include: { versions: { orderBy: { version: "desc" }, take: 3 }, documentTags: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getExpirationAlerts(profileId?: string) {
  const docs = await getVaultDocuments(profileId);
  return checkExpirations(
    docs.map((d) => ({
      id: d.id,
      title: d.title,
      docType: d.docType,
      expirationDate: d.expirationDate,
    }))
  );
}

export async function createVaultApplication(data: {
  opportunityId?: string;
  projectId?: string;
  title: string;
  deadline?: Date;
  submissionInstructions?: string;
  profileId?: string;
}) {
  const profileId = await getProfileId(data.profileId);

  let category: string | undefined;
  if (data.opportunityId) {
    const opp = await prisma.opportunity.findUnique({ where: { id: data.opportunityId } });
    category = opp?.category;
  }

  const app = await prisma.vaultApplication.create({
    data: {
      profileId,
      opportunityId: data.opportunityId,
      projectId: data.projectId,
      title: data.title,
      deadline: data.deadline,
      submissionInstructions: data.submissionInstructions ?? "",
      status: "DRAFT",
    },
  });

  const fields = generateFieldTemplates(category as Parameters<typeof generateFieldTemplates>[0]);
  for (const f of fields) {
    await prisma.applicationField.create({
      data: { applicationId: app.id, ...f },
    });
  }

  const docReqs = generateDocumentRequirements(category as Parameters<typeof generateDocumentRequirements>[0]);
  const vaultDocs = await getVaultDocuments(profileId ?? undefined);
  const vaultRecords: VaultDocumentRecord[] = vaultDocs.map((d) => ({
    id: d.id,
    title: d.title,
    docType: d.docType,
    sensitivityLevel: d.sensitivityLevel,
    verificationStatus: d.verificationStatus,
    expirationDate: d.expirationDate,
    tags: parseJsonArray(d.tags),
    currentVersion: d.currentVersion,
    createdAt: d.createdAt,
  }));

  for (const req of docReqs) {
    const suggestions = suggestDocuments(req.name, vaultRecords);
    await prisma.applicationDocument.create({
      data: {
        applicationId: app.id,
        requirementName: req.name,
        isRequired: req.isRequired,
        suggestedDocId: suggestions[0]?.documentId,
      },
    });
  }

  const checklist = generateApplicationChecklist(category as Parameters<typeof generateApplicationChecklist>[0]);
  for (const item of checklist) {
    await prisma.applicationChecklist.create({
      data: { applicationId: app.id, title: item.title, isRequired: item.isRequired, sortOrder: item.sortOrder },
    });
  }

  return app;
}

export async function getApplicationDetail(applicationId: string) {
  const app = await prisma.vaultApplication.findUnique({
    where: { id: applicationId },
    include: {
      opportunity: true,
      fields: { orderBy: { sortOrder: "asc" } },
      documents: { include: { document: true } },
      checklist: { orderBy: { sortOrder: "asc" } },
      evidenceLogs: { orderBy: { createdAt: "desc" } },
      exportBundles: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!app) return null;

  const vaultDocs = await getVaultDocuments(app.profileId ?? undefined);
  const vaultRecords: VaultDocumentRecord[] = vaultDocs.map((d) => ({
    id: d.id,
    title: d.title,
    docType: d.docType,
    sensitivityLevel: d.sensitivityLevel,
    verificationStatus: d.verificationStatus,
    expirationDate: d.expirationDate,
    tags: parseJsonArray(d.tags),
    currentVersion: d.currentVersion,
    createdAt: d.createdAt,
  }));

  const docSuggestions = app.documents.map((d) => ({
    requirement: d,
    suggestions: suggestDocuments(d.requirementName, vaultRecords),
  }));

  const review = runReviewMode({
    fields: app.fields.map((f) => ({
      label: f.label,
      isRequired: f.isRequired,
      isComplete: f.isComplete,
      value: f.value,
    })),
    documents: app.documents.map((d) => ({
      requirementName: d.requirementName,
      isRequired: d.isRequired,
      isAttached: d.isAttached,
      attachedDoc: d.document
        ? { title: d.document.title, expirationDate: d.document.expirationDate, docType: d.document.docType }
        : undefined,
    })),
    userApproved: app.userApproved,
    hasContract: app.documents.some((d) => d.requirementName.toLowerCase().includes("contract")),
    eligibilityUncertain: app.opportunity?.eligibility === "",
  });

  return { app, docSuggestions, review, canSubmit: canSubmit(review, app.userApproved) };
}

export async function attachDocumentToApplication(applicationDocId: string, documentId: string) {
  return prisma.applicationDocument.update({
    where: { id: applicationDocId },
    data: { documentId, isAttached: true },
  });
}

export async function updateApplicationField(fieldId: string, value: string) {
  return prisma.applicationField.update({
    where: { id: fieldId },
    data: { value, isComplete: value.trim().length > 0 },
  });
}

export async function applyReusableAnswers(applicationId: string) {
  const app = await prisma.vaultApplication.findUnique({
    where: { id: applicationId },
    include: { fields: true },
  });
  if (!app) return null;

  const answers = await prisma.reusableAnswer.findMany({
    where: { profileId: app.profileId ?? undefined, isActive: true },
  });

  const updated = applyAnswerToFields(
    app.fields.map((f) => ({ fieldKey: f.fieldKey, label: f.label, value: f.value })),
    answers.map((a) => ({ id: a.id, category: a.category, title: a.title, content: a.content }))
  );

  for (const field of app.fields) {
    const match = updated.find((u) => u.fieldKey === field.fieldKey);
    if (match && match.value && !field.value) {
      await prisma.applicationField.update({
        where: { id: field.id },
        data: { value: match.value, isComplete: true },
      });
      const answer = answers.find((a) => a.title === match.source);
      if (answer) {
        await prisma.reusableAnswer.update({
          where: { id: answer.id },
          data: { usageCount: answer.usageCount + 1 },
        });
      }
    }
  }

  return updated;
}

export async function setUserApproval(applicationId: string, approved: boolean) {
  const detail = await getApplicationDetail(applicationId);
  if (!detail) return null;

  const status = deriveApplicationStatus({
    missingDocs: detail.review.missingDocuments.length,
    missingFields: detail.review.missingFields.length,
    userApproved: approved,
    submitted: false,
  });

  return prisma.vaultApplication.update({
    where: { id: applicationId },
    data: { userApproved: approved, status: approved && status === "NEEDS_REVIEW" ? "READY_TO_SUBMIT" : status },
  });
}

export async function recordSubmission(applicationId: string, data: {
  submittedBy: string;
  confirmationNumber?: string;
  notes?: string;
}) {
  const app = await prisma.vaultApplication.update({
    where: { id: applicationId },
    data: {
      status: "SUBMITTED",
      submittedAt: new Date(),
      submittedBy: data.submittedBy,
      confirmationNumber: data.confirmationNumber ?? "",
    },
  });

  await prisma.evidenceLog.create({
    data: {
      applicationId,
      eventType: "SUBMITTED",
      submittedDate: new Date(),
      submittedBy: data.submittedBy,
      confirmationNumber: data.confirmationNumber ?? "",
      notes: data.notes ?? "",
    },
  });

  return app;
}

export async function createExportBundleForApplication(
  applicationId: string,
  format: ExportBundleFormat,
  includeSensitive: boolean,
  userConfirmed: boolean
) {
  const detail = await getApplicationDetail(applicationId);
  if (!detail) return { error: "Application not found" };

  const attachedDocs = detail.app.documents
    .filter((d) => d.document)
    .map((d) => d.document!);

  const bundle = createExportBundle({
    applicationTitle: detail.app.title,
    format,
    documents: attachedDocs.map((d) => ({
      id: d.id,
      title: d.title,
      docType: d.docType,
      sensitivityLevel: d.sensitivityLevel,
      filePath: d.filePath,
    })),
    fields: detail.app.fields.map((f) => ({ label: f.label, value: f.value })),
    checklist: detail.app.checklist.map((c) => ({ title: c.title, isCompleted: c.isCompleted })),
    includeSensitive,
    userConfirmed,
  });

  if ("error" in bundle) return bundle;

  const record = await prisma.exportBundle.create({
    data: {
      applicationId,
      format,
      title: bundle.title,
      includesSensitive: bundle.includesSensitive,
      userConfirmed,
      documentIds: JSON.stringify(bundle.documents.map((d) => d.id)),
      metadata: JSON.stringify({ coverSheet: bundle.coverSheet }),
    },
  });

  const content = format === "CSV_METADATA" ? bundleToCSV(bundle) : bundleToChecklistText(bundle);
  return { bundle, record, content };
}

export async function getVaultDashboard(profileId?: string) {
  const pid = await getProfileId(profileId);
  const [documents, applications, alerts, answers] = await Promise.all([
    getVaultDocuments(pid ?? undefined),
    prisma.vaultApplication.findMany({
      where: pid ? { profileId: pid } : {},
      include: { opportunity: true },
      orderBy: { updatedAt: "desc" },
    }),
    getExpirationAlerts(pid ?? undefined),
    prisma.reusableAnswer.findMany({ where: pid ? { profileId: pid, isActive: true } : { isActive: true } }),
  ]);

  return {
    documentCount: documents.length,
    applicationCount: applications.length,
    expirationAlerts: alerts,
    sensitiveCount: documents.filter((d) => isSensitiveDocType(d.docType)).length,
    applications,
    recentDocuments: documents.slice(0, 10),
    answerCount: answers.length,
  };
}

export async function seedReusableAnswersIfEmpty(profileId?: string) {
  const pid = await getProfileId(profileId);
  const count = await prisma.reusableAnswer.count({ where: pid ? { profileId: pid } : {} });
  if (count > 0) return;

  for (const a of DEFAULT_REUSABLE_ANSWERS) {
    await prisma.reusableAnswer.create({
      data: { profileId: pid, category: a.category, title: a.title, content: a.content },
    });
  }
}

export async function seedVaultData() {
  const docCount = await prisma.vaultDocument.count();
  if (docCount > 0) return;

  await seedReusableAnswersIfEmpty();

  const expDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  const expSoon = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  await uploadDocument({
    title: "General Liability COI",
    docType: "INSURANCE_CERTIFICATE",
    filePath: "/vault/demo/coi.pdf",
    expirationDate: expDate,
    tags: ["insurance", "business"],
  });

  await uploadDocument({
    title: "2025 Business Tax Return",
    docType: "TAX_DOCUMENT",
    filePath: "/vault/demo/tax2025.pdf",
    tags: ["tax", "business"],
  });

  await uploadDocument({
    title: "W-9 Form",
    docType: "W9",
    filePath: "/vault/demo/w9.pdf",
  });

  await uploadDocument({
    title: "HVAC Installation Quote",
    docType: "QUOTE",
    filePath: "/vault/demo/hvac-quote.pdf",
    expirationDate: expSoon,
    tags: ["hvac", "energy"],
  });

  await uploadDocument({
    title: "Business Registration - Texas",
    docType: "BUSINESS_REGISTRATION",
    filePath: "/vault/demo/registration.pdf",
  });

  const opp = await prisma.opportunity.findFirst({ where: { category: "GRANTS" } });
  if (opp) {
    await createVaultApplication({
      opportunityId: opp.id,
      title: `${opp.title} Application`,
      deadline: opp.deadline ?? undefined,
      submissionInstructions: opp.recommendedAction || "Submit via official portal. LootFinder does not submit on your behalf.",
    });
  }
}
