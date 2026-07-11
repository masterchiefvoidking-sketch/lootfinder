import { prisma } from "@/lib/prisma";
import { forbidden } from "@/lib/auth/scoping";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import type {
  AutomationActionType,
  AutomationRuleTrigger,
  ApprovalStatus,
  ApprovalType,
  PipelineStage,
  ScheduleInterval,
  AllowedCheckMethod,
  ScoreRefreshReason,
} from "@/generated/prisma/client";
import {
  evaluateAllRules,
  DEFAULT_RULES,
  generateDeadlineReminders,
  getFollowUpsForStage,
  followUpToChecklistItems,
  validateAutomationAction,
  validateCheckMethod,
  buildNotificationForOpportunity,
  shouldSuppressNotification,
  detectRefreshReason,
  buildScoreChangeExplanation,
  shouldNotifyScoreChange,
  buildApprovalTitle,
  actionRequiresApproval,
  nextCheckDate,
  type AutomationEventRecord,
  type OpportunityForRules,
  type AutomationRuleDef,
  type NotificationInput,
} from "@/lib/automation";
import { calculateLootScore } from "@/lib/scoring";
import { opportunityToScoringInput } from "@/lib/actions/plan";
import { getActiveProfileForMatching } from "./profile";
import { recordTimelineEvent } from "./timeline";
import {
  publishNotification,
  listActiveNotifications,
  markNotificationRead as markCanonicalNotificationRead,
  categoryForType,
  priorityForType,
} from "@/lib/notifications";

async function ensureAutomationDefaults(userId: string) {
  const settings = await prisma.automationSettings.findUnique({ where: { userId } });
  if (!settings) {
    await prisma.automationSettings.create({ data: { userId } });
  }
  const ruleCount = await prisma.automationRule.count({ where: { userId } });
  if (ruleCount === 0) {
    for (const rule of DEFAULT_RULES) {
      await prisma.automationRule.create({ data: { ...rule, userId } });
    }
  }
}

export async function getAutomationSettings(userId: string) {
  await ensureAutomationDefaults(userId);
  const row = await prisma.automationSettings.findUniqueOrThrow({ where: { userId } });
  let deadlineReminderDays = [7, 3, 1, 0];
  try {
    deadlineReminderDays = JSON.parse(row.deadlineReminderDays);
  } catch {
    /* use default */
  }
  return {
    automationEnabled: row.automationEnabled,
    deadlineReminderDays,
    notificationCooldownMin: row.notificationCooldownMin,
    suppressDuplicates: row.suppressDuplicates,
  };
}

export async function updateAutomationSettings(
  userId: string,
  updates: {
  automationEnabled?: boolean;
  deadlineReminderDays?: number[];
  notificationCooldownMin?: number;
  suppressDuplicates?: boolean;
}) {
  await ensureAutomationDefaults(userId);
  const data: Record<string, unknown> = {};
  if (updates.automationEnabled != null) data.automationEnabled = updates.automationEnabled;
  if (updates.deadlineReminderDays) data.deadlineReminderDays = JSON.stringify(updates.deadlineReminderDays);
  if (updates.notificationCooldownMin != null) data.notificationCooldownMin = updates.notificationCooldownMin;
  if (updates.suppressDuplicates != null) data.suppressDuplicates = updates.suppressDuplicates;
  return prisma.automationSettings.update({ where: { userId }, data });
}

async function logAutomationEvent(
  event: AutomationEventRecord,
  runId?: string
) {
  return prisma.automationEvent.create({
    data: {
      runId: runId ?? null,
      automationName: event.automationName,
      trigger: event.trigger,
      action: event.action,
      opportunityId: event.opportunityId ?? null,
      previousValue: event.previousValue,
      newValue: event.newValue,
      success: event.success,
      blocked: event.blocked,
      explanation: event.explanation,
    },
  });
}

export async function startAutomationRun(name: string, trigger: string) {
  return prisma.automationRun.create({
    data: { name, trigger, status: "SUCCESS" },
  });
}

