import type { CollectionMethod, OpportunityCategory } from "@/generated/prisma/client";
import { isCollectionMethodAllowed } from "@/lib/sources/connectors/registry";

const VALID_CATEGORIES = new Set<string>([
  "GRANTS", "LOANS", "REBATES", "FREEBIES", "MARKETPLACE_DEALS", "AUCTIONS",
  "LIQUIDATION", "CONTRACTOR_SUPPLIES", "BUSINESS_FUNDING", "LOCAL_PROGRAMS",
  "TAX_CREDITS", "DISCOUNTS", "TOOLS_EQUIPMENT", "VEHICLES_TRAILERS", "HOUSING_PROPERTY",
]);

export interface SourceInput {
  name: string;
  url?: string | null;
  category?: OpportunityCategory | null;
  collectionMethod: CollectionMethod;
  geographicScope?: string;
  termsRules?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateSourceInput(input: SourceInput): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.name || input.name.trim().length < 2) {
    errors.push("Source name is required");
  }

  if (!isCollectionMethodAllowed(input.collectionMethod)) {
    errors.push(`Collection method "${input.collectionMethod}" is not allowed. Scraping is blocked.`);
  }

  if (input.collectionMethod === "SCRAPING") {
    errors.push("Automated scraping is blocked unless explicitly permitted by site terms");
  }

  if (input.url) {
    try {
      new URL(input.url);
    } catch {
      errors.push("Source URL is invalid");
    }
  } else if (["OFFICIAL_API", "RSS_FEED", "SAVED_SEARCH_URL"].includes(input.collectionMethod)) {
    warnings.push("URL recommended for this collection method");
  }

  if (input.category && !VALID_CATEGORIES.has(input.category)) {
    errors.push("Invalid source category");
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateImportMethodAllowed(method: CollectionMethod): boolean {
  return isCollectionMethodAllowed(method);
}

export function mapCategoryInput(value: string): OpportunityCategory | null {
  const upper = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  const aliases: Record<string, OpportunityCategory> = {
    GRANT: "GRANTS",
    GRANTS: "GRANTS",
    LOAN: "LOANS",
    LOANS: "LOANS",
    REBATE: "REBATES",
    REBATES: "REBATES",
    FREEBIE: "FREEBIES",
    FREEBIES: "FREEBIES",
    MARKETPLACE: "MARKETPLACE_DEALS",
    MARKETPLACE_DEALS: "MARKETPLACE_DEALS",
    AUCTION: "AUCTIONS",
    AUCTIONS: "AUCTIONS",
    LIQUIDATION: "LIQUIDATION",
    CONTRACTOR: "CONTRACTOR_SUPPLIES",
    CONTRACTOR_SUPPLIES: "CONTRACTOR_SUPPLIES",
    BUSINESS_FUNDING: "BUSINESS_FUNDING",
    FUNDING: "BUSINESS_FUNDING",
    LOCAL: "LOCAL_PROGRAMS",
    LOCAL_PROGRAMS: "LOCAL_PROGRAMS",
    TAX_CREDIT: "TAX_CREDITS",
    TAX_CREDITS: "TAX_CREDITS",
    DISCOUNT: "DISCOUNTS",
    DISCOUNTS: "DISCOUNTS",
    TOOLS: "TOOLS_EQUIPMENT",
    TOOLS_EQUIPMENT: "TOOLS_EQUIPMENT",
    VEHICLES: "VEHICLES_TRAILERS",
    VEHICLES_TRAILERS: "VEHICLES_TRAILERS",
    HOUSING: "HOUSING_PROPERTY",
    HOUSING_PROPERTY: "HOUSING_PROPERTY",
  };
  return aliases[upper] ?? null;
}
