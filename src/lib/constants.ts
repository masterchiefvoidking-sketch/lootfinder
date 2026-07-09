export const CATEGORY_LABELS: Record<string, string> = {
  GRANTS: "Grants",
  LOANS: "Loans",
  REBATES: "Rebates",
  FREEBIES: "Freebies",
  MARKETPLACE_DEALS: "Marketplace Deals",
  AUCTIONS: "Auctions",
  LIQUIDATION: "Liquidation",
  CONTRACTOR_SUPPLIES: "Contractor Supplies",
  BUSINESS_FUNDING: "Business Funding",
  LOCAL_PROGRAMS: "Local Programs",
  TAX_CREDITS: "Tax Credits",
  DISCOUNTS: "Discounts",
  TOOLS_EQUIPMENT: "Tools & Equipment",
  VEHICLES_TRAILERS: "Vehicles & Trailers",
  HOUSING_PROPERTY: "Housing & Property",
};

export const EFFORT_LABELS: Record<string, string> = {
  MINIMAL: "Minimal",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  EXTREME: "Extreme",
};

export const RISK_LABELS: Record<string, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const PIPELINE_LABELS: Record<string, string> = {
  NEW: "New",
  REVIEWED: "Reviewed",
  INTERESTED: "Interested",
  RESEARCHING: "Researching",
  APPLYING: "Applying",
  WAITING: "Waiting",
  WON: "Won",
  LOST: "Lost",
  ARCHIVED: "Archived",
};

/** @deprecated use PIPELINE_LABELS */
export const STATUS_LABELS = PIPELINE_LABELS;

export const PIPELINE_STAGES = Object.keys(PIPELINE_LABELS);
/** @deprecated use PIPELINE_STAGES */
export const SAVED_LOOT_STATUSES = PIPELINE_STAGES;

export const SOURCE_TYPE_LABELS: Record<string, string> = {
  GOVERNMENT: "Government",
  STATE_GRANT_PORTAL: "State Grant Portal",
  LOCAL_PROGRAM: "Local Program",
  SBA: "SBA",
  BANK: "Bank",
  CREDIT_UNION: "Credit Union",
  REBATE_PORTAL: "Rebate Portal",
  MANUFACTURER: "Manufacturer",
  TOOL_RETAILER: "Tool Retailer",
  AUCTION_SITE: "Auction Site",
  FACEBOOK_MARKETPLACE: "Facebook Marketplace",
  CRAIGSLIST: "Craigslist",
  GOVDEALS: "GovDeals",
  LIQUIDATION_PLATFORM: "Liquidation Platform",
  COUPON_SITE: "Coupon Site",
  UTILITY_REBATE: "Utility Rebate",
  MANUAL_IMPORT: "Manual Import",
  OTHER: "Other",
};

export const ALERT_TYPE_LABELS: Record<string, string> = {
  HIGH_SCORE: "High Score Found",
  DEADLINE_SOON: "Deadline Soon",
  PRICE_DROPPED: "Price Dropped",
  SIMILAR_DEAL: "Similar Deal",
  GRANT_WINDOW: "Grant Window Opened",
  AUCTION_ENDING: "Auction Ending",
  REBATE_EXPIRING: "Rebate Expiring",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS);
export const EFFORT_LEVELS = Object.keys(EFFORT_LABELS);

export const COLLECTION_METHOD_LABELS: Record<string, string> = {
  MANUAL: "Manual",
  OFFICIAL_API: "Official API",
  RSS_FEED: "RSS Feed",
  CSV_DOWNLOAD: "CSV Download",
  GOVERNMENT_DATASET: "Government Dataset",
  MANUAL_IMPORT: "Manual Import",
  EMAIL_NEWSLETTER: "Email / Newsletter",
  BROWSER_PASTE: "Browser Paste",
  SAVED_SEARCH_URL: "Saved Search URL",
  SCRAPING: "Scraping (Blocked)",
};

export const IMPORT_METHOD_LABELS: Record<string, string> = {
  MANUAL_ADD: "Manual Add",
  URL_CAPTURE: "URL Capture",
  CSV_IMPORT: "CSV Import",
  NEWSLETTER_PASTE: "Newsletter Paste",
  JSON_IMPORT: "JSON Import",
  SAVED_SEARCH: "Saved Search",
};

export const IMPORT_STATUS_LABELS: Record<string, string> = {
  IMPORTED: "Imported",
  NEEDS_REVIEW: "Needs Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  DUPLICATE: "Duplicate",
  SCAM_BAD_SOURCE: "Scam / Bad Source",
};

export const TRUST_LEVEL_LABELS: Record<string, string> = {
  VERIFIED: "Verified",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  UNVERIFIED: "Unverified",
};

export const PROFILE_TYPE_LABELS: Record<string, string> = {
  PERSONAL: "Personal",
  CONSTRUCTION_BUSINESS: "Construction Business",
  PROPERTY_REAL_ESTATE: "Property / Real Estate",
  FAMILY_HOME: "Family / Home",
  FUTURE_COMPANY: "Future Company",
};

export const MATCH_LABELS = [
  "Perfect Fit",
  "Strong Fit",
  "Possible Fit",
  "Weak Fit",
  "Not a Fit",
] as const;

export const UPDATE_FREQUENCY_LABELS: Record<string, string> = {
  REALTIME: "Realtime",
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  MANUAL: "Manual",
  ON_DEMAND: "On Demand",
};