export async function completeAutomationRun(
  runId: string,
  status: "SUCCESS" | "PARTIAL" | "FAILED" | "BLOCKED",
  summary: string,
  eventCount: number
) {
  return prisma.automationRun.update({
    where: { id: runId },
    data: { status, summary, eventCount, completedAt: new Date() },
  });
}

function opportunityToRulesInput(opp: {
  id: string;
  title: string;
  category: string;
  estimatedValue: number;
  effortLevel: string;
  scamRisk: number;
  riskLevel: string;
  deadline: Date | null;
  locationLimits: string;
  sourceId: string | null;
  score?: { totalScore: number } | null;
  savedLoot?: { status: PipelineStage } | null;
  source?: { trustLevel: string } | null;
}): OpportunityForRules {
  return {
    id: opp.id,
    title: opp.title,
    category: opp.category,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    scamRisk: opp.scamRisk,
    riskLevel: opp.riskLevel,
    deadline: opp.deadline,
    locationLimits: opp.locationLimits,
    sourceId: opp.sourceId,
    sourceTrustLevel: opp.source?.trustLevel,
    totalScore: opp.score?.totalScore ?? 0,
    pipelineStage: opp.savedLoot?.status,
  };
}

export async function getAutomationRules(userId: string): Promise<AutomationRuleDef[]> {
  await ensureAutomationDefaults(userId);
  return prisma.automationRule.findMany({
    where: { userId },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });
}

export async function createAutomationRule(
  userId: string,
  data: {
  name: string;
  description?: string;
  trigger: AutomationRuleTrigger;
  triggerValue?: string;
  action: AutomationActionType;
  actionValue?: string;
  priority?: number;
}) {
  return prisma.automationRule.create({
    data: {
      userId,
      name: data.name,
      description: data.description ?? "",
      trigger: data.trigger,
      triggerValue: data.triggerValue ?? "",
      action: data.action,
      actionValue: data.actionValue ?? "",
      priority: data.priority ?? 0,
    },
  });
}

export async function toggleAutomationRule(id: string, isActive: boolean, userId: string) {
  const rule = await prisma.automationRule.findFirst({ where: { id, userId } });
  if (!rule) forbidden();
  return prisma.automationRule.update({ where: { id }, data: { isActive } });
}

export async function deleteAutomationRule(id: string, userId: string) {
  const rule = await prisma.automationRule.findFirst({ where: { id, userId } });
  if (!rule) forbidden();
  await prisma.automationRule.delete({ where: { id } });
  await auditSensitiveMutation(userId, "automation", "automation.rule.delete", "AutomationRule", id);
  return rule;
}

