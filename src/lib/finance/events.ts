import type { FinancialValue, FinancialValueType } from "./types";
import { dollarsToMinor } from "./money";
import { mapLegacyValueStatus } from "./states";
import { DEFAULT_CURRENCY } from "./version";
import type { IncomeCategory, SavingsCategory, AssetType } from "@/generated/prisma/client";

const LOAN_FUNDING_TYPES = new Set([
  "LOW_INTEREST_LOAN",
  "TRADITIONAL_FINANCING",
  "FORGIVABLE_LOAN",
]);

const INCOME_TYPE_MAP: Record<IncomeCategory, FinancialValueType> = {
  GRANT: "GRANT",
  REBATE_PAID: "REBATE",
  CASH_REWARD: "CASH_REWARD",
  REFERRAL_BONUS: "CASH_REWARD",
  BUSINESS_INCENTIVE: "BUSINESS_INCENTIVE",
  TAX_REFUND: "REFUND",
  GOVERNMENT_ASSISTANCE: "GRANT",
  SCHOLARSHIP: "GRANT",
  INSURANCE_REIMBURSEMENT: "REFUND",
  OTHER: "OTHER",
};

const SAVINGS_TYPE_MAP: Record<SavingsCategory, FinancialValueType> = {
  COUPON: "COUPON",
  DISCOUNT_CODE: "DISCOUNT",
  CASHBACK: "CASH_REWARD",
  PRICE_DROP: "PRICE_SAVINGS",
  NEGOTIATED_SAVINGS: "PRICE_SAVINGS",
  UTILITY_INCENTIVE: "UTILITY_INCENTIVE",
  ENERGY_REBATE: "REBATE",
  MANUFACTURER_PROMOTION: "DISCOUNT",
  OTHER: "OTHER",
};

export function projectIncomeRecord(record: {
  id: string;
  profileId: string | null;
  opportunityId: string | null;
  category: IncomeCategory;
  amount: number;
  status: string;
  paymentDate: Date | null;
  createdAt: Date;
}): FinancialValue {
  const state = mapLegacyValueStatus(record.status);
  const valueType = INCOME_TYPE_MAP[record.category] ?? "OTHER";
  return {
    amountMinor: dollarsToMinor(record.amount),
    currency: DEFAULT_CURRENCY,
    state: state === "CONFIRMED" ? "RECEIVED" : state,
    valueType,
    confidence: state === "CONFIRMED" ? "HIGH" : "MEDIUM",
    sourceType: "income_record",
    sourceId: record.id,
    occurredAt: record.paymentDate ?? record.createdAt,
    confirmedAt: state === "CONFIRMED" ? record.paymentDate ?? record.createdAt : null,
    profileId: record.profileId,
    opportunityId: record.opportunityId,
    countsAsBenefit: true,
    countsAsCost: false,
    countsAsLiability: false,
    label: `Income: ${record.category}`,
  };
}

export function projectSavingsRecord(record: {
  id: string;
  profileId: string | null;
  opportunityId: string | null;
  category: SavingsCategory;
  amount: number;
  status: string;
  redeemedAt: Date | null;
  createdAt: Date;
}): FinancialValue {
  const state = mapLegacyValueStatus(record.status);
  const valueType = SAVINGS_TYPE_MAP[record.category] ?? "PRICE_SAVINGS";
  return {
    amountMinor: dollarsToMinor(record.amount),
    currency: DEFAULT_CURRENCY,
    state: state === "CONFIRMED" ? "SAVED" : state,
    valueType,
    confidence: state === "CONFIRMED" ? "HIGH" : "LOW",
    sourceType: "savings_record",
    sourceId: record.id,
    occurredAt: record.redeemedAt ?? record.createdAt,
    confirmedAt: state === "CONFIRMED" ? record.redeemedAt ?? record.createdAt : null,
    profileId: record.profileId,
    opportunityId: record.opportunityId,
    countsAsBenefit: true,
    countsAsCost: false,
    countsAsLiability: false,
    label: `Savings: ${record.category}`,
  };
}

