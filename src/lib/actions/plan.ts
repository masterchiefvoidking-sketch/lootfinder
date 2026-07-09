import type { ScoringInput } from "@/lib/scoring";
import type { RiskDetectionInput } from "@/lib/risk";
import type { EffortLevel } from "@/generated/prisma/client";

export interface ActionPlanInput {
  category: string;
  effortLevel: EffortLevel;
  eligibility: string;
  deadline: Date | null;
  requiresUpfrontFee: boolean;
}

export interface ActionStepDraft {
  order: number;
  title: string;
  description: string;
  isMinimalPath: boolean;
}

export function generateActionPlan(input: ActionPlanInput): ActionStepDraft[] {
  const steps: ActionStepDraft[] = [];
  let order = 1;

  steps.push({
    order: order++,
    title: "Verify the source",
    description: "Confirm this is from an official website or verified organization before sharing any info.",
    isMinimalPath: true,
  });

  if (input.eligibility) {
    steps.push({
      order: order++,
      title: "Check eligibility",
      description: `Review requirements: ${input.eligibility.slice(0, 120)}${input.eligibility.length > 120 ? "..." : ""}`,
      isMinimalPath: true,
    });
  }

  if (input.category === "GRANTS" || input.category === "BUSINESS_FUNDING") {
    steps.push({
      order: order++,
      title: "Gather business documents",
      description: "Prepare EIN, business license, and recent financial statements if applicable.",
      isMinimalPath: false,
    });
  }

  if (input.category === "REBATES" || input.category === "TAX_CREDITS") {
    steps.push({
      order: order++,
      title: "Save proof of purchase",
      description: "Keep receipts, serial numbers, and installation records for rebate submission.",
      isMinimalPath: true,
    });
  }

  if (input.category === "AUCTIONS" || input.category === "MARKETPLACE_DEALS") {
    steps.push({
      order: order++,
      title: "Inspect before bidding",
      description: "Review photos, ask questions, and set a max price before committing.",
      isMinimalPath: true,
    });
  }

  if (!input.requiresUpfrontFee) {
    steps.push({
      order: order++,
      title: "Complete application or purchase",
      description: "Follow the official process — never pay fees to 'unlock' a grant or prize.",
      isMinimalPath: true,
    });
  }

  if (input.deadline) {
    steps.push({
      order: order++,
      title: "Submit before deadline",
      description: `Deadline: ${input.deadline.toLocaleDateString("en-US")}. Set a reminder 2 days early.`,
      isMinimalPath: true,
    });
    steps.push({
      order: order++,
      title: "Track follow-up",
      description: "Note submission date and check status in 1-2 weeks if no confirmation.",
      isMinimalPath: true,
    });
  }

  return steps;
}

export function opportunityToScoringInput(opp: {
  estimatedValue: number;
  effortLevel: EffortLevel;
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  deadline: Date | null;
  competitionLevel: number;
  paperworkBurden: number;
  contractBurden: number;
  upfrontCost: number;
  scamRisk: number;
  repeatability: number;
  category: ScoringInput["category"];
  locationLimits: string;
  eligibility: string;
  summary: string;
}): ScoringInput {
  return {
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    isOfficialSource: opp.isOfficialSource,
    hasVerifiedOrg: opp.hasVerifiedOrg,
    deadline: opp.deadline,
    competitionLevel: opp.competitionLevel,
    paperworkBurden: opp.paperworkBurden,
    contractBurden: opp.contractBurden,
    upfrontCost: opp.upfrontCost,
    scamRisk: opp.scamRisk,
    repeatability: opp.repeatability,
    category: opp.category,
    locationLimits: opp.locationLimits,
    eligibility: opp.eligibility,
    summary: opp.summary,
  };
}

export function opportunityToRiskInput(opp: {
  title: string;
  summary: string;
  estimatedValue: number;
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  requiresUpfrontFee: boolean;
  hasVagueTerms: boolean;
  requiresSensitiveInfo: boolean;
  hasHiddenSubscription: boolean;
  hasLongContract: boolean;
  requiresPersonalGuarantee: boolean;
  predatoryApr: boolean;
  fakeGrantLanguage: boolean;
  upfrontCost: number;
  eligibility: string;
  deadline: Date | null;
  sourceUrl: string | null;
}): RiskDetectionInput {
  return { ...opp };
}
