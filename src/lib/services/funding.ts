import { prisma } from "@/lib/prisma";
import type {
  ProjectType,
  ProjectPriority,
  FundingSourceType,
  FundingValueStatus,
  ScenarioType,
  RoadmapStepStatus,
} from "@/generated/prisma/client";
import {
  buildFundingStack,
  checkAllCompatibilities,
  calculateGapAnalysis,
  buildProjectTimeline,
  analyzeRisks,
  buildScenario,
  compareScenarios,
  DEFAULT_SCENARIOS,
  generateRoadmap,
  generateDocumentChecklist,
  buildReportData,
  toCSV,
  toSummaryText,
  type FundingSourceInput,
  type GapAnalysis,
  type FundingStackResult,
} from "@/lib/funding";
import { requireProfileScope, whereProfileOwned } from "@/lib/auth/profile-scope";
import { assertProjectOwned } from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { parseJsonArray } from "@/lib/utils";

export async function createProject(data: {
  name: string;
  projectType: ProjectType;
  description?: string;
  estimatedBudget: number;
  location?: string;
  isBusiness?: boolean;
  industry?: string;
  timeline?: string;
  currentFunding?: number;
  targetCompletionDate?: Date;
  priority?: ProjectPriority;
  profileId?: string;
}) {
  const { userId, profileId } = await requireProfileScope(data.profileId);
  const project = await prisma.project.create({
    data: {
      userId,
      profileId,
      name: data.name,
      projectType: data.projectType,
      description: data.description ?? "",
      estimatedBudget: data.estimatedBudget,
      location: data.location ?? "",
      isBusiness: data.isBusiness ?? false,
      industry: data.industry ?? "",
      timeline: data.timeline ?? "",
      currentFunding: data.currentFunding ?? 0,
      targetCompletionDate: data.targetCompletionDate,
      priority: data.priority ?? "MEDIUM",
    },
  });

  await prisma.projectBudget.create({
    data: {
      projectId: project.id,
      totalBudget: data.estimatedBudget,
      remainingGap: data.estimatedBudget,
    },
  });

  const roadmap = generateRoadmap([]);
  for (const step of roadmap) {
    await prisma.fundingRoadmap.create({
      data: { projectId: project.id, ...step },
    });
  }

  const docs = generateDocumentChecklist([], data.projectType);
  for (const doc of docs) {
    await prisma.projectDocument.create({
      data: { projectId: project.id, docType: doc.docType, title: doc.title, isRequired: doc.isRequired },
    });
  }

  return project;
}

export async function addFundingSource(data: {
  projectId: string;
  sourceType: FundingSourceType;
  name: string;
  amount: number;
  valueStatus?: FundingValueStatus;
  opportunityId?: string;
  applicationDeadline?: Date;
  expectedPaymentDate?: Date;
  reviewPeriodDays?: number;
  cannotCombineWith?: FundingSourceType[];
  notes?: string;
}) {
  const source = await prisma.fundingSource.create({
    data: {
      projectId: data.projectId,
      opportunityId: data.opportunityId,
      sourceType: data.sourceType,
      name: data.name,
      amount: data.amount,
      valueStatus: data.valueStatus ?? "ESTIMATED",
      applicationDeadline: data.applicationDeadline,
      expectedPaymentDate: data.expectedPaymentDate,
      reviewPeriodDays: data.reviewPeriodDays,
      cannotCombineWith: JSON.stringify(data.cannotCombineWith ?? []),
      notes: data.notes ?? "",
    },
  });

  await rebuildProjectStack(data.projectId);
  return source;
}

export async function linkOpportunityToProject(projectId: string, opportunityId: string) {
  const opp = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: { source: true },
  });
  if (!opp) return null;

  const sourceType = mapOpportunityToFundingType(opp.category);
  return addFundingSource({
    projectId,
    opportunityId,
    sourceType,
    name: opp.title,
    amount: opp.estimatedValue,
    valueStatus: "ESTIMATED",
    applicationDeadline: opp.deadline ?? undefined,
    notes: opp.summary,
  });
}

function mapOpportunityToFundingType(category: string): FundingSourceType {
  const map: Record<string, FundingSourceType> = {
    GRANTS: "GRANT",
    LOANS: "LOW_INTEREST_LOAN",
    REBATES: "REBATE",
    TAX_CREDITS: "TAX_CREDIT",
    BUSINESS_FUNDING: "BUSINESS_PROGRAM",
    LOCAL_PROGRAMS: "GRANT",
    DISCOUNTS: "MANUFACTURER_INCENTIVE",
  };
  return map[category] ?? "OTHER";
}