async function executeRuleAction(
  rule: RuleEvaluationResult & { ruleId: string },
  opp: OpportunityForRules,
  userId: string,
  runId?: string,
): Promise<AutomationEventRecord> {
  const safety = validateAutomationAction(rule.action);
  if (!safety.allowed) {
    const event: AutomationEventRecord = {
      automationName: rule.ruleName,
      trigger: rule.explanation,
      action: rule.action,
      opportunityId: opp.id,
      previousValue: "",
      newValue: "",
      success: false,
      blocked: true,
      explanation: safety.reason,
    };
    await logAutomationEvent(event, runId);
    return event;
  }

  const approvalType = actionRequiresApproval(rule.action);
  if (approvalType) {
    await createApprovalRequest(opp.id, approvalType, buildApprovalTitle(approvalType, opp.title));
    const event: AutomationEventRecord = {
      automationName: rule.ruleName,
      trigger: rule.explanation,
      action: "REQUIRE_APPROVAL",
      opportunityId: opp.id,
      previousValue: "",
      newValue: approvalType,
      success: true,
      blocked: false,
      explanation: "Action requires user approval before proceeding",
    };
    await logAutomationEvent(event, runId);
    return event;
  }

  let previousValue = "";
  let newValue = "";
  let explanation = rule.explanation;

  switch (rule.action) {
    case "ADD_WATCHLIST":
      previousValue = opp.pipelineStage ?? "NEW";
      await prisma.savedLoot.upsert({
        where: { opportunityId: opp.id },
        create: { opportunityId: opp.id, userId, status: "INTERESTED" },
        update: {},
      });
      newValue = "INTERESTED";
      explanation = "Added to watchlist (Interested)";
      break;
    case "MARK_URGENT":
      await prisma.opportunityTag.upsert({
        where: { opportunityId_name: { opportunityId: opp.id, name: "urgent" } },
        create: { opportunityId: opp.id, name: "urgent" },
        update: {},
      });
      newValue = "urgent";
      explanation = "Marked as urgent";
      break;
    case "ARCHIVE":
      previousValue = opp.pipelineStage ?? "NEW";
      await prisma.savedLoot.upsert({
        where: { opportunityId: opp.id },
        create: { opportunityId: opp.id, userId, status: "ARCHIVED" },
        update: { status: "ARCHIVED" },
      });
      newValue = "ARCHIVED";
      break;
    case "LOWER_PRIORITY":
      await prisma.opportunityTag.upsert({
        where: { opportunityId_name: { opportunityId: opp.id, name: "low-priority" } },
        create: { opportunityId: opp.id, name: "low-priority" },
        update: {},
      });
      newValue = "low-priority";
      break;
    case "REQUIRE_REVIEW":
      await prisma.opportunityTag.upsert({
        where: { opportunityId_name: { opportunityId: opp.id, name: "needs-review" } },
        create: { opportunityId: opp.id, name: "needs-review" },
        update: {},
      });
      newValue = "needs-review";
      explanation = "Flagged for manual review";
      break;
    case "CREATE_REMINDER": {
      const dueAt = new Date();
      dueAt.setDate(dueAt.getDate() + 3);
      await prisma.reminder.create({
        data: {
          opportunityId: opp.id,
          title: `Follow up: ${opp.title}`,
          dueAt,
          isAutomated: true,
          reminderType: "FOLLOW_UP",
        },
      });
      newValue = dueAt.toISOString();
      break;
    }
    case "NOTIFY": {
      const notifType = (rule.actionValue || "HIGH_VALUE_FOUND") as never;
      await createSmartNotification(userId, buildNotificationForOpportunity(opp, notifType));
      newValue = notifType;
      break;
    }
    case "ADD_TAG":
      if (rule.actionValue) {
        await prisma.opportunityTag.upsert({
          where: { opportunityId_name: { opportunityId: opp.id, name: rule.actionValue } },
          create: { opportunityId: opp.id, name: rule.actionValue },
          update: {},
        });
        newValue = rule.actionValue;
      }
      break;
  }

  const event: AutomationEventRecord = {
    automationName: rule.ruleName,
    trigger: rule.explanation,
    action: rule.action,
    opportunityId: opp.id,
    previousValue,
    newValue,
    success: true,
    blocked: false,
    explanation,
  };
  await logAutomationEvent(event, runId);
  return event;
}

type RuleEvaluationResult = Awaited<ReturnType<typeof evaluateAllRules>>[number];

export async function runRulesForOpportunity(
  opportunityId: string,
  userId: string,
  runId?: string,
) {
  const settings = await getAutomationSettings(userId);
  if (!settings.automationEnabled) return [];

  const [opp, rules] = await Promise.all([
    prisma.opportunity.findFirst({
      where: { id: opportunityId, userId },
      include: { score: true, savedLoot: true, source: true },
    }),
    getAutomationRules(userId),
  ]);
  if (!opp) return [];

  const input = opportunityToRulesInput(opp);
  const matched = evaluateAllRules(rules, input);
  const results = [];
  for (const rule of matched) {
    results.push(await executeRuleAction(rule, input, userId, runId));
  }
  return results;
}

