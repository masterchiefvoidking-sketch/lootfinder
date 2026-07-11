import { prisma } from "@/lib/prisma";
import type {
  ProjectType,
  ProjectStatus,
  ProjectPriority,
  ProjectTaskStatus,
  ProjectTaskPriority,
  ProjectOpportunityLinkStatus,
  ProjectRiskSeverity,
  ProjectMilestoneType,
  BudgetLineCategory,
  ProjectReportType,
  ProjectActivityType,
} from "@/generated/prisma/client";
import {
  calculateBudgetSummary,
  defaultBudgetLines,
  calculateProgress,
  estimatedFinancialImpact,
  buildProjectTimeline,
  upcomingDeadlines,
  defaultMilestones,
  milestoneDatesFromTarget,
  analyzeProjectRisks,
  generateReport,
  reportToCSV,
  reportToText,
  sortTasks,
  outstandingTaskCount,
  defaultTasksForProjectType,
  canTransitionOpportunityLink,
  contributedValueForStatus,
  PROJECT_TYPE_LABELS,
  type BudgetLineInput,
  type ProgressMetrics,
  type BudgetSummary,
} from "@/lib/planner";
import { createProject, linkOpportunityToProject, getProjectDetail } from "./funding";
import { getActiveProfile } from "./profile";
import { resolveUserId } from "@/lib/auth/scoping";

async function getProfileId(profileId?: string | null): Promise<string | null> {
  const userId = await resolveUserId();
  if (profileId) {
    const profile = await prisma.userProfile.findFirst({ where: { id: profileId, userId } });
    return profile?.id ?? null;
  }
  const profile = await getActiveProfile(userId);
  return profile?.id ?? null;
}

async function logActivity(
  projectId: string,
  activityType: ProjectActivityType,
  title: string,
  description = "",
  metadata: Record<string, unknown> = {}
) {
  await prisma.projectActivity.create({
    data: {
      projectId,
      activityType,
      title,
      description,
      metadata: JSON.stringify(metadata),
    },
  });
}

const projectInclude = {
  budgets: { orderBy: { version: "desc" as const }, take: 1 },
  budgetLines: true,
  fundingSources: { where: { isActive: true }, include: { opportunity: true } },
  documents: true,
  tasks: { orderBy: { sortOrder: "asc" as const } },
  milestones: { orderBy: { sortOrder: "asc" as const } },
  risks: { orderBy: { createdAt: "desc" as const } },
  projectOpportunities: { include: { opportunity: { include: { score: true } } } },
  purchases: { include: { listing: true } },
  vaultDocuments: true,
  activities: { orderBy: { createdAt: "desc" as const }, take: 20 },
  roadmaps: { orderBy: { stepOrder: "asc" as const } },
};

export async function createPlannerProject(data: {
  name: string;
  projectType: ProjectType;
  description?: string;
  estimatedBudget: number;
  location?: string;
  isBusiness?: boolean;
  industry?: string;
  targetCompletionDate?: Date;
  priority?: ProjectPriority;
  projectNotes?: string;
  estimatedROI?: number;
  profileId?: string;
}) {
  const project = await createProject({
    name: data.name,
    projectType: data.projectType,
    description: data.description,
    estimatedBudget: data.estimatedBudget,
    location: data.location,
    isBusiness: data.isBusiness,
    industry: data.industry,
    targetCompletionDate: data.targetCompletionDate,
    priority: data.priority,
    profileId: data.profileId,
  });

  await prisma.project.update({
    where: { id: project.id },
    data: {
      projectNotes: data.projectNotes ?? "",
      estimatedROI: data.estimatedROI ?? 0,
      status: "PLANNING",
    },
  });

  const lines = defaultBudgetLines(data.estimatedBudget);
  for (const line of lines) {
    await prisma.projectBudgetLine.create({
      data: { projectId: project.id, ...line },
    });
  }

  const milestoneDefs = defaultMilestones(data.projectType, data.targetCompletionDate);
  const dated = milestoneDatesFromTarget(milestoneDefs, new Date());
  for (const [idx, m] of dated.entries()) {
    await prisma.projectMilestone.create({
      data: {
        projectId: project.id,
        title: m.title,
        milestoneType: m.milestoneType,
        targetDate: m.targetDate,
        sortOrder: idx,
      },
    });
  }

  const taskDefs = defaultTasksForProjectType(data.projectType);
  for (const [idx, t] of taskDefs.entries()) {
    await prisma.projectTask.create({
      data: {
        projectId: project.id,
        title: t.title,
        priority: t.priority,
        sortOrder: idx,
      },
    });
  }

  await logActivity(project.id, "CREATED", `Project "${data.name}" created`, PROJECT_TYPE_LABELS[data.projectType]);
  return project;
}