function toSourceInput(s: {
  id: string;
  sourceType: FundingSourceType;
  name: string;
  amount: number;
  valueStatus: FundingValueStatus;
  cannotCombineWith: string;
  applicationDeadline?: Date | null;
  expectedPaymentDate?: Date | null;
  reviewPeriodDays?: number | null;
}): FundingSourceInput {
  return {
    id: s.id,
    sourceType: s.sourceType,
    name: s.name,
    amount: s.amount,
    valueStatus: s.valueStatus,
    cannotCombineWith: parseJsonArray(s.cannotCombineWith) as FundingSourceType[],
    applicationDeadline: s.applicationDeadline,
    expectedPaymentDate: s.expectedPaymentDate,
    reviewPeriodDays: s.reviewPeriodDays,
  };
}

export async function rebuildProjectStack(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { fundingSources: { where: { isActive: true } } },
  });
  if (!project) return null;

  const sources = project.fundingSources.map(toSourceInput);
  const stackResult = buildFundingStack(project.estimatedBudget, sources);

  const compatChecks = checkAllCompatibilities(
    project.fundingSources.map((s) => ({
      id: s.id,
      sourceType: s.sourceType,
      name: s.name,
      cannotCombineWith: parseJsonArray(s.cannotCombineWith) as FundingSourceType[],
    }))
  );

  for (const check of compatChecks) {
    await prisma.compatibilityCheck.upsert({
      where: {
        projectId_sourceAId_sourceBId: {
          projectId,
          sourceAId: check.sourceAId,
          sourceBId: check.sourceBId,
        },
      },
      create: {
        projectId,
        sourceAId: check.sourceAId,
        sourceBId: check.sourceBId,
        result: check.result,
        reason: check.reason,
        evidence: check.evidence,
      },
      update: { result: check.result, reason: check.reason, evidence: check.evidence },
    });
  }

  await prisma.fundingStackItem.deleteMany({
    where: { stack: { projectId } },
  });

  let stack = await prisma.fundingStack.findFirst({ where: { projectId, isRecommended: true } });
  if (!stack) {
    stack = await prisma.fundingStack.create({
      data: {
        projectId,
        name: "Recommended Stack",
        equipmentCost: project.estimatedBudget,
        estimatedOutOfPocket: stackResult.estimatedOutOfPocket,
        isRecommended: true,
        confidenceScore: stackResult.confidenceScore,
      },
    });
  } else {
    await prisma.fundingStack.update({
      where: { id: stack.id },
      data: {
        equipmentCost: project.estimatedBudget,
        estimatedOutOfPocket: stackResult.estimatedOutOfPocket,
        confidenceScore: stackResult.confidenceScore,
      },
    });
  }

  for (const item of stackResult.items) {
    await prisma.fundingStackItem.create({
      data: {
        stackId: stack.id,
        fundingSourceId: item.sourceId,
        sortOrder: item.sortOrder,
        amount: item.amount,
        compatibility: item.compatibility,
        compatibilityNote: item.compatibilityNote,
      },
    });
  }

  const gap = calculateGapAnalysis({
    projectBudget: project.estimatedBudget,
    sources: sources.map((s) => ({ amount: s.amount, valueStatus: s.valueStatus })),
    loanAmount: stackResult.estimatedOutOfPocket,
  });

  const version = (await prisma.projectBudget.count({ where: { projectId } })) + 1;
  await prisma.projectBudget.create({
    data: {
      projectId,
      totalBudget: gap.projectBudget,
      confirmedFunding: gap.confirmedFunding,
      potentialFunding: gap.potentialFunding,
      remainingGap: gap.remainingGap,
      version,
    },
  });

  await prisma.budgetSnapshot.create({
    data: {
      projectId,
      totalBudget: gap.projectBudget,
      confirmedFunding: gap.confirmedFunding,
      potentialFunding: gap.potentialFunding,
      remainingGap: gap.remainingGap,
      estimatedOutOfPocket: stackResult.estimatedOutOfPocket,
      version,
      snapshotData: JSON.stringify({ stack: stackResult, gap }),
    },
  });

  const risk = analyzeRisks({
    sources: project.fundingSources.map((s) => ({
      name: s.name,
      sourceType: s.sourceType,
      valueStatus: s.valueStatus,
      applicationDeadline: s.applicationDeadline,
    })),
    documents: await prisma.projectDocument.findMany({ where: { projectId } }),
    remainingGap: gap.remainingGap,
    hasIncompatiblePair: compatChecks.some((c) => c.result === "CANNOT_COMBINE"),
    compatibilityUnknowns: compatChecks.filter((c) => c.result === "UNKNOWN").length,
  });

  await prisma.project.update({
    where: { id: projectId },
    data: { confidenceScore: risk.confidenceScore },
  });

  return { stack: stackResult, gap, compatChecks, risks: risk.risks };
}