export async function runAllAutomationRules(userId: string) {
  const settings = await getAutomationSettings(userId);
  if (!settings.automationEnabled) return { processed: 0, events: 0 };

  const run = await startAutomationRun("Rule Engine", "scheduled");
  const opportunities = await prisma.opportunity.findMany({
    include: { score: true, savedLoot: true, source: true },
    where: {
      userId,
      savedLoot: { status: { notIn: ["ARCHIVED", "WON", "LOST"] } },
    },
  });

  let eventCount = 0;
  for (const opp of opportunities) {
    const events = await runRulesForOpportunity(opp.id, userId, run.id);
    eventCount += events.length;
  }

  await completeAutomationRun(
    run.id,
    "SUCCESS",
    `Evaluated ${opportunities.length} opportunities, ${eventCount} actions taken`,
    eventCount
  );
  return { processed: opportunities.length, events: eventCount, runId: run.id };
}

export async function scheduleDeadlineReminders(opportunityId: string, userId: string) {
  const settings = await getAutomationSettings(userId);
  if (!settings.automationEnabled) return [];

  const opp = await prisma.opportunity.findFirst({ where: { id: opportunityId, userId } });
  if (!opp?.deadline) return [];

  const specs = generateDeadlineReminders(
    opportunityId,
    opp.title,
    opp.deadline,
    opp.category,
    settings.deadlineReminderDays
  );

  const created = [];
  for (const spec of specs) {
    const existing = await prisma.reminder.findFirst({
      where: {
        opportunityId,
        daysBefore: spec.daysBefore,
        reminderType: spec.reminderType,
        isAutomated: true,
      },
    });
    if (existing) continue;

    const reminder = await prisma.reminder.create({
      data: {
        opportunityId,
        title: spec.title,
        dueAt: spec.dueAt,
        reminderType: spec.reminderType,
        daysBefore: spec.daysBefore,
        isAutomated: true,
      },
    });
    created.push(reminder);

    await logAutomationEvent({
      automationName: "Deadline Reminders",
      trigger: `Deadline ${opp.deadline.toISOString()}`,
      action: "CREATE_REMINDER",
      opportunityId,
      previousValue: "",
      newValue: `${spec.daysBefore} days before`,
      success: true,
      blocked: false,
      explanation: `Created reminder: ${spec.title}`,
    });
  }
  return created;
}

export async function refreshOpportunityScore(
  opportunityId: string,
  userId: string,
  reason?: ScoreRefreshReason,
  context?: Parameters<typeof detectRefreshReason>[0],
) {
  const settings = await getAutomationSettings(userId);
  const opp = await prisma.opportunity.findFirst({
    where: { id: opportunityId, userId },
    include: { score: true },
  });
  if (!opp) return null;

  const profile = await getActiveProfileForMatching(userId);
  const previousScore = opp.score?.totalScore ?? 0;
  const breakdown = calculateLootScore(opportunityToScoringInput(opp), profile);
  const newScore = breakdown.totalScore;
  const refreshReason = reason ?? detectRefreshReason(context ?? { previousScore, newScore });

  await prisma.opportunityScore.upsert({
    where: { opportunityId },
    create: {
      opportunityId,
      totalScore: breakdown.totalScore,
      valueScore: breakdown.valueScore,
      easeScore: breakdown.easeScore,
      legitimacyScore: breakdown.legitimacyScore,
      urgencyScore: breakdown.urgencyScore,
      matchScore: breakdown.matchScore,
      locationScore: breakdown.locationScore,
      businessRelevanceScore: breakdown.businessRelevanceScore,
      competitionScore: breakdown.competitionScore,
      paperworkScore: breakdown.paperworkScore,
      burdenScore: breakdown.burdenScore,
      upfrontScore: breakdown.upfrontScore,
      scamScore: breakdown.scamScore,
      repeatScore: breakdown.repeatScore,
      riskPenaltyTotal: breakdown.riskPenaltyTotal,
      scoreBand: breakdown.scoreBand,
      recommendedAction: breakdown.recommendedAction,
      explanation: breakdown.explanation,
      assumptions: JSON.stringify(breakdown.assumptions),
      missingData: JSON.stringify(breakdown.missingData),
      auditData: JSON.stringify(breakdown.audit),
    },
    update: {
      totalScore: breakdown.totalScore,
      valueScore: breakdown.valueScore,
      easeScore: breakdown.easeScore,
      legitimacyScore: breakdown.legitimacyScore,
      urgencyScore: breakdown.urgencyScore,
      matchScore: breakdown.matchScore,
      scoreBand: breakdown.scoreBand,
      explanation: breakdown.explanation,
      auditData: JSON.stringify(breakdown.audit),
    },
  });

  if (previousScore !== newScore) {
    const explanation = buildScoreChangeExplanation(refreshReason, previousScore, newScore);
    await prisma.scoreHistory.create({
      data: { opportunityId, previousScore, newScore, reason: refreshReason, explanation },
    });

    if (settings.automationEnabled) {
      await logAutomationEvent({
        automationName: "Score Refresh",
        trigger: refreshReason,
        action: "RESCORE",
        opportunityId,
        previousValue: String(previousScore),
        newValue: String(newScore),
        success: true,
        blocked: false,
        explanation,
      });

      const notify = shouldNotifyScoreChange(previousScore, newScore);
      if (notify.notify && notify.type) {
        const input = opportunityToRulesInput({ ...opp, score: { totalScore: newScore } });
        await createSmartNotification(userId, buildNotificationForOpportunity(input, notify.type));
      }
    }

    await recordTimelineEvent(opportunityId, "SCORE_UPDATED", explanation);
  }

  return { previousScore, newScore, reason: refreshReason };
}

