import type { OpportunityChainStep } from "./types";
import type { GraphNodeType } from "@/generated/prisma/client";

export interface ChainDefinition {
  slug: string;
  name: string;
  description: string;
  goalType: string;
  steps: OpportunityChainStep[];
}

export const OPPORTUNITY_CHAINS: ChainDefinition[] = [
  {
    slug: "business-formation",
    name: "Business Formation Path",
    description: "From formation to funding and operations",
    goalType: "start_business",
    steps: [
      { order: 0, label: "Business Formation", nodeType: "USER_GOAL", description: "Define business structure and plan" },
      { order: 1, label: "State Registration", nodeType: "DOCUMENT", description: "Register with state authorities" },
      { order: 2, label: "EIN", nodeType: "DOCUMENT", description: "Obtain federal tax ID" },
      { order: 3, label: "Business Bank Account", nodeType: "BANK", description: "Open dedicated business account" },
      { order: 4, label: "Startup Grant", nodeType: "GRANT", description: "Apply for startup funding" },
      { order: 5, label: "Equipment Loan", nodeType: "LOAN", description: "Finance equipment purchases" },
      { order: 6, label: "Supplier Discount", nodeType: "REBATE", description: "Manufacturer or vendor incentives" },
      { order: 7, label: "Tax Credit", nodeType: "TAX_CREDIT", description: "Claim applicable tax credits" },
      { order: 8, label: "Utility Rebate", nodeType: "REBATE", description: "Energy efficiency rebates" },
    ],
  },
  {
    slug: "work-truck",
    name: "Work Truck Purchase Path",
    description: "Funding and incentives for commercial vehicles",
    goalType: "buy_equipment",
    steps: [
      { order: 0, label: "Define Vehicle Needs", nodeType: "USER_GOAL", description: "Specify truck type and use case" },
      { order: 1, label: "Manufacturer Incentive", nodeType: "MANUFACTURER", description: "OEM rebates and promotions" },
      { order: 2, label: "State Clean Vehicle Program", nodeType: "GOVERNMENT_AGENCY", description: "State EV/clean vehicle incentives" },
      { order: 3, label: "Utility Fleet Program", nodeType: "UTILITY", description: "Utility company fleet rebates" },
      { order: 4, label: "Small Business Grant", nodeType: "GRANT", description: "Local business funding" },
      { order: 5, label: "Commercial Loan", nodeType: "LOAN", description: "Fleet or equipment financing" },
      { order: 6, label: "Vehicle Tax Credit", nodeType: "TAX_CREDIT", description: "Federal or state tax credits" },
      { order: 7, label: "Insurance Discount", nodeType: "PROGRAM", description: "Fleet insurance savings" },
    ],
  },
  {
    slug: "energy-efficiency",
    name: "Energy Efficiency Upgrade",
    description: "Reduce energy costs through rebates and credits",
    goalType: "reduce_energy",
    steps: [
      { order: 0, label: "Energy Audit", nodeType: "USER_GOAL", description: "Assess current energy usage" },
      { order: 1, label: "Utility Rebate", nodeType: "UTILITY", description: "Utility company incentives" },
      { order: 2, label: "Federal Tax Credit", nodeType: "TAX_CREDIT", description: "Energy efficiency tax credits" },
      { order: 3, label: "State Program", nodeType: "GOVERNMENT_AGENCY", description: "State energy programs" },
      { order: 4, label: "Manufacturer Rebate", nodeType: "MANUFACTURER", description: "Equipment manufacturer rebates" },
      { order: 5, label: "Financing", nodeType: "LOAN", description: "Green energy financing" },
    ],
  },
];

export function getChainBySlug(slug: string): ChainDefinition | undefined {
  return OPPORTUNITY_CHAINS.find((c) => c.slug === slug);
}

export function getChainsForGoal(goalType: string): ChainDefinition[] {
  return OPPORTUNITY_CHAINS.filter((c) => c.goalType === goalType || goalType === "all");
}
