import type { IndustryCluster } from "./types";
import type { OpportunityCategory } from "@/generated/prisma/client";

export const INDUSTRY_MAPS: IndustryCluster[] = [
  { industry: "construction", slug: "construction", name: "Construction", description: "Grants, equipment financing, contractor rebates, and supplier programs", opportunityCount: 0, topCategories: ["TOOLS_EQUIPMENT", "CONTRACTOR_SUPPLIES", "VEHICLES_TRAILERS", "GRANTS"] },
  { industry: "manufacturing", slug: "manufacturing", name: "Manufacturing", description: "Industrial grants, equipment loans, workforce training, energy incentives", opportunityCount: 0, topCategories: ["GRANTS", "LOANS", "TAX_CREDITS", "BUSINESS_FUNDING"] },
  { industry: "agriculture", slug: "agriculture", name: "Agriculture", description: "USDA programs, rural development, equipment financing", opportunityCount: 0, topCategories: ["GRANTS", "LOANS", "LOCAL_PROGRAMS", "REBATES"] },
  { industry: "healthcare", slug: "healthcare", name: "Healthcare", description: "Practice grants, equipment financing, workforce programs", opportunityCount: 0, topCategories: ["GRANTS", "LOANS", "BUSINESS_FUNDING", "LOCAL_PROGRAMS"] },
  { industry: "technology", slug: "technology", name: "Technology", description: "Startup funding, R&D credits, software discounts", opportunityCount: 0, topCategories: ["GRANTS", "BUSINESS_FUNDING", "TAX_CREDITS", "DISCOUNTS"] },
  { industry: "education", slug: "education", name: "Education", description: "Scholarships, training grants, workforce development", opportunityCount: 0, topCategories: ["GRANTS", "LOCAL_PROGRAMS", "FREEBIES", "DISCOUNTS"] },
  { industry: "transportation", slug: "transportation", name: "Transportation", description: "Fleet incentives, clean vehicle programs, commercial loans", opportunityCount: 0, topCategories: ["VEHICLES_TRAILERS", "REBATES", "LOANS", "TAX_CREDITS"] },
  { industry: "hospitality", slug: "hospitality", name: "Hospitality", description: "Small business grants, energy rebates, local programs", opportunityCount: 0, topCategories: ["GRANTS", "LOCAL_PROGRAMS", "REBATES", "LOANS"] },
  { industry: "professional_services", slug: "professional-services", name: "Professional Services", description: "Business funding, tax credits, professional development", opportunityCount: 0, topCategories: ["BUSINESS_FUNDING", "GRANTS", "TAX_CREDITS", "LOANS"] },
  { industry: "real_estate", slug: "real-estate", name: "Real Estate", description: "Property grants, homebuyer programs, renovation incentives", opportunityCount: 0, topCategories: ["HOUSING_PROPERTY", "GRANTS", "LOANS", "TAX_CREDITS"] },
];

export function getIndustryMap(slug: string): IndustryCluster | undefined {
  return INDUSTRY_MAPS.find((m) => m.slug === slug);
}

export function matchIndustryToCategories(industry: string): OpportunityCategory[] {
  const map = INDUSTRY_MAPS.find((m) => m.slug === industry || m.industry === industry);
  return (map?.topCategories ?? []) as OpportunityCategory[];
}

export function enrichIndustryCounts(
  maps: IndustryCluster[],
  opportunities: { category: OpportunityCategory }[]
): IndustryCluster[] {
  return maps.map((m) => {
    const cats = m.topCategories as OpportunityCategory[];
    const count = opportunities.filter((o) => cats.includes(o.category)).length;
    return { ...m, opportunityCount: count };
  });
}