export async function generateStageFollowUps(
  opportunityId: string,
  stage: PipelineStage,
  userId: string,
) {
  const settings = await getAutomationSettings(userId);
  if (!settings.automationEnabled) return [];

  const actions = getFollowUpsForStage(stage);
  const items = followUpToChecklistItems(actions);

  const existing = await prisma.checklistItem.count({ where: { opportunityId } });
  if (existing > 0) return actions;

  await prisma.checklistItem.createMany({
    data: items.map((item) => ({ opportunityId, ...item })),
  });

  await logAutomationEvent({
    automationName: "Follow-Up Generator",
    trigger: `Stage: ${stage}`,
    action: "GENERATE_CHECKLIST",
    opportunityId,
    previousValue: "",
    newValue: String(items.length),
    success: true,
    blocked: false,
    explanation: `Generated ${items.length} follow-up tasks for ${stage}`,
  });

  return actions;
}

export async function createSmartNotification(userId: string, input: NotificationInput) {
  const settings = await getAutomationSettings(userId);
  const recent = await prisma.notification.findMany({
    where: {
      userId,
      createdAt: { gte: new Date(Date.now() - settings.notificationCooldownMin * 60 * 1000) },
    },
    select: { type: true, opportunityId: true, createdAt: true },
  });

  const { suppress, reason } = shouldSuppressNotification(
    input,
    recent.map((n) => ({ type: n.type, opportunityId: n.opportunityId ?? undefined, createdAt: n.createdAt })),
    settings.notificationCooldownMin,
    settings.suppressDuplicates
  );

  if (suppress) {
    await logAutomationEvent({
      automationName: "Smart Notifications",
      trigger: input.type,
      action: "NOTIFY_SUPPRESSED",
      opportunityId: input.opportunityId,
      previousValue: "",
      newValue: "",
      success: true,
      blocked: false,
      explanation: reason,
    });
    return null;
  }

  const dedupeKey = input.opportunityId
    ? `automation:${input.type}:${input.opportunityId}`
    : input.sourceId
      ? `automation:${input.type}:source:${input.sourceId}`
      : `automation:${input.type}:${input.title}`;

  const notification = await publishNotification({
    userId,
    type: input.type,
    category: categoryForType(input.type),
    priority: priorityForType(input.type),
    title: input.title,
    message: input.message,
    opportunityId: input.opportunityId,
    legacySourceId: input.sourceId,
    source: input.opportunityId
      ? { type: "OPPORTUNITY", id: input.opportunityId }
      : input.sourceId
        ? { type: "SOURCE", id: input.sourceId }
        : null,
    action: input.opportunityId
      ? { label: "View opportunity", url: `/opportunities/${input.opportunityId}` }
      : null,
    dedupe: { key: dedupeKey },
  });

  await logAutomationEvent({
    automationName: "Smart Notifications",
    trigger: input.type,
    action: "NOTIFY",
    opportunityId: input.opportunityId,
    previousValue: "",
    newValue: input.title,
    success: true,
    blocked: false,
    explanation: `Notification created: ${input.title}`,
  });

  return notification;
}

