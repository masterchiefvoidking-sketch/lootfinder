import type { DailyBrief, WeeklyReport, BriefItem } from "./types";

export interface BriefingInput {
  newOpportunities: BriefItem[];
  deadlineChanges: BriefItem[];
  applicationsNeedingAttention: BriefItem[];
  priceDrops: BriefItem[];
  fundingUpdates: BriefItem[];
  projectMilestones: BriefItem[];
  documentExpirations: BriefItem[];
  automationAlerts: BriefItem[];
  suggestedPriorities: BriefItem[];
  estimatedPotentialValue: number;
  estimatedTimeRequired: number;
}

export function generateDailyBrief(input: BriefingInput): DailyBrief {
  const items: BriefItem[] = [
    ...input.newOpportunities,
    ...input.deadlineChanges,
    ...input.applicationsNeedingAttention,
    ...input.priceDrops,
    ...input.fundingUpdates,
    ...input.projectMilestones,
    ...input.documentExpirations,
    ...input.automationAlerts,
    ...input.suggestedPriorities,
  ];

  const priorityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, INFORMATIONAL: 4 };
  items.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return {
    title: "Daily Executive Briefing",
    generatedAt: new Date(),
    items,
    estimatedPotentialValue: input.estimatedPotentialValue,
    estimatedTimeRequired: input.estimatedTimeRequired,
    suggestedPriorities: input.suggestedPriorities.map((p) => p.title),
  };
}

export interface WeeklyInput {
  newOpportunitiesDiscovered: number;
  applicationsSubmitted: number;
  applicationsApproved: number;
  applicationsDenied: number;
  moneySaved: number;
  moneyEarned: number;
  projectsAdvanced: number;
  topSources: Array<{ name: string; count: number }>;
  topCategories: Array<{ name: string; count: number }>;
  automationActivity: number;
  goalsAchieved: number;
  upcomingPriorities: string[];
}

export function generateWeeklyReport(input: WeeklyInput): WeeklyReport {
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  return {
    title: "Weekly Executive Report",
    period: `${weekStart.toISOString().slice(0, 10)} — ${new Date().toISOString().slice(0, 10)}`,
    newOpportunities: input.newOpportunitiesDiscovered,
    applicationsSubmitted: input.applicationsSubmitted,
    applicationsApproved: input.applicationsApproved,
    applicationsDenied: input.applicationsDenied,
    moneySaved: input.moneySaved,
    moneyEarned: input.moneyEarned,
    projectsAdvanced: input.projectsAdvanced,
    topSources: input.topSources,
    topCategories: input.topCategories,
    automationActivity: input.automationActivity,
    goalsAchieved: input.goalsAchieved,
    upcomingPriorities: input.upcomingPriorities,
  };
}

export function summarizeBrief(brief: DailyBrief): string {
  const parts: string[] = [];
  const byType = (type: string) => brief.items.filter((i) => i.type === type).length;
  if (byType("new_opportunity")) parts.push(`${byType("new_opportunity")} new opportunities`);
  if (byType("application")) parts.push(`${byType("application")} applications need attention`);
  if (byType("document")) parts.push(`${byType("document")} documents expiring`);
  if (brief.suggestedPriorities.length)
    parts.push(`Top priority: ${brief.suggestedPriorities[0]}`);
  return parts.length ? parts.join(" · ") : "All clear — no urgent items today.";
}
