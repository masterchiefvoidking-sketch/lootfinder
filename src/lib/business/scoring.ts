import type { OpportunityCategory } from "@/generated/prisma/client";
import type { ProfileForMatching } from "@/lib/matching/types";
import { inferDomainFromCategory, inferDomainFromText } from "./domains";

export interface BusinessWealthSignals {
  score: number;
  revenuePotential: number;
  costSavings: number;
  cashFlowImprovement: number;
  implementationEffort: number;
  timeSensitivity: number;
  businessRelevance: number;
  constructionRelevance: number;
  repeatability: number;
  strategicValue: number;
  explanations: string[];
  missingInputs: string[];
}

export interface BusinessScoringInput {
  title: string;
  summary: string;
  category: OpportunityCategory;
  estimatedValue: number;
  effortLevel: string;
  deadline: Date | null;
  upfrontCost?: number;
  repeatability?: number;
  profile?: ProfileForMatching | null;
}

const BUSINESS_CATEGORIES = new Set<OpportunityCategory>([
  "GRANTS",
  "REBATES",
  "TAX_CREDITS",
  "BUSINESS_FUNDING",
  "CONTRACTOR_SUPPLIES",
  "TOOLS_EQUIPMENT",
  "VEHICLES_TRAILERS",
  "MARKETPLACE_DEALS",
  "AUCTIONS",
  "LIQUIDATION",
  "DISCOUNTS",
  "LOANS",
]);

/** Explainable business wealth scoring — extends ranking input, does not replace ranking. */
export function computeBusinessWealthSignals(input: BusinessScoringInput): BusinessWealthSignals {
  const explanations: string[] = [];
  const missingInputs: string[] = [];

  const revenuePotential = BUSINESS_CATEGORIES.has(input.category)
    ? Math.min(100, Math.round((input.estimatedValue / 100000) * 100))
    : 30;
  if (input.estimatedValue <= 0) missingInputs.push("estimated value");

  const costSavings = ["REBATES", "DISCOUNTS", "TAX_CREDITS", "MARKETPLACE_DEALS"].includes(input.category)
    ? Math.min(100, 50 + revenuePotential / 2)
    : 25;

  const cashFlowImprovement = ["LOANS", "BUSINESS_FUNDING", "GRANTS"].includes(input.category)
    ? Math.min(100, 40 + revenuePotential / 3)
    : costSavings / 2;

  const effortMap: Record<string, number> = {
    MINIMAL: 90,
    LOW: 75,
    MEDIUM: 55,
    HIGH: 35,
    EXTREME: 15,
  };
  const implementationEffort = effortMap[input.effortLevel] ?? 50;

  let timeSensitivity = 40;
  if (input.deadline) {
    const days = Math.ceil((input.deadline.getTime() - Date.now()) / (86400000));
    if (days <= 7) timeSensitivity = 95;
    else if (days <= 30) timeSensitivity = 75;
    else if (days <= 90) timeSensitivity = 55;
    explanations.push(`Deadline in ${days} days`);
  } else {
    missingInputs.push("deadline");
  }

  let businessRelevance = BUSINESS_CATEGORIES.has(input.category) ? 70 : 35;
  let constructionRelevance = 30;

  if (input.profile) {
    if (input.profile.profileType === "CONSTRUCTION_BUSINESS") {
      constructionRelevance += 25;
      explanations.push("Construction business profile");
    }
    const text = `${input.title} ${input.summary}`.toLowerCase();
    const interests = [
      ...input.profile.constructionInterests,
      ...input.profile.equipmentNeeds,
      ...input.profile.businessInterests,
      ...(input.profile.trades ?? []),
    ].map((s) => s.toLowerCase());
    for (const interest of interests) {
      if (interest && text.includes(interest)) {
        constructionRelevance = Math.min(100, constructionRelevance + 15);
        explanations.push(`Matches interest: ${interest}`);
        break;
      }
    }
    if (input.profile.preferredCategories.includes(input.category)) {
      businessRelevance = Math.min(100, businessRelevance + 20);
      explanations.push("Preferred category");
    }
  } else {
    missingInputs.push("active profile");
  }

  const domains = [
    ...inferDomainFromCategory(input.category),
    ...inferDomainFromText(`${input.title} ${input.summary}`),
  ];
  if (domains.includes("CONSTRUCTION_INCENTIVE") || domains.includes("GOVERNMENT_CONTRACT")) {
    constructionRelevance = Math.min(100, constructionRelevance + 15);
  }

  const repeatability = Math.min(100, (input.repeatability ?? 5) * 10);
  const strategicValue = Math.round(
    (businessRelevance * 0.3 + constructionRelevance * 0.25 + repeatability * 0.15 + timeSensitivity * 0.15 + revenuePotential * 0.15),
  );

  const score = Math.round(
    revenuePotential * 0.2 +
      costSavings * 0.15 +
      cashFlowImprovement * 0.1 +
      implementationEffort * 0.1 +
      timeSensitivity * 0.15 +
      businessRelevance * 0.15 +
      constructionRelevance * 0.1 +
      strategicValue * 0.05,
  );

  return {
    score,
    revenuePotential,
    costSavings,
    cashFlowImprovement,
    implementationEffort,
    timeSensitivity,
    businessRelevance,
    constructionRelevance,
    repeatability,
    strategicValue,
    explanations,
    missingInputs,
  };
}