export async function createScheduledCheck(data: {
  sourceId: string;
  interval: ScheduleInterval;
  checkMethod: AllowedCheckMethod;
  customDays?: number;
}) {
  const source = await prisma.source.findUnique({ where: { id: data.sourceId } });
  if (!source) throw new Error("Source not found");

  const validation = validateCheckMethod(source.collectionMethod);
  if (!validation.allowed) {
    throw new Error(validation.reason);
  }

  const nextCheckAt = data.interval === "MANUAL_ONLY" ? null : nextCheckDate(data.interval, new Date(), data.customDays);

  return prisma.scheduledCheck.create({
    data: {
      sourceId: data.sourceId,
      interval: data.interval,
      checkMethod: data.checkMethod,
      customDays: data.customDays,
      nextCheckAt,
    },
  });
}

export async function getScheduledChecks() {
  return prisma.scheduledCheck.findMany({
    include: { source: true },
    orderBy: { nextCheckAt: "asc" },
  });
}

export async function runDueScheduledChecks(userId: string) {
  const settings = await getAutomationSettings(userId);
  if (!settings.automationEnabled) return [];

  const due = await prisma.scheduledCheck.findMany({
    where: {
      isActive: true,
      nextCheckAt: { lte: new Date() },
      interval: { not: "MANUAL_ONLY" },
    },
    include: { source: true },
  });

  const run = await startAutomationRun("Scheduled Source Checks", "schedule");
  const results = [];

  for (const check of due) {
    const validation = validateCheckMethod(check.source.collectionMethod);
    if (!validation.allowed) {
      await logAutomationEvent({
        automationName: "Scheduled Check",
        trigger: check.source.name,
        action: "CHECK_BLOCKED",
        previousValue: check.checkMethod,
        newValue: "",
        success: false,
        blocked: true,
        explanation: validation.reason,
      }, run.id);
      continue;
    }

    await prisma.searchRun.create({
      data: {
        sourceId: check.sourceId,
        query: `Scheduled ${check.checkMethod} check`,
        notes: `Automated check via ${check.checkMethod}. User must review results.`,
      },
    });

    const next = nextCheckDate(check.interval, new Date(), check.customDays ?? undefined);
    await prisma.scheduledCheck.update({
      where: { id: check.id },
      data: { lastCheckedAt: new Date(), nextCheckAt: next },
    });

    await createSmartNotification(userId, {
      type: "SOURCE_NEEDS_REVIEW",
      title: `Source check due: ${check.source.name}`,
      message: `Scheduled ${check.checkMethod} check completed. Review imported results manually.`,
      sourceId: check.sourceId,
    });

    await logAutomationEvent({
      automationName: "Scheduled Check",
      trigger: check.source.name,
      action: "CHECK_PERMITTED_FEED",
      previousValue: check.lastCheckedAt?.toISOString() ?? "never",
      newValue: new Date().toISOString(),
      success: true,
      blocked: false,
      explanation: `Checked via ${check.checkMethod} — user review required`,
    }, run.id);

    results.push(check.id);
  }

  await completeAutomationRun(
    run.id,
    results.length > 0 ? "SUCCESS" : "PARTIAL",
    `Ran ${results.length} scheduled checks`,
    results.length
  );

  return results;
}