export async function getPlannerProjects(profileId?: string | null) {
  const pid = await getProfileId(profileId);
  const projects = await prisma.project.findMany({
    where: pid ? { profileId: pid } : {},
    include: {
      budgets: { orderBy: { version: "desc" }, take: 1 },
      tasks: true,
      projectOpportunities: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  return projects.map((p) => {
    const tasks = p.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
    }));
    const budgetLines: BudgetLineInput[] = [];
    const progress = calculateProgress({
      budget: calculateBudgetSummary(budgetLines),
      estimatedBudget: p.estimatedBudget,
      confirmedFunding: p.budgets[0]?.confirmedFunding ?? 0,
      potentialFunding: p.budgets[0]?.potentialFunding ?? 0,
      tasks,
      documentsTotal: 0,
      documentsCompleted: 0,
      timeline: [],
      opportunities: p.projectOpportunities,
    });
    return { ...p, health: progress.overallHealth, healthLabel: progress.healthLabel };
  });
}

export async function getProjectPlannerDetail(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: projectInclude,
  });
  if (!project) return null;

  const budgetLines: BudgetLineInput[] = project.budgetLines.map((l) => ({
    category: l.category,
    title: l.title,
    estimatedAmount: l.estimatedAmount,
    confirmedAmount: l.confirmedAmount,
    notes: l.notes,
  }));
  const budget = calculateBudgetSummary(budgetLines);

  const fundingDetail = await getProjectDetail(projectId);
  const gap = fundingDetail?.gap ?? {
    projectBudget: project.estimatedBudget,
    confirmedFunding: 0,
    potentialFunding: 0,
    remainingGap: project.estimatedBudget,
    estimatedMonthlyFinancing: 0,
    estimatedCashNeeded: project.estimatedBudget,
    labels: {},
  };

  const tasks = project.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
  }));

  const timelineSources = [
    ...project.milestones.map((m) => ({
      id: m.id,
      title: m.title,
      date: m.targetDate,
      type: m.milestoneType as ProjectMilestoneType,
      isCompleted: m.isCompleted,
      source: "milestone",
    })),
    ...project.tasks
      .filter((t) => t.dueDate)
      .map((t) => ({
        id: t.id,
        title: t.title,
        date: t.dueDate,
        type: "task" as const,
        isCompleted: t.status === "COMPLETED",
        source: "task",
      })),
    ...project.fundingSources
      .filter((f) => f.applicationDeadline)
      .map((f) => ({
        id: f.id,
        title: `${f.name} deadline`,
        date: f.applicationDeadline,
        type: "APPLICATION" as ProjectMilestoneType,
        isCompleted: false,
        source: "funding",
      })),
  ];

  const timeline = buildProjectTimeline(timelineSources);
  const deadlines = upcomingDeadlines(timeline, 8);

  const autoRisks = analyzeProjectRisks({
    budgetVariance: budget.variance,
    estimatedBudget: project.estimatedBudget,
    overdueTasks: tasks.filter(
      (t) => t.dueDate && t.dueDate.getTime() < Date.now() && t.status !== "COMPLETED"
    ).length,
    missingDocuments: project.documents.filter((d) => d.isRequired && !d.isCompleted).length,
    unfundedGap: gap.remainingGap,
    overdueMilestones: project.milestones.filter(
      (m) => m.targetDate && m.targetDate.getTime() < Date.now() && !m.isCompleted
    ).length,
    pendingOpportunities: project.projectOpportunities.filter((o) =>
      ["SUGGESTED", "ADDED", "APPLIED"].includes(o.status)
    ).length,
  });

  const progress = calculateProgress({
    budget,
    estimatedBudget: project.estimatedBudget,
    confirmedFunding: gap.confirmedFunding,
    potentialFunding: gap.potentialFunding,
    tasks,
    documentsTotal: project.documents.length,
    documentsCompleted: project.documents.filter((d) => d.isCompleted).length,
    timeline,
    opportunities: project.projectOpportunities,
  });

  const contributedValue = project.projectOpportunities.reduce(
    (s, o) => s + (o.contributedValue || contributedValueForStatus(o.status, o.opportunity.estimatedValue)),
    0
  );

  const financialImpact = estimatedFinancialImpact({
    confirmedFunding: gap.confirmedFunding,
    potentialFunding: gap.potentialFunding,
    contributedOpportunityValue: contributedValue,
    estimatedROI: project.estimatedROI,
  });

  return {
    project,
    budget,
    gap,
    progress,
    timeline,
    upcomingDeadlines: deadlines,
    outstandingTasks: outstandingTaskCount(tasks),
    sortedTasks: sortTasks(tasks),
    openRisks: project.risks.filter((r) => !r.isResolved).length,
    autoRisks,
    financialImpact,
    contributedValue,
    recentActivity: project.activities,
    fundingDetail,
  };
}