export function projectAssetRecord(record: {
  id: string;
  profileId: string | null;
  opportunityId: string | null;
  assetType: AssetType;
  name: string;
  estimatedMarketValue: number;
  purchasePrice: number;
  estimatedSavings: number;
  status: string;
  acquisitionDate: Date | null;
}): FinancialValue[] {
  const state = mapLegacyValueStatus(record.status);
  const values: FinancialValue[] = [
    {
      amountMinor: dollarsToMinor(record.estimatedMarketValue),
      currency: DEFAULT_CURRENCY,
      state,
      valueType: "ASSET_VALUE",
      confidence: "MEDIUM",
      sourceType: "asset_record",
      sourceId: record.id,
      occurredAt: record.acquisitionDate,
      profileId: record.profileId,
      opportunityId: record.opportunityId,
      countsAsBenefit: false,
      countsAsCost: false,
      countsAsLiability: false,
      label: `Asset value: ${record.name}`,
    },
  ];
  if (record.purchasePrice > 0) {
    values.push({
      amountMinor: dollarsToMinor(record.purchasePrice),
      currency: DEFAULT_CURRENCY,
      state,
      valueType: "PURCHASE_COST",
      confidence: state === "CONFIRMED" ? "HIGH" : "MEDIUM",
      sourceType: "asset_record",
      sourceId: `${record.id}:purchase`,
      occurredAt: record.acquisitionDate,
      profileId: record.profileId,
      opportunityId: record.opportunityId,
      countsAsBenefit: false,
      countsAsCost: true,
      countsAsLiability: false,
      label: `Purchase cost: ${record.name}`,
    });
  }
  if (record.estimatedSavings > 0 && state !== "CONFIRMED") {
    values.push({
      amountMinor: dollarsToMinor(record.estimatedSavings),
      currency: DEFAULT_CURRENCY,
      state: "ESTIMATED",
      valueType: "PRICE_SAVINGS",
      confidence: "LOW",
      sourceType: "asset_record",
      sourceId: `${record.id}:savings-est`,
      profileId: record.profileId,
      opportunityId: record.opportunityId,
      countsAsBenefit: true,
      countsAsCost: false,
      countsAsLiability: false,
      label: `Estimated savings: ${record.name}`,
    });
  }
  return values;
}

export function projectFundingSource(record: {
  id: string;
  projectId: string;
  opportunityId: string | null;
  sourceType: string;
  name: string;
  amount: number;
  valueStatus: string;
}): FinancialValue[] {
  const isLoan = LOAN_FUNDING_TYPES.has(record.sourceType);
  const state = mapLegacyValueStatus(record.valueStatus);
  const base: FinancialValue = {
    amountMinor: dollarsToMinor(record.amount),
    currency: DEFAULT_CURRENCY,
    state,
    valueType: isLoan ? "LOAN_PROCEEDS" : "FUNDING",
    confidence: state === "CONFIRMED" ? "HIGH" : "MEDIUM",
    sourceType: "funding_source",
    sourceId: record.id,
    projectId: record.projectId,
    opportunityId: record.opportunityId,
    countsAsBenefit: !isLoan && state === "CONFIRMED",
    countsAsCost: false,
    countsAsLiability: isLoan,
    label: isLoan ? `Financing: ${record.name}` : `Funding: ${record.name}`,
  };
  const values = [base];
  if (isLoan) {
    values.push({
      ...base,
      sourceId: `${record.id}:liability`,
      valueType: "LOAN_LIABILITY",
      countsAsBenefit: false,
      countsAsLiability: true,
      label: `Loan principal liability: ${record.name}`,
    });
  }
  return values;
}

