export type FinancialValueState =
  | "DISCOVERED"
  | "ESTIMATED"
  | "EXPECTED"
  | "APPLIED"
  | "APPROVED"
  | "AWARDED"
  | "RECEIVABLE"
  | "RECEIVED"
  | "SAVED"
  | "CONFIRMED"
  | "REVERSED"
  | "CANCELED"
  | "EXPIRED"
  | "REJECTED"
  | "UNCLASSIFIED_LEGACY";

export type FinancialValueType =
  | "GRANT"
  | "REBATE"
  | "CASH_REWARD"
  | "DISCOUNT"
  | "COUPON"
  | "PRICE_SAVINGS"
  | "TAX_CREDIT"
  | "FUNDING"
  | "LOAN_PROCEEDS"
  | "LOAN_LIABILITY"
  | "ASSET_VALUE"
  | "PURCHASE_COST"
  | "APPLICATION_COST"
  | "TRAVEL_COST"
  | "FEE"
  | "INTEREST_COST"
  | "TIME_COST"
  | "PROJECT_COST"
  | "BUSINESS_INCENTIVE"
  | "UTILITY_INCENTIVE"
  | "REFUND"
  | "OTHER";

export type FinancialConfidence = "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";

export type FinancialSourceType =
  | "income_record"
  | "savings_record"
  | "asset_record"
  | "funding_source"
  | "opportunity"
  | "marketplace_listing"
  | "opportunity_outcome"
  | "financial_event";

export interface FinancialValue {
  amountMinor: bigint;
  currency: string;
  state: FinancialValueState;
  valueType: FinancialValueType;
  confidence: FinancialConfidence;
  sourceType: FinancialSourceType;
  sourceId: string;
  occurredAt?: Date | null;
  confirmedAt?: Date | null;
  evidenceId?: string | null;
  profileId?: string | null;
  projectId?: string | null;
  opportunityId?: string | null;
  countsAsBenefit: boolean;
  countsAsCost: boolean;
  countsAsLiability: boolean;
  label: string;
}

export interface FinancialSummary {
  currency: string;
  estimatedPotentialValue: bigint;
  expectedValue: bigint;
  approvedValue: bigint;
  awardedValue: bigint;
  receivableValue: bigint;
  confirmedMoneyReceived: bigint;
  confirmedMoneySaved: bigint;
  confirmedCosts: bigint;
  confirmedFees: bigint;
  confirmedNetBenefit: bigint;
  estimatedNetPotential: bigint;
  financingSecured: bigint;
  principalLiability: bigint;
  assetValueEstimated: bigint;
  hoursInvested: number;
  confirmedRoiPercent: number | null;
  estimatedRoiPercent: number | null;
  confirmedReturnPerHourMinor: bigint | null;
  estimatedReturnPerHourMinor: bigint | null;
  sourceCount: number;
  confirmedRecordCount: number;
  estimatedRecordCount: number;
  warnings: string[];
  missingInputs: string[];
  calculatedAt: Date;
  version: string;
}

export interface FinancialMetricEvidence {
  metric: string;
  contributingRecords: Array<{
    sourceType: string;
    sourceId: string;
    amountMinor: bigint;
    state: FinancialValueState;
    included: boolean;
    reason: string;
  }>;
}

export type RoiStatus = "OK" | "NO_CONFIRMED_INVESTMENT" | "NO_CONFIRMED_BENEFIT";

export interface CanonicalRoiResult {
  percent: number | null;
  status: RoiStatus;
  netBenefitMinor: bigint;
  investmentMinor: bigint;
  label: "confirmed" | "estimated";
}

export interface ReturnPerHourResult {
  amountMinorPerHour: bigint | null;
  hours: number;
  label: "confirmed" | "estimated";
  status: "OK" | "NO_HOURS_RECORDED";
}