export async function getProjectDetail(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      fundingSources: { where: { isActive: true }, include: { opportunity: true } },
      stacks: { include: { items: { include: { fundingSource: true }, orderBy: { sortOrder: "asc" } } } },
      compatibilityChecks: true,
      scenarios: { where: { isActive: true } },
      documents: { orderBy: { docType: "asc" } },
      roadmaps: { orderBy: { stepOrder: "asc" } },
      budgets: { orderBy: { version: "desc" }, take: 1 },
      snapshots: { orderBy: { version: "desc" }, take: 5 },
    },
  });
  if (!project) return null;

  const latestBudget = project.budgets[0];
  const recommendedStack = project.stacks.find((s) => s.isRecommended);

  const timeline = buildProjectTimeline(
    project.fundingSources.map((s) => ({
      name: s.name,
      applicationDeadline: s.applicationDeadline,
      expectedPaymentDate: s.expectedPaymentDate,
      reviewPeriodDays: s.reviewPeriodDays,
      valueStatus: s.valueStatus,
    })),
    project.targetCompletionDate
  );

  const gap: GapAnalysis = latestBudget
    ? {
        projectBudget: latestBudget.totalBudget,
        confirmedFunding: latestBudget.confirmedFunding,
        potentialFunding: latestBudget.potentialFunding,
        remainingGap: latestBudget.remainingGap,
        estimatedMonthlyFinancing: calculateGapAnalysis({
          projectBudget: latestBudget.totalBudget,
          sources: project.fundingSources.map((s) => ({ amount: s.amount, valueStatus: s.valueStatus })),
          loanAmount: latestBudget.remainingGap,
        }).estimatedMonthlyFinancing,
        estimatedCashNeeded: latestBudget.totalBudget - latestBudget.confirmedFunding,
        labels: {
          projectBudget: "confirmed",
          confirmedFunding: "confirmed",
          potentialFunding: "estimated",
          remainingGap: "projection",
          estimatedMonthlyFinancing: "projection",
          estimatedCashNeeded: "projection",
        },
      }
    : calculateGapAnalysis({
        projectBudget: project.estimatedBudget,
        sources: project.fundingSources.map((s) => ({ amount: s.amount, valueStatus: s.valueStatus })),
      });

  const risks = analyzeRisks({
    sources: project.fundingSources.map((s) => ({
      name: s.name,
      sourceType: s.sourceType,
      valueStatus: s.valueStatus,
      applicationDeadline: s.applicationDeadline,
    })),
    documents: project.documents,
    remainingGap: gap.remainingGap,
    hasIncompatiblePair: project.compatibilityChecks.some((c) => c.result === "CANNOT_COMBINE"),
    compatibilityUnknowns: project.compatibilityChecks.filter((c) => c.result === "UNKNOWN").length,
  });

  return { project, gap, timeline, risks, recommendedStack };
}

export async function generateScenarios(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { fundingSources: { where: { isActive: true } } },
  });
  if (!project) return { scenarios: [], insights: [] };

  const sources = project.fundingSources.map(toSourceInput);
  const scenarios = DEFAULT_SCENARIOS.map((type) =>
    buildScenario(
      type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      type,
      project.estimatedBudget,
      sources
    )
  );

  await prisma.fundingScenario.deleteMany({ where: { projectId } });

  for (const s of scenarios) {
    await prisma.fundingScenario.create({
      data: {
        projectId,
        scenarioType: s.scenarioType,
        name: s.name,
        estimatedMonthlyCost: s.estimatedMonthlyCost,
        estimatedCashRequired: s.estimatedCashRequired,
        estimatedIncentives: s.estimatedIncentives,
        estimatedProjectCost: s.estimatedProjectCost,
        estimatedTimelineDays: s.estimatedTimelineDays,
        sourceIds: JSON.stringify(s.sourceIds),
      },
    });
  }

  return compareScenarios(scenarios);
}

export async function updateRoadmapStep(stepId: string, data: { status?: RoadmapStepStatus; title?: string; description?: string }) {
  return prisma.fundingRoadmap.update({
    where: { id: stepId },
    data,
  });
}

export async function toggleDocumentComplete(docId: string, isCompleted: boolean) {
  return prisma.projectDocument.update({
    where: { id: docId },
    data: { isCompleted },
  });
}