export function projectOpportunityEstimate(record: {
  id: string;
  userId: string;
  estimatedValue: number;
  upfrontCost: number;
  deadline: Date | null;
  savedLootStatus?: string | null;
}): FinancialValue[] {
  const expired = record.deadline && record.deadline < new Date();
  const values: FinancialValue[] = [
    {
      amountMinor: dollarsToMinor(record.estimatedValue),
      currency: DEFAULT_CURRENCY,
      state: expired ? "EXPIRED" : "ESTIMATED",
      valueType: "GRANT",
      confidence: "LOW",
      sourceType: "opportunity",
      sourceId: record.id,
      opportunityId: record.id,
      countsAsBenefit: true,
      countsAsCost: false,
      countsAsLiability: false,
      label: "Estimated opportunity value",
    },
  ];
  if (record.upfrontCost > 0) {
    values.push({
      amountMinor: dollarsToMinor(record.upfrontCost),
      currency: DEFAULT_CURRENCY,
      state: "ESTIMATED",
      valueType: "APPLICATION_COST",
      confidence: "MEDIUM",
      sourceType: "opportunity",
      sourceId: `${record.id}:upfront`,
      opportunityId: record.id,
      countsAsBenefit: false,
      countsAsCost: true,
      countsAsLiability: false,
      label: "Estimated upfront cost",
    });
  }
  return values;
}

export function projectMarketplaceEstimate(record: {
  id: string;
  askingPrice: number;
  estimatedValue: number;
  confirmedPurchasePrice?: number | null;
}): FinancialValue[] {
  const estimatedSavings = Math.max(0, record.estimatedValue - record.askingPrice);
  const values: FinancialValue[] = [
    {
      amountMinor: dollarsToMinor(estimatedSavings),
      currency: DEFAULT_CURRENCY,
      state: "ESTIMATED",
      valueType: "PRICE_SAVINGS",
      confidence: "LOW",
      sourceType: "marketplace_listing",
      sourceId: record.id,
      countsAsBenefit: true,
      countsAsCost: false,
      countsAsLiability: false,
      label: "Estimated marketplace savings",
    },
  ];
  if (record.confirmedPurchasePrice != null && record.confirmedPurchasePrice > 0) {
    const confirmedSavings = Math.max(0, record.estimatedValue - record.confirmedPurchasePrice);
    values.push({
      amountMinor: dollarsToMinor(record.confirmedPurchasePrice),
      currency: DEFAULT_CURRENCY,
      state: "CONFIRMED",
      valueType: "PURCHASE_COST",
      confidence: "HIGH",
      sourceType: "marketplace_listing",
      sourceId: `${record.id}:purchase`,
      countsAsBenefit: false,
      countsAsCost: true,
      countsAsLiability: false,
      label: "Confirmed purchase price",
    });
    if (confirmedSavings > 0) {
      values.push({
        amountMinor: dollarsToMinor(confirmedSavings),
        currency: DEFAULT_CURRENCY,
        state: "SAVED",
        valueType: "PRICE_SAVINGS",
        confidence: "HIGH",
        sourceType: "marketplace_listing",
        sourceId: `${record.id}:confirmed-savings`,
        countsAsBenefit: true,
        countsAsCost: false,
        countsAsLiability: false,
        label: "Confirmed marketplace savings",
      });
    }
  }
  return values;
}

export function projectOutcomeValue(record: {
  id: string;
  opportunityId: string;
  valueCaptured: number | null;
  timeInvestedMinutes: number | null;
  outcome: string;
}): FinancialValue | null {
  if (record.valueCaptured == null || record.valueCaptured <= 0) return null;
  const confirmed = ["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED", "WON"].includes(record.outcome);
  return {
    amountMinor: dollarsToMinor(record.valueCaptured),
    currency: DEFAULT_CURRENCY,
    state: confirmed ? "CONFIRMED" : "ESTIMATED",
    valueType: "OTHER",
    confidence: confirmed ? "HIGH" : "MEDIUM",
    sourceType: "opportunity_outcome",
    sourceId: record.id,
    opportunityId: record.opportunityId,
    occurredAt: new Date(),
    countsAsBenefit: true,
    countsAsCost: false,
    countsAsLiability: false,
    label: `Outcome value: ${record.outcome}`,
  };
}
