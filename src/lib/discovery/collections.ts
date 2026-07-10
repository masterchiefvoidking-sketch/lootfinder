import type { CollectionDefinition } from "./types";
import type { OpportunityCategory } from "@/generated/prisma/client";

export const CURATED_COLLECTIONS: CollectionDefinition[] = [
  { slug: "best-this-week", name: "Best This Week", description: "Top-scoring opportunities added this week", icon: "star", filter: { recentlyAdded: true, minScore: 75 } },
  { slug: "recently-opened", name: "Recently Opened", description: "Newly published opportunities", icon: "sparkles", filter: { recentlyAdded: true } },
  { slug: "closing-soon", name: "Closing Soon", description: "Deadlines within 14 days", icon: "clock", filter: {} },
  { slug: "highest-value", name: "Highest Value", description: "Opportunities with the biggest estimated value", icon: "trending-up", filter: { minValue: 1000, sortBy: "value" } },
  { slug: "lowest-effort", name: "Lowest Effort", description: "Quick wins under 30 minutes", icon: "zap", filter: { maxApplicationMinutes: 30, sortBy: "effort" } },
  { slug: "construction", name: "Construction", description: "Grants, rebates, and deals for contractors", icon: "hammer", filter: { categories: ["TOOLS_EQUIPMENT", "CONTRACTOR_SUPPLIES", "VEHICLES_TRAILERS"] as OpportunityCategory[] } },
  { slug: "homeowners", name: "Homeowners", description: "Property, energy, and home improvement programs", icon: "home", filter: { categories: ["HOUSING_PROPERTY", "REBATES", "TAX_CREDITS"] as OpportunityCategory[] } },
  { slug: "small-business", name: "Small Business", description: "Funding and incentives for small businesses", icon: "building", filter: { categories: ["GRANTS", "LOANS", "BUSINESS_FUNDING", "LOCAL_PROGRAMS"] as OpportunityCategory[] } },
  { slug: "veterans", name: "Veterans", description: "Programs for veterans and service members", icon: "shield", filter: { q: "veteran military VA service" } },
  { slug: "students", name: "Students", description: "Scholarships and educational programs", icon: "graduation-cap", filter: { q: "scholarship student education training" } },
  { slug: "nonprofits", name: "Nonprofits", description: "Grants and programs for nonprofit organizations", icon: "heart", filter: { q: "nonprofit 501c3 foundation charitable" } },
  { slug: "energy", name: "Energy", description: "Utility rebates and energy efficiency incentives", icon: "bolt", filter: { q: "energy solar HVAC utility efficiency rebate" } },
  { slug: "technology", name: "Technology", description: "Software discounts and tech incentives", icon: "cpu", filter: { q: "software technology digital startup tech" } },
  { slug: "healthcare", name: "Healthcare", description: "Healthcare programs and incentives", icon: "heart-pulse", filter: { q: "healthcare medical clinic wellness" } },
  { slug: "agriculture", name: "Agriculture", description: "Farm and agricultural programs", icon: "wheat", filter: { q: "agriculture farm rural crop livestock" } },
  { slug: "manufacturing", name: "Manufacturing", description: "Manufacturing grants and equipment programs", icon: "factory", filter: { q: "manufacturing industrial production equipment" } },
  { slug: "women-owned", name: "Women-Owned Businesses", description: "Programs for women entrepreneurs", icon: "users", filter: { q: "women-owned woman entrepreneur female business" } },
  { slug: "minority-business", name: "Minority Business Programs", description: "MBE and diversity business programs", icon: "globe", filter: { q: "minority MBE diversity disadvantaged business enterprise" } },
  { slug: "rural", name: "Rural Programs", description: "Rural development and agricultural funding", icon: "trees", filter: { q: "rural USDA farm county agricultural" } },
  { slug: "urban", name: "Urban Programs", description: "City and metropolitan area programs", icon: "building-2", filter: { q: "urban city metropolitan downtown" } },
  { slug: "first-time-homebuyers", name: "First-Time Homebuyers", description: "Down payment assistance and buyer programs", icon: "key", filter: { q: "first-time homebuyer down payment mortgage assistance" } },
  { slug: "startups", name: "Startups", description: "Early-stage funding and incubator programs", icon: "rocket", filter: { q: "startup seed incubator accelerator launch" } },
  { slug: "growing-businesses", name: "Growing Businesses", description: "Expansion capital and growth incentives", icon: "trending-up", filter: { q: "expansion growth scale hiring workforce development" } },
];

export function getCollectionBySlug(slug: string): CollectionDefinition | undefined {
  return CURATED_COLLECTIONS.find((c) => c.slug === slug);
}

export function getCollectionSlugs(): string[] {
  return CURATED_COLLECTIONS.map((c) => c.slug);
}