export async function getFundingProjects(profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.project.findMany({
    where: whereProfileOwned(pid),
    include: {
      fundingSources: { where: { isActive: true } },
      budgets: { orderBy: { version: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function generateFundingExport(projectId: string, format: "csv" | "summary" = "csv") {
  const { userId } = await requireProfileScope();
  await assertProjectOwned(userId, projectId);

  const detail = await getProjectDetail(projectId);
  if (!detail) return "";

  const scenarioResult = await generateScenarios(projectId);
  const sources = await prisma.fundingSource.findMany({ where: { projectId, isActive: true } });

  const stackResult: FundingStackResult = detail.recommendedStack
    ? {
        equipmentCost: detail.recommendedStack.equipmentCost,
        items: detail.recommendedStack.items.map((i) => ({
          sourceId: i.fundingSourceId,
          sourceType: i.fundingSource.sourceType,
          name: i.fundingSource.name,
          amount: i.amount,
          valueStatus: i.fundingSource.valueStatus,
          sortOrder: i.sortOrder,
          compatibility: i.compatibility,
          compatibilityNote: i.compatibilityNote,
        })),
        estimatedOutOfPocket: detail.recommendedStack.estimatedOutOfPocket,
        totalIncentives: detail.recommendedStack.items.reduce((s, i) => s + i.amount, 0),
        confidenceScore: detail.recommendedStack.confidenceScore,
        warnings: [],
      }
    : buildFundingStack(detail.project.estimatedBudget, sources.map(toSourceInput));

  const sourceMap = new Map(sources.map((s) => [s.id, s.name]));
  const report = buildReportData({
    generatedAt: new Date().toISOString(),
    projectName: detail.project.name,
    projectType: detail.project.projectType,
    gap: detail.gap,
    stack: stackResult,
    scenarios: scenarioResult.scenarios,
    compatibilityChecks: detail.project.compatibilityChecks.map((c) => ({
      sourceA: sourceMap.get(c.sourceAId) ?? c.sourceAId,
      sourceB: sourceMap.get(c.sourceBId) ?? c.sourceBId,
      result: c.result,
      reason: c.reason,
    })),
  });

  await auditSensitiveMutation(userId, "export", "funding.project.export", "Project", projectId, { format });

  return format === "summary" ? toSummaryText(report) : toCSV(report);
}

export async function seedFundingProjects() {
  const count = await prisma.project.count();
  if (count > 0) return;

  const project = await createProject({
    name: "Solar + HVAC Upgrade",
    projectType: "ENERGY_EFFICIENCY",
    description: "Install solar panels and replace aging HVAC system for energy savings",
    estimatedBudget: 35000,
    location: "Austin, TX",
    isBusiness: false,
    industry: "Residential",
    timeline: "6 months",
    currentFunding: 5000,
    targetCompletionDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
    priority: "HIGH",
  });

  await addFundingSource({
    projectId: project.id,
    sourceType: "REBATE",
    name: "Federal Solar Tax Credit (30%)",
    amount: 9000,
    valueStatus: "ESTIMATED",
    notes: "30% of solar installation cost — verify eligibility",
  });

  await addFundingSource({
    projectId: project.id,
    sourceType: "UTILITY_INCENTIVE",
    name: "Austin Energy HVAC Rebate",
    amount: 1500,
    valueStatus: "ESTIMATED",
    applicationDeadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
  });

  await addFundingSource({
    projectId: project.id,
    sourceType: "GRANT",
    name: "State Energy Efficiency Grant",
    amount: 5000,
    valueStatus: "ESTIMATED",
    applicationDeadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    reviewPeriodDays: 45,
  });

  await addFundingSource({
    projectId: project.id,
    sourceType: "LOW_INTEREST_LOAN",
    name: "Green Energy Loan",
    amount: 15000,
    valueStatus: "ESTIMATED",
  });

  await addFundingSource({
    projectId: project.id,
    sourceType: "OWNER_INVESTMENT",
    name: "Owner Investment",
    amount: 5000,
    valueStatus: "USER_ENTERED",
  });

  await rebuildProjectStack(project.id);
  await generateScenarios(project.id);

  const opps = await prisma.opportunity.findMany({
    // SECURITY_SCOPE: seed-bootstrap
    where: { userId: project.userId, category: { in: ["GRANTS", "REBATES", "TAX_CREDITS"] } },
    take: 2,
  });
  for (const opp of opps) {
    await linkOpportunityToProject(project.id, opp.id).catch(() => {});
  }
}
