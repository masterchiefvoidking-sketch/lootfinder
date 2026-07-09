import type {
  ValueStatus,
  IncomeCategory,
  SavingsCategory,
  AssetType,
  BusinessBenefitType,
  WealthGoalType,
  AchievementType,
  TimelinePeriod,
} from "@/generated/prisma/client";

export type { ValueStatus, IncomeCategory, SavingsCategory, AssetType, WealthGoalType, AchievementType, TimelinePeriod };

export interface ROIMetrics {
  estimatedRoi: number;
  confirmedRoi: number;
  estimatedSavings: number;
  confirmedSavings: number;
  moneyEarned: number;
  moneyEarnedConfirmed: number;
  moneySaved: number;
  moneySavedConfirmed: number;
  moneyInvested: number;
  hoursInvested: number;
  applicationsSubmitted: number;
  applicationsWon: number;
  approvalRate: number;
  averageOpportunityValue: number;
  averageTimePerOpportunity: number;
  returnPerHour: number;
  lifetimeValue: number;
  lifetimeValueConfirmed: number;
}

export interface TimelineBucket {
  period: string;
  startDate: Date;
  endDate: Date;
  valueFound: number;
  valueClaimed: number;
  valueConfirmed: number;
  moneySaved: number;
  moneyEarned: number;
  hoursInvested: number;
}

export interface AttributionChain {
  opportunityId: string;
  opportunityTitle: string;
  amount: number;
  status: ValueStatus;
  sourceName: string | null;
  category: string;
  submissionDate: Date | null;
  approvalDate: Date | null;
  paymentDate: Date | null;
  evidenceCount: number;
  type: "income" | "savings" | "asset";
}

export interface OpportunityCostEstimate {
  applicationsAbandoned: number;
  deadlinesMissed: number;
  potentialValueLost: number;
  timeOnUnsuccessful: number;
  label: "estimate";
  disclaimer: string;
}

export interface PerformanceRanking {
  id: string;
  title: string;
  metric: string;
  value: number | string;
  opportunityId?: string;
}

export interface WealthDashboardData {
  metrics: ROIMetrics;
  thisMonth: { earned: number; saved: number; confirmed: number };
  thisYear: { earned: number; saved: number; confirmed: number };
  pendingApplications: number;
  upcomingDeadlines: number;
  legendaryLootCaptured: number;
  topCategories: { category: string; value: number; confirmed: number }[];
  topSources: { sourceId: string; name: string; value: number; confirmed: number }[];
  opportunityCost: OpportunityCostEstimate;
  rankings: {
    highestValue: PerformanceRanking[];
    highestRoi: PerformanceRanking[];
    lowestEffort: PerformanceRanking[];
    bestSource: PerformanceRanking[];
    bestCategory: PerformanceRanking[];
  };
}

export const VALUE_STATUS_LABELS: Record<ValueStatus, string> = {
  ESTIMATED: "Estimated",
  EXPECTED: "Expected",
  CONFIRMED: "Confirmed",
};

export const INCOME_CATEGORY_LABELS: Record<IncomeCategory, string> = {
  GRANT: "Grant Received",
  REBATE_PAID: "Rebate Paid",
  CASH_REWARD: "Cash Reward",
  REFERRAL_BONUS: "Referral Bonus",
  BUSINESS_INCENTIVE: "Business Incentive",
  TAX_REFUND: "Tax Refund",
  GOVERNMENT_ASSISTANCE: "Government Assistance",
  SCHOLARSHIP: "Scholarship",
  INSURANCE_REIMBURSEMENT: "Insurance Reimbursement",
  OTHER: "Other Income",
};

export const SAVINGS_CATEGORY_LABELS: Record<SavingsCategory, string> = {
  COUPON: "Coupon",
  DISCOUNT_CODE: "Discount Code",
  CASHBACK: "Cashback",
  PRICE_DROP: "Price Drop",
  NEGOTIATED_SAVINGS: "Negotiated Savings",
  UTILITY_INCENTIVE: "Utility Incentive",
  ENERGY_REBATE: "Energy Rebate",
  MANUFACTURER_PROMOTION: "Manufacturer Promotion",
  OTHER: "Other Savings",
};

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  VEHICLE: "Vehicle",
  TOOLS: "Tools",
  EQUIPMENT: "Equipment",
  ELECTRONICS: "Electronics",
  FURNITURE: "Furniture",
  BUILDING_MATERIALS: "Building Materials",
  PROPERTY: "Property",
  SOFTWARE_LICENSE: "Software License",
  OTHER: "Other Asset",
};

export const WEALTH_GOAL_LABELS: Record<WealthGoalType, string> = {
  SAVE_AMOUNT: "Save target amount",
  RECEIVE_GRANT: "Receive a grant",
  REDUCE_UTILITY: "Reduce utility costs",
  ACQUIRE_EQUIPMENT: "Acquire equipment",
  FUND_STARTUP: "Fund a startup",
  COMPLETE_APPLICATIONS: "Complete applications",
  EARN_AMOUNT: "Earn target amount",
  CUSTOM: "Custom goal",
};

export const ACHIEVEMENT_LABELS: Record<AchievementType, string> = {
  FIRST_100_SAVED: "First $100 Saved",
  FIRST_GRANT_WON: "First Grant Won",
  FIRST_1000_EARNED: "First $1,000 Earned",
  TEN_SUCCESSFUL_APPLICATIONS: "Ten Successful Applications",
  FIVE_CONSECUTIVE_WINS: "Five Consecutive Wins",
  TEN_THOUSAND_LIFETIME: "$10,000 Lifetime Value",
  HIGHEST_SINGLE_OPPORTUNITY: "Highest Single Opportunity",
  MOST_EFFICIENT_OPPORTUNITY: "Most Efficient Opportunity",
  CUSTOM: "Custom Achievement",
};

export const OPPORTUNITY_COST_DISCLAIMER =
  "These figures are estimates based on incomplete or abandoned opportunities. They are not factual gains or losses.";