export async function createApprovalRequest(
  opportunityId: string,
  type: ApprovalType,
  title: string,
  description = "",
  preparedData: Record<string, unknown> = {}
) {
  const opp = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { userId: true },
  });
  if (!opp) throw new Error("Opportunity not found");

  const approval = await prisma.approvalRequest.create({
    data: {
      opportunityId,
      type,
      title,
      description,
      preparedData: JSON.stringify(preparedData),
    },
  });

  await publishNotification({
    userId: opp.userId,
    type: "APPROVAL_REQUIRED",
    category: "APPROVAL",
    priority: "HIGH",
    title,
    message: description || `Approval required: ${title}`,
    source: { type: "APPROVAL", id: approval.id },
    action: {
      label: "Review approval",
      url: `/automations/approvals`,
    },
    dedupe: { key: `approval:${approval.id}` },
    opportunityId,
    metadata: { approvalType: type },
  });

  return approval;
}

export async function resolveApprovalRequest(
  id: string,
  status: ApprovalStatus,
  note?: string
) {
  const approval = await prisma.approvalRequest.update({
    where: { id },
    data: { status, resolvedAt: new Date(), description: note ? note : undefined },
    include: { opportunity: true },
  });

  await logAutomationEvent({
    automationName: "Approval Gate",
    trigger: approval.type,
    action: status,
    opportunityId: approval.opportunityId,
    previousValue: "PENDING",
    newValue: status,
    success: true,
    blocked: status !== "APPROVED",
    explanation:
      status === "APPROVED"
        ? "User approved — they may proceed manually"
        : status === "REJECTED"
          ? "User rejected action"
          : "Approval expired",
  });

  return approval;
}

export async function getPendingApprovals(userId: string) {
  return prisma.approvalRequest.findMany({
    where: { status: "PENDING", opportunity: { userId } },
    include: { opportunity: { include: { score: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getNotifications(userId: string, unreadOnly = false) {
  return listActiveNotifications(userId, unreadOnly);
}

export async function markNotificationRead(userId: string, id: string) {
  return markCanonicalNotificationRead(userId, id);
}

export async function getAutomationLogs(limit = 50) {
  return prisma.automationEvent.findMany({
    include: {
      opportunity: { select: { id: true, title: true } },
      run: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getAutomationRuns(limit = 20) {
  return prisma.automationRun.findMany({
    orderBy: { startedAt: "desc" },
    take: limit,
    include: { _count: { select: { events: true } } },
  });
}

export async function getScoreHistory(opportunityId?: string, limit = 30) {
  return prisma.scoreHistory.findMany({
    where: opportunityId ? { opportunityId } : undefined,
    include: { opportunity: { select: { id: true, title: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getAutomationDashboard(userId: string) {
  const [
    settings,
    rules,
    pendingApprovals,
    unreadNotifications,
    recentLogs,
    scheduledChecks,
    upcomingReminders,
    recentRuns,
  ] = await Promise.all([
    getAutomationSettings(userId),
    getAutomationRules(userId),
    getPendingApprovals(userId),
    getNotifications(userId, true),
    getAutomationLogs(10),
    getScheduledChecks(),
    prisma.reminder.findMany({
      where: {
        isCompleted: false,
        isAutomated: true,
        dueAt: { gte: new Date() },
        opportunity: { userId },
      },
      take: 5,
      orderBy: { dueAt: "asc" },
      include: { opportunity: { select: { title: true } } },
    }),
    getAutomationRuns(5),
  ]);

  return {
    settings,
    rules,
    activeRules: rules.filter((r) => r.isActive).length,
    pendingApprovals: pendingApprovals.length,
    unreadNotifications: unreadNotifications.length,
    recentLogs,
    scheduledChecks,
    dueChecks: scheduledChecks.filter(
      (c) => c.isActive && c.nextCheckAt && c.nextCheckAt <= new Date()
    ).length,
    upcomingReminders,
    recentRuns,
  };
}

export async function runAutomationCycle(userId: string) {
  const [rules, checks] = await Promise.all([
    runAllAutomationRules(userId),
    runDueScheduledChecks(userId),
  ]);
  return { rules, checks };
}
