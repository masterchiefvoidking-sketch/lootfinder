import type { RoadmapStep } from "./types";
import type { FundingSourceType, ProjectDocumentType } from "./types";
import { DEFAULT_DOCUMENT_CHECKLIST, GRANT_DOCUMENTS, ENERGY_DOCUMENTS, DOCUMENT_TYPE_LABELS } from "./types";

export const DEFAULT_ROADMAP: Omit<RoadmapStep, "status">[] = [
  { stepOrder: 1, title: "Request Quotes", description: "Gather vendor quotes and cost estimates for the project" },
  { stepOrder: 2, title: "Check Eligibility", description: "Verify eligibility for each potential funding source" },
  { stepOrder: 3, title: "Submit Grant Applications", description: "Apply for grants before purchase when required" },
  { stepOrder: 4, title: "Apply for Incentives", description: "Submit rebate and incentive applications" },
  { stepOrder: 5, title: "Finalize Financing", description: "Secure loans or financing if needed" },
  { stepOrder: 6, title: "Purchase / Begin Project", description: "Execute purchase or begin work" },
  { stepOrder: 7, title: "Submit Post-Purchase Rebates", description: "File rebate claims with receipts and documentation" },
  { stepOrder: 8, title: "Track Payments", description: "Monitor funding disbursements and confirm amounts" },
];

export function generateRoadmap(
  sourceTypes: FundingSourceType[],
  customSteps?: Partial<RoadmapStep>[]
): RoadmapStep[] {
  const hasGrant = sourceTypes.some((t) => ["GRANT", "SCHOLARSHIP", "FORGIVABLE_LOAN"].includes(t));
  const hasRebate = sourceTypes.some((t) => ["REBATE", "TAX_CREDIT", "UTILITY_INCENTIVE", "MANUFACTURER_INCENTIVE"].includes(t));
  const hasLoan = sourceTypes.some((t) => ["LOW_INTEREST_LOAN", "TRADITIONAL_FINANCING"].includes(t));

  let steps = [...DEFAULT_ROADMAP];

  if (!hasGrant) {
    steps = steps.filter((s) => !s.title.includes("Grant"));
  }
  if (!hasRebate) {
    steps = steps.filter((s) => !s.title.includes("Rebate") && !s.title.includes("Incentive"));
  }
  if (!hasLoan) {
    steps = steps.filter((s) => !s.title.includes("Financing"));
  }

  const result: RoadmapStep[] = steps.map((s) => ({
    ...s,
    status: "PENDING",
  }));

  if (customSteps) {
    for (const custom of customSteps) {
      if (custom.stepOrder != null) {
        const idx = result.findIndex((s) => s.stepOrder === custom.stepOrder);
        if (idx >= 0) result[idx] = { ...result[idx], ...custom };
        else result.push({ stepOrder: custom.stepOrder, title: custom.title ?? "Custom Step", description: custom.description ?? "", status: custom.status ?? "PENDING" });
      }
    }
  }

  return result.sort((a, b) => a.stepOrder - b.stepOrder);
}

export function generateDocumentChecklist(
  sourceTypes: FundingSourceType[],
  projectType?: string
): { docType: ProjectDocumentType; title: string; isRequired: boolean }[] {
  const docs = new Set<ProjectDocumentType>(DEFAULT_DOCUMENT_CHECKLIST);

  if (sourceTypes.some((t) => ["GRANT", "FORGIVABLE_LOAN", "BUSINESS_PROGRAM", "SCHOLARSHIP"].includes(t))) {
    GRANT_DOCUMENTS.forEach((d) => docs.add(d));
  }
  if (sourceTypes.some((t) => ["REBATE", "TAX_CREDIT", "UTILITY_INCENTIVE"].includes(t)) ||
      ["SOLAR", "HVAC", "ENERGY_EFFICIENCY", "INSULATION", "WINDOWS", "ROOF"].includes(projectType ?? "")) {
    ENERGY_DOCUMENTS.forEach((d) => docs.add(d));
  }
  if (sourceTypes.some((t) => ["LOW_INTEREST_LOAN", "TRADITIONAL_FINANCING"].includes(t))) {
    docs.add("FINANCIAL_STATEMENTS");
    docs.add("TAX_DOCUMENTS");
  }

  return [...docs].map((docType) => ({
    docType,
    title: DOCUMENT_TYPE_LABELS[docType],
    isRequired: true,
  }));
}
