import type { OpportunityCategory } from "@/generated/prisma/client";
import type { BusinessOpportunityDomain } from "@/generated/prisma/client";

export const BUSINESS_VERSION = "business-wealth-v1";

/** Canonical business opportunity domains — taxonomy only, not scoring logic. */
export const BUSINESS_DOMAINS: Record<
  BusinessOpportunityDomain,
  { label: string; description: string; categories: OpportunityCategory[] }
> = {
  CONSTRUCTION_INCENTIVE: {
    label: "Construction Incentives",
    description: "Utility rebates, weatherization, HVAC, roofing, energy-efficiency programs",
    categories: ["REBATES", "TAX_CREDITS", "LOCAL_PROGRAMS"],
  },
  GOVERNMENT_GRANT: {
    label: "Government Grants",
    description: "Federal, state, county, municipal grants and economic development",
    categories: ["GRANTS", "BUSINESS_FUNDING"],
  },
  GOVERNMENT_CONTRACT: {
    label: "Government Contracts",
    description: "SAM.gov, state procurement, municipal RFPs, public works",
    categories: ["BUSINESS_FUNDING", "CONTRACTOR_SUPPLIES"],
  },
  MANUFACTURER_PROGRAM: {
    label: "Manufacturer Programs",
    description: "Rebates, dealer incentives, contractor rewards, certification programs",
    categories: ["REBATES", "CONTRACTOR_SUPPLIES", "DISCOUNTS"],
  },
  SUPPLIER_PROMOTION: {
    label: "Supplier Promotions",
    description: "Building materials, tools, seasonal promotions from suppliers",
    categories: ["CONTRACTOR_SUPPLIES", "DISCOUNTS", "MARKETPLACE_DEALS"],
  },
  SURPLUS_LIQUIDATION: {
    label: "Surplus & Liquidation",
    description: "Government surplus, auctions, fleet sales, liquidation",
    categories: ["AUCTIONS", "LIQUIDATION", "TOOLS_EQUIPMENT"],
  },
  COMMERCIAL_LEAD: {
    label: "Commercial Leads",
    description: "Bid notices, permit activity, redevelopment announcements",
    categories: ["BUSINESS_FUNDING", "HOUSING_PROPERTY"],
  },
  REAL_ESTATE: {
    label: "Real Estate",
    description: "Tax sales, foreclosures, opportunity zones, surplus land",
    categories: ["HOUSING_PROPERTY", "AUCTIONS"],
  },
  EQUIPMENT: {
    label: "Equipment",
    description: "Heavy equipment, trailers, lifts, fleet vehicles, tools",
    categories: ["TOOLS_EQUIPMENT", "VEHICLES_TRAILERS", "AUCTIONS"],
  },
  MATERIAL: {
    label: "Materials",
    description: "Clearance inventory, closeouts, bulk discounts",
    categories: ["CONTRACTOR_SUPPLIES", "MARKETPLACE_DEALS"],
  },
  FUEL_FLEET: {
    label: "Fuel & Fleet",
    description: "Fleet discounts, fuel programs, EV incentives",
    categories: ["REBATES", "DISCOUNTS", "VEHICLES_TRAILERS"],
  },
  WORKFORCE: {
    label: "Workforce",
    description: "Training grants, apprenticeship, hiring incentives",
    categories: ["GRANTS", "LOCAL_PROGRAMS"],
  },
  INSURANCE: {
    label: "Insurance",
    description: "Premium reduction, safety incentive programs",
    categories: ["LOCAL_PROGRAMS", "DISCOUNTS"],
  },
};

export function inferDomainFromCategory(category: OpportunityCategory): BusinessOpportunityDomain[] {
  const matches: BusinessOpportunityDomain[] = [];
  for (const [domain, meta] of Object.entries(BUSINESS_DOMAINS) as [BusinessOpportunityDomain, (typeof BUSINESS_DOMAINS)[BusinessOpportunityDomain]][]) {
    if (meta.categories.includes(category)) matches.push(domain);
  }
  return matches.length ? matches : ["COMMERCIAL_LEAD"];
}

export function inferDomainFromText(text: string): BusinessOpportunityDomain[] {
  const lower = text.toLowerCase();
  const matches: BusinessOpportunityDomain[] = [];
  if (/rebate|incentive|weatherization|hvac|insulation|siding|roofing|window/.test(lower)) {
    matches.push("CONSTRUCTION_INCENTIVE");
  }
  if (/grant|sba|economic development/.test(lower)) matches.push("GOVERNMENT_GRANT");
  if (/rfp|bid|procurement|sam\.gov|contract/.test(lower)) matches.push("GOVERNMENT_CONTRACT");
  if (/manufacturer|dealer program|contractor reward/.test(lower)) matches.push("MANUFACTURER_PROGRAM");
  if (/surplus|auction|liquidation|fleet sale/.test(lower)) matches.push("SURPLUS_LIQUIDATION");
  if (/equipment|excavator|skid steer|trailer/.test(lower)) matches.push("EQUIPMENT");
  if (/permit|commercial construction|redevelopment/.test(lower)) matches.push("COMMERCIAL_LEAD");
  return [...new Set(matches)];
}
