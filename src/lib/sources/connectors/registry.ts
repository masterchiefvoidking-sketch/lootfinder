import type { CollectionMethod, OpportunityCategory } from "@/generated/prisma/client";

export type ParserType =
  | "manual"
  | "csv"
  | "rss"
  | "json_api"
  | "newsletter_text"
  | "url_capture"
  | "none";

export interface SourceConnector {
  id: string;
  name: string;
  category: OpportunityCategory;
  collectionMethod: CollectionMethod;
  allowedFrequency: string;
  parserType: ParserType;
  outputFields: string[];
  riskNotes: string;
  enabled: boolean;
  termsUrl?: string;
  homepageUrl?: string;
}

export const SOURCE_CONNECTORS: SourceConnector[] = [
  {
    id: "grants-gov",
    name: "Grants.gov",
    category: "GRANTS",
    collectionMethod: "OFFICIAL_API",
    allowedFrequency: "Daily",
    parserType: "json_api",
    outputFields: ["title", "summary", "deadline", "eligibility", "sourceUrl"],
    riskNotes: "Use official API only. No scraping.",
    enabled: false,
    termsUrl: "https://www.grants.gov",
    homepageUrl: "https://www.grants.gov",
  },
  {
    id: "sba-resources",
    name: "SBA.gov Resources",
    category: "BUSINESS_FUNDING",
    collectionMethod: "RSS_FEED",
    allowedFrequency: "Weekly",
    parserType: "rss",
    outputFields: ["title", "summary", "sourceUrl"],
    riskNotes: "RSS/public feeds only.",
    enabled: false,
    homepageUrl: "https://www.sba.gov",
  },
  {
    id: "govdeals-saved-search",
    name: "GovDeals Saved Search",
    category: "AUCTIONS",
    collectionMethod: "SAVED_SEARCH_URL",
    allowedFrequency: "Manual check",
    parserType: "url_capture",
    outputFields: ["title", "sourceUrl", "estimatedValue"],
    riskNotes: "User checks saved search URL manually. No automated scraping.",
    enabled: true,
    homepageUrl: "https://www.govdeals.com",
  },
  {
    id: "utility-rebate-csv",
    name: "Utility Rebate CSV",
    category: "REBATES",
    collectionMethod: "CSV_DOWNLOAD",
    allowedFrequency: "Monthly",
    parserType: "csv",
    outputFields: ["title", "category", "value", "deadline", "location", "eligibility", "description", "url"],
    riskNotes: "Import official downloadable CSV only.",
    enabled: true,
  },
  {
    id: "manufacturer-promo-paste",
    name: "Manufacturer Promo Newsletter",
    category: "DISCOUNTS",
    collectionMethod: "EMAIL_NEWSLETTER",
    allowedFrequency: "On receipt",
    parserType: "newsletter_text",
    outputFields: ["title", "summary", "sourceUrl", "deadline"],
    riskNotes: "User pastes newsletter text. No mailbox access.",
    enabled: true,
  },
  {
    id: "manual-url-capture",
    name: "Manual URL Capture",
    category: "FREEBIES",
    collectionMethod: "BROWSER_PASTE",
    allowedFrequency: "On demand",
    parserType: "url_capture",
    outputFields: ["title", "sourceUrl", "summary"],
    riskNotes: "User pastes URL and adds summary manually.",
    enabled: true,
  },
  {
    id: "local-gov-dataset",
    name: "Local Government Open Data",
    category: "LOCAL_PROGRAMS",
    collectionMethod: "GOVERNMENT_DATASET",
    allowedFrequency: "Monthly",
    parserType: "csv",
    outputFields: ["title", "description", "url", "location", "eligibility"],
    riskNotes: "Use official open data portals and CSV exports.",
    enabled: false,
  },
  {
    id: "craigslist-saved-search",
    name: "Craigslist Saved Search",
    category: "MARKETPLACE_DEALS",
    collectionMethod: "SAVED_SEARCH_URL",
    allowedFrequency: "Manual check",
    parserType: "url_capture",
    outputFields: ["title", "sourceUrl", "estimatedValue"],
    riskNotes: "Saved search URL for manual review. No scraping or bots.",
    enabled: true,
  },
  {
    id: "blocked-scraper-example",
    name: "Generic Web Scraper",
    category: "FREEBIES",
    collectionMethod: "SCRAPING",
    allowedFrequency: "N/A",
    parserType: "none",
    outputFields: [],
    riskNotes: "BLOCKED — scraping without explicit permission is not allowed.",
    enabled: false,
  },
];

export function getConnector(id: string): SourceConnector | undefined {
  return SOURCE_CONNECTORS.find((c) => c.id === id);
}

export function getEnabledConnectors(): SourceConnector[] {
  return SOURCE_CONNECTORS.filter((c) => c.enabled);
}

export function isCollectionMethodAllowed(method: CollectionMethod): boolean {
  if (method === "SCRAPING") return false;
  return true;
}

export function getConnectorsByCategory(category: OpportunityCategory): SourceConnector[] {
  return SOURCE_CONNECTORS.filter((c) => c.category === category);
}