export async function linkOpportunityToPlanner(
  projectId: string,
  opportunityId: string,
  status: ProjectOpportunityLinkStatus = "ADDED"
) {
  const opp = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
  if (!opp) return { error: "Opportunity not found" };

  const existing = await prisma.projectOpportunity.findUnique({
    where: { projectId_opportunityId: { projectId, opportunityId } },
  });

  if (existing && !canTransitionOpportunityLink(existing.status, status)) {
    return { error: `Cannot transition from ${existing.status} to ${status}` };
  }

  const link = await prisma.projectOpportunity.upsert({
    where: { projectId_opportunityId: { projectId, opportunityId } },
    create: {
      projectId,
      opportunityId,
      status,
      contributedValue: contributedValueForStatus(status, opp.estimatedValue),
    },
    update: {
      status,
      contributedValue: contributedValueForStatus(status, opp.estimatedValue),
    },
    include: { opportunity: true },
  });

  if (status !== "SUGGESTED" && status !== "REJECTED") {
    await linkOpportunityToProject(projectId, opportunityId);
  }

  await logActivity(projectId, "OPPORTUNITY_LINKED", `Linked: ${opp.title}`, status);
  return { link };
}

export async function createProjectTask(
  projectId: string,
  data: {
    title: string;
    description?: string;
    dueDate?: Date;
    priority?: ProjectTaskPriority;
    opportunityId?: string;
    projectDocumentId?: string;
  }
) {
  const count = await prisma.projectTask.count({ where: { projectId } });
  const task = await prisma.projectTask.create({
    data: { projectId, ...data, sortOrder: count },
  });
  await logActivity(projectId, "UPDATED", `Task created: ${data.title}`);
  return task;
}

export async function updateProjectTask(
  taskId: string,
  data: { status?: ProjectTaskStatus; title?: string; description?: string; dueDate?: Date; priority?: ProjectTaskPriority }
) {
  const task = await prisma.projectTask.update({ where: { id: taskId }, data });
  if (data.status === "COMPLETED") {
    await logActivity(task.projectId, "TASK_COMPLETED", `Task completed: ${task.title}`);
  }
  return task;
}

export async function addProjectRisk(
  projectId: string,
  data: { title: string; description?: string; riskType?: string; severity?: ProjectRiskSeverity; mitigation?: string }
) {
  const risk = await prisma.projectRisk.create({ data: { projectId, ...data } });
  await logActivity(projectId, "RISK_ADDED", `Risk added: ${data.title}`);
  return risk;
}

export async function addProjectPurchase(
  projectId: string,
  data: {
    item: string;
    estimatedCost: number;
    confirmedCost?: number;
    selectedVendor?: string;
    alternativeVendors?: string[];
    listingId?: string;
    warranty?: string;
    deliveryDate?: Date;
    installationDate?: Date;
  }
) {
  return prisma.projectPurchase.create({
    data: {
      projectId,
      ...data,
      alternativeVendors: JSON.stringify(data.alternativeVendors ?? []),
    },
    include: { listing: true },
  });
}

