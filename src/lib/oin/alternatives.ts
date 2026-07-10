import type { AlternativeSuggestion } from "./types";
import type { OpportunityCategory, RelationshipConfidence } from "@/generated/prisma/client";

export interface OpportunityForAlternatives {
  id: string;
  title: string;
  category: OpportunityCategory;
  estimatedValue: number;
  deadline: Date | null;
  summary: string;
  locationLimits: string;
}

const CATEGORY_ALTERNATIVES: Record<OpportunityCategory, OpportunityCategory[]> = {
  GRANTS: ["LOANS", "BUSINESS_FUNDING", "LOCAL_PROGRAMS", "REBATES"],
  LOANS: ["GRANTS", "BUSINESS_FUNDING", "TAX_CREDITS"],
  REBATES: ["TAX_CREDITS", "DISCOUNTS", "BUSINESS_FUNDING"],
  TAX_CREDITS: ["REBATES", "GRANTS", "LOCAL_PROGRAMS"],
  BUSINESS_FUNDING: ["GRANTS", "LOANS", "LOCAL_PROGRAMS"],
  LOCAL_PROGRAMS: ["GRANTS", "REBATES", "BUSINESS_FUNDING"],
  FREEBIES: ["DISCOUNTS", "REBATES"],
  MARKETPLACE_DEALS: ["AUCTIONS", "LIQUIDATION", "DISCOUNTS"],
  AUCTIONS: ["MARKETPLACE_DEALS", "LIQUIDATION"],
  LIQUIDATION: ["AUCTIONS", "MARKETPLACE_DEALS"],
  CONTRACTOR_SUPPLIES: ["TOOLS_EQUIPMENT", "DISCOUNTS", "REBATES"],
  TOOLS_EQUIPMENT: ["CONTRACTOR_SUPPLIES", "VEHICLES_TRAILERS", "REBATES"],
  VEHICLES_TRAILERS: ["LOANS", "REBATES", "TAX_CREDITS"],
  HOUSING_PROPERTY: ["LOANS", "GRANTS", "LOCAL_PROGRAMS", "TAX_CREDITS"],
  DISCOUNTS: ["REBATES", "FREEBIES", "MARKETPLACE_DEALS"],
};

export function findAlternatives(
  primary: OpportunityForAlternatives,
  candidates: OpportunityForAlternatives[],
  reason: "expired" | "unavailable" | "similar" = "similar"
): AlternativeSuggestion[] {
  const altCategories = CATEGORY_ALTERNATIVES[primary.category] ?? [];
  const now = Date.now();

  const scored = candidates
    .filter((c) => c.id !== primary.id)
    .map((c) => {
      let confidence: RelationshipConfidence = "POSSIBLE";
      let explanation = "";
      let matchReason = reason;

      if (c.category === primary.category) {
        confidence = "LIKELY";
        explanation = `Same category (${primary.category}) with comparable purpose`;
      } else if (altCategories.includes(c.category)) {
        confidence = "LIKELY";
        explanation = `Alternative funding type: ${c.category} instead of ${primary.category}`;
      } else {
        explanation = `Related opportunity in ${c.category}`;
      }

      if (primary.deadline && primary.deadline.getTime() < now && c.deadline && c.deadline.getTime() > now) {
        confidence = "CONFIRMED";
        matchReason = "expired";
        explanation = `Replaces expired program with current ${c.category} opportunity`;
      }

      const valueRatio = primary.estimatedValue > 0 ? c.estimatedValue / primary.estimatedValue : 0;
      if (valueRatio >= 0.5 && valueRatio <= 2) {
        if (confidence === "POSSIBLE") confidence = "LIKELY";
        explanation += `. Similar value range ($${c.estimatedValue.toLocaleString()})`;
      }

      const locationMatch =
        !primary.locationLimits ||
        c.locationLimits.toLowerCase().includes(primary.locationLimits.toLowerCase().split(" ")[0]) ||
        c.locationLimits.includes("nationwide") ||
        c.locationLimits.includes("United States");

      if (locationMatch && confidence === "POSSIBLE") confidence = "LIKELY";

      return {
        opportunityId: c.id,
        title: c.title,
        reason: matchReason,
        confidence,
        explanation,
        category: c.category,
        estimatedValue: c.estimatedValue,
        score: (confidence === "CONFIRMED" ? 3 : confidence === "LIKELY" ? 2 : 1) + (locationMatch ? 1 : 0),
      };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 6).map(({ score: _, ...rest }) => rest);
}

export function explainAlternative(
  primary: OpportunityForAlternatives,
  alternative: OpportunityForAlternatives
): string {
  if (primary.category === alternative.category) {
    return `Both are ${primary.category.replace(/_/g, " ").toLowerCase()} programs with similar eligibility`;
  }
  const alts = CATEGORY_ALTERNATIVES[primary.category] ?? [];
  if (alts.includes(alternative.category)) {
    return `When ${primary.category.replace(/_/g, " ").toLowerCase()} is unavailable, ${alternative.category.replace(/_/g, " ").toLowerCase()} is a common alternative path`;
  }
  return `Related opportunity that may achieve similar goals through a different program type`;
}
