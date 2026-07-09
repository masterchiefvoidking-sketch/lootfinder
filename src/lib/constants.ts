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

export const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  WORTH_REVIEWING: "Worth Reviewing",
  APPLY: "Apply",
  WAITING: "Waiting",
  WON: "Won",
  LOST: "Lost",
  REJECTED: "Rejected",
  IGNORE: "Ignore",
  SCAM_BAD_DEAL: "Scam / Bad Deal",
};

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
export const SAVED_LOOT_STATUSES = Object.keys(STATUS_LABELS);