export async function addBudgetLine(
  projectId: string,
  data: { category: BudgetLineCategory; title: string; estimatedAmount: number; confirmedAmount?: number; notes?: string }
) {
  const line = await prisma.projectBudgetLine.create({ data: { projectId, ...data } });
  await logActivity(projectId, "BUDGET_UPDATED", `Budget line added: ${data.title}`);
  return line;
}

export async function updateProjectStatus(projectId: string, status: ProjectStatus) {
  const project = await prisma.project.update({
    where: { id: projectId },
    data: {
      status,
      actualCompletionDate: status === "COMPLETED" ? new Date() : undefined,
    },
  });
  await logActivity(projectId, "STATUS_CHANGED", `Status changed to ${status}`);
  return project;
}

export async function generatePlannerReport(projectId: string, reportType: ProjectReportType, format: "csv" | "text" | "json" = "csv") {
  const detail = await getProjectPlannerDetail(projectId);
  if (!detail) return { error: "Project not found" };

  const report = generateReport(reportType, {
    projectName: detail.project.name,
    budget: detail.budget,
    progress: detail.progress,
    timeline: detail.timeline,
    risks: detail.project.risks,
    tasks: detail.sortedTasks,
    opportunities: detail.project.projectOpportunities.map((o) => ({
      title: o.opportunity.title,
      status: o.status,
      value: o.contributedValue,
    })),
    fundingSources: detail.project.fundingSources.map((f) => ({
      name: f.name,
      amount: f.amount,
      status: f.valueStatus,
    })),
  });

  const record = await prisma.projectReport.create({
    data: {
      projectId,
      reportType,
      title: report.title,
      content: JSON.stringify(report),
      format: format.toUpperCase(),
    },
  });

  const content =
    format === "csv" ? reportToCSV(report) : format === "text" ? reportToText(report) : JSON.stringify(report, null, 2);

  return { report, record, content };
}

export async function getPlannerDashboard(profileId?: string | null) {
  const pid = await getProfileId(profileId);
  const [projects, totalTasks, totalOpportunities] = await Promise.all([
    getPlannerProjects(pid ?? undefined),
    prisma.projectTask.count({ where: pid ? { project: { profileId: pid } } : {} }),
    prisma.projectOpportunity.count({ where: pid ? { project: { profileId: pid } } : {} }),
  ]);

  const activeProjects = projects.filter((p) => ["PLANNING", "ACTIVE"].includes(p.status));
  const avgHealth =
    projects.length > 0
      ? Math.round(projects.reduce((s, p) => s + p.health, 0) / projects.length)
      : 0;

  return {
    totalProjects: projects.length,
    activeProjects: activeProjects.length,
    totalTasks,
    linkedOpportunities: totalOpportunities,
    avgHealth,
    projects: projects.slice(0, 12),
  };
}

export async function seedPlannerProjects() {
  const count = await prisma.project.count();
  if (count > 0) {
    const existing = await prisma.projectBudgetLine.count();
    if (existing === 0) {
      const projects = await prisma.project.findMany();
      for (const p of projects) {
        const lines = defaultBudgetLines(p.estimatedBudget);
        for (const line of lines) {
          await prisma.projectBudgetLine.create({ data: { projectId: p.id, ...line } });
        }
        await prisma.project.update({
          where: { id: p.id },
          data: { status: "PLANNING" },
        }).catch(() => null);
      }
    }
    return;
  }

  await createPlannerProject({
    name: "HVAC System Upgrade",
    projectType: "HVAC",
    description: "Replace aging HVAC with high-efficiency system and capture rebates",
    estimatedBudget: 12000,
    location: "Austin, TX",
    isBusiness: false,
    targetCompletionDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
    priority: "HIGH",
    estimatedROI: 3000,
  });

  await createPlannerProject({
    name: "Contractor Equipment Expansion",
    projectType: "EQUIPMENT_PURCHASE",
    description: "Purchase skid steer and dump trailer for growing construction business",
    estimatedBudget: 85000,
    location: "Austin, TX",
    isBusiness: true,
    industry: "Construction",
    priority: "CRITICAL",
    estimatedROI: 25000,
  });
}

export { PROJECT_TYPE_LABELS, getProjectDetail };
