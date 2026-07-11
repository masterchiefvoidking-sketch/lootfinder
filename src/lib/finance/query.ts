import type { FinancialMetricEvidence, FinancialSummary, FinancialValue } from "./types";
import { prisma } from "@/lib/prisma";
import { assertProfileOwned } from "@/lib/auth/ownership";
import type { Prisma } from "@/generated/prisma/client";
import {
  projectAssetRecord,
  projectFundingSource,
  projectIncomeRecord,
  projectMarketplaceEstimate,
  projectOpportunityEstimate,
  projectOutcomeValue,
  projectSavingsRecord,
} from "./events";
import { aggregateFinancialValues } from "./aggregation";
import { explainFinancialMetric } from "./explain";
import { reconcileFinancialRecords } from "./reconciliation";
import { minorToDollars } from "./money";
import type { ValueStatus } from "@/generated/prisma/client";

export interface LoadFinancialValuesInput {
  userId: string;
  profileId?: string | null;
  projectId?: string | null;
  includeOpportunityEstimates?: boolean;
  includeMarketplace?: boolean;
}

async function loadHoursInvested(userId: string): Promise<number> {
  const outcomes = await prisma.opportunityOutcome.findMany({
    where: { opportunity: { userId } },
    select: { timeInvestedMinutes: true },
  });
  const totalMinutes = outcomes.reduce((s, o) => s + (o.timeInvestedMinutes ?? 0), 0);
  return Math.round((totalMinutes / 60) * 10) / 10;
}

export async function loadFinancialValues(input: LoadFinancialValuesInput): Promise<FinancialValue[]> {
  if (input.profileId) {
    await assertProfileOwned(input.userId, input.profileId);
  }

  const profileIds = input.profileId
    ? [input.profileId]
    : (
        await prisma.userProfile.findMany({
          where: { userId: input.userId },
          select: { id: true },
        })
      ).map((p) => p.id);

  const profileFilter: Prisma.IncomeRecordWhereInput = profileIds.length
    ? {
        OR: [
          { profileId: { in: profileIds } },
          { opportunity: { userId: input.userId } },
        ],
      }
    : { opportunity: { userId: input.userId } };

  const values: FinancialValue[] = [];

  const [income, savings, assets, funding, outcomes, purchases] = await Promise.all([
    prisma.incomeRecord.findMany({ where: profileFilter }),
    prisma.savingsRecord.findMany({ where: profileFilter as Prisma.SavingsRecordWhereInput }),
    prisma.assetRecord.findMany({ where: profileFilter as Prisma.AssetRecordWhereInput }),
    input.projectId
      ? prisma.fundingSource.findMany({
          where: { projectId: input.projectId, project: { userId: input.userId }, isActive: true },
        })
      : prisma.fundingSource.findMany({
          where: { project: { userId: input.userId }, isActive: true },
        }),
    prisma.opportunityOutcome.findMany({
      where: { opportunity: { userId: input.userId } },
    }),
    input.includeMarketplace && profileIds.length
      ? prisma.purchase.findMany({
          where: { profileId: { in: profileIds } },
          include: { listing: true },
        })
      : Promise.resolve([]),
  ]);

  for (const r of income) values.push(projectIncomeRecord(r));
  for (const r of savings) values.push(projectSavingsRecord(r));
  for (const r of assets) values.push(...projectAssetRecord(r));
  for (const r of funding) values.push(...projectFundingSource(r));
  for (const r of outcomes) {
    const projected = projectOutcomeValue(r);
    if (projected) values.push(projected);
  }

  if (input.includeOpportunityEstimates) {
    const opps = await prisma.opportunity.findMany({
      where: { userId: input.userId },
      include: { savedLoot: true },
    });
    for (const o of opps) {
      values.push(
        ...projectOpportunityEstimate({
          id: o.id,
          userId: o.userId,
          estimatedValue: o.estimatedValue,
          upfrontCost: o.upfrontCost,
          deadline: o.deadline,
          savedLootStatus: o.savedLoot?.status,
        }),
      );
    }
  }

  if (input.includeMarketplace) {
    for (const p of purchases) {
      values.push(
        ...projectMarketplaceEstimate({
          id: p.listingId,
          askingPrice: p.listing.price,
          estimatedValue: p.marketValueAtPurchase || p.listing.estimatedMarketValue,
          confirmedPurchasePrice: p.purchasePrice + p.travelCost + p.taxes + p.fees + p.repairs,
        }),
      );
    }
  }

  return values;
}

export async function getFinancialSummaryForUser(
  userId: string,
  options: { includeOpportunityEstimates?: boolean } = {},
): Promise<FinancialSummary> {
  const [values, hours] = await Promise.all([
    loadFinancialValues({ userId, includeOpportunityEstimates: options.includeOpportunityEstimates }),
    loadHoursInvested(userId),
  ]);
  return aggregateFinancialValues(values, hours);
}

export async function getFinancialSummaryForProfile(
  userId: string,
  profileId: string,
  options: { includeOpportunityEstimates?: boolean } = {},
): Promise<FinancialSummary> {
  const [values, hours] = await Promise.all([
    loadFinancialValues({ userId, profileId, includeOpportunityEstimates: options.includeOpportunityEstimates }),
    loadHoursInvested(userId),
  ]);
  return aggregateFinancialValues(values, hours);
}

export async function getFinancialSummaryForProject(
  userId: string,
  projectId: string,
): Promise<FinancialSummary> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { profileId: true },
  });
  if (!project) throw new Error("Project not found");

  const values = await loadFinancialValues({ userId, profileId: project.profileId, projectId });
  const hours = await loadHoursInvested(userId);
  return aggregateFinancialValues(values, hours);
}

export function summaryToLegacyRoiMetrics(summary: FinancialSummary) {
  return {
    estimatedRoi: summary.estimatedRoiPercent ?? 0,
    confirmedRoi: summary.confirmedRoiPercent ?? 0,
    estimatedSavings: minorToDollars(summary.estimatedPotentialValue),
    confirmedSavings: minorToDollars(summary.confirmedMoneySaved),
    moneyEarned: minorToDollars(summary.confirmedMoneyReceived + summary.estimatedPotentialValue),
    moneyEarnedConfirmed: minorToDollars(summary.confirmedMoneyReceived),
    moneySaved: minorToDollars(summary.confirmedMoneySaved + summary.estimatedPotentialValue),
    moneySavedConfirmed: minorToDollars(summary.confirmedMoneySaved),
    moneyInvested: minorToDollars(summary.confirmedCosts),
    hoursInvested: summary.hoursInvested,
    returnPerHour: summary.confirmedReturnPerHourMinor
      ? minorToDollars(summary.confirmedReturnPerHourMinor)
      : 0,
    lifetimeValue: minorToDollars(summary.estimatedNetPotential),
    lifetimeValueConfirmed: minorToDollars(summary.confirmedNetBenefit),
    applicationsSubmitted: 0,
    applicationsWon: 0,
    approvalRate: 0,
    averageOpportunityValue: 0,
    averageTimePerOpportunity: 0,
  };
}

export async function explainFinancialMetricForUser(
  userId: string,
  metric: string,
): Promise<FinancialMetricEvidence> {
  const values = await loadFinancialValues({ userId });
  return explainFinancialMetric(metric, values);
}

export async function reconcileFinancialRecordsForUser(userId: string) {
  const values = await loadFinancialValues({ userId, includeOpportunityEstimates: true });
  return reconcileFinancialRecords(values);
}

export type { ValueStatus };
