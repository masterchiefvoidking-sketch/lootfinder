import type { OpportunityCategory } from "@/generated/prisma/client";
import type { SemanticExpansion } from "./types";

const SEMANTIC_MAP: Record<string, { terms: string[]; categories: OpportunityCategory[] }> = {
  "work truck": {
    terms: ["commercial vehicle", "fleet financing", "truck rebate", "commercial auto", "equipment loan", "vehicle tax credit", "manufacturer promotion", "work truck incentive"],
    categories: ["VEHICLES_TRAILERS", "LOANS", "REBATES", "TAX_CREDITS", "BUSINESS_FUNDING"],
  },
  "dump trailer": {
    terms: ["trailer rebate", "equipment financing", "contractor supplies", "dealer incentive"],
    categories: ["VEHICLES_TRAILERS", "REBATES", "CONTRACTOR_SUPPLIES", "TOOLS_EQUIPMENT"],
  },
  "startup funding": {
    terms: ["small business grant", "SBA loan", "startup capital", "business incubator", "seed funding"],
    categories: ["GRANTS", "LOANS", "BUSINESS_FUNDING", "LOCAL_PROGRAMS"],
  },
  "energy incentive": {
    terms: ["utility rebate", "solar credit", "HVAC rebate", "energy efficiency", "weatherization"],
    categories: ["REBATES", "TAX_CREDITS", "LOCAL_PROGRAMS"],
  },
  "homebuyer": {
    terms: ["first-time buyer", "down payment assistance", "housing grant", "mortgage program"],
    categories: ["HOUSING_PROPERTY", "GRANTS", "LOANS", "LOCAL_PROGRAMS"],
  },
  "tool discount": {
    terms: ["contractor supplies", "equipment deal", "manufacturer rebate", "trade discount"],
    categories: ["DISCOUNTS", "TOOLS_EQUIPMENT", "CONTRACTOR_SUPPLIES", "MARKETPLACE_DEALS"],
  },
  "hvac": {
    terms: ["heating cooling rebate", "energy efficiency", "utility incentive", "equipment rebate"],
    categories: ["REBATES", "TAX_CREDITS", "TOOLS_EQUIPMENT"],
  },
  "insurance discount": {
    terms: ["premium reduction", "safety discount", "bundle savings", "loyalty program"],
    categories: ["DISCOUNTS", "LOCAL_PROGRAMS"],
  },
  "veteran": {
    terms: ["veteran owned business", "VA program", "military entrepreneur", "service-disabled"],
    categories: ["GRANTS", "LOANS", "BUSINESS_FUNDING", "LOCAL_PROGRAMS"],
  },
  "nonprofit": {
    terms: ["501c3 grant", "foundation funding", "community program", "charitable"],
    categories: ["GRANTS", "LOCAL_PROGRAMS", "BUSINESS_FUNDING"],
  },
};

export function expandSemanticQuery(query: string): SemanticExpansion {
  const lower = query.toLowerCase();
  const expandedTerms = new Set<string>();
  const matchedCategories = new Set<OpportunityCategory>();
  const matchedKeys: string[] = [];

  for (const [key, config] of Object.entries(SEMANTIC_MAP)) {
    if (lower.includes(key) || config.terms.some((t) => lower.includes(t))) {
      matchedKeys.push(key);
      config.terms.forEach((t) => expandedTerms.add(t));
      config.categories.forEach((c) => matchedCategories.add(c));
    }
  }

  const queryWords = lower.split(/\s+/).filter((w) => w.length > 2);
  for (const word of queryWords) {
    for (const [key, config] of Object.entries(SEMANTIC_MAP)) {
      if (key.includes(word) || word.includes(key.split(" ")[0])) {
        matchedKeys.push(key);
        config.terms.forEach((t) => expandedTerms.add(t));
        config.categories.forEach((c) => matchedCategories.add(c));
      }
    }
  }

  const explanation =
    matchedKeys.length > 0
      ? `Expanded search to include related terms for: ${[...new Set(matchedKeys)].join(", ")}`
      : "Keyword search only — no semantic expansion matched";

  return {
    originalQuery: query,
    expandedTerms: [...expandedTerms],
    matchedCategories: [...matchedCategories],
    explanation,
  };
}

export function semanticMatchScore(haystack: string, expansion: SemanticExpansion): number {
  const text = haystack.toLowerCase();
  let score = 0;
  for (const term of expansion.expandedTerms) {
    if (text.includes(term.toLowerCase())) score += 10;
  }
  return Math.min(100, score);
}
