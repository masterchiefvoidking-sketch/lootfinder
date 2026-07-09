import type { OpportunityCategory, PipelineStage, RiskLevel } from "@/generated/prisma/client";

export interface OpportunitySearchFilters {
  q?: string;
  category?: OpportunityCategory;
  categories?: OpportunityCategory[];
  sourceId?: string;
  location?: string;
  minValue?: number;
  maxValue?: number;
  deadlineBefore?: string;
  deadlineAfter?: string;
  riskLevel?: RiskLevel;
  status?: PipelineStage;
  statuses?: PipelineStage[];
  tags?: string[];
  minScore?: number;
  legendaryOnly?: boolean;
  localOnly?: boolean;
  nationalOnly?: boolean;
  noContracts?: boolean;
  under15Min?: boolean;
  expiresThisWeek?: boolean;
  newToday?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: "match" | "score" | "value" | "deadline" | "created";
  sortDir?: "asc" | "desc";
}

export const PRESET_FILTERS: { id: string; label: string; filters: Partial<OpportunitySearchFilters> }[] = [
  { id: "legendary", label: "Legendary Loot", filters: { legendaryOnly: true } },
  { id: "construction", label: "Construction", filters: { categories: ["TOOLS_EQUIPMENT", "CONTRACTOR_SUPPLIES", "VEHICLES_TRAILERS"] } },
  { id: "business", label: "Business", filters: { categories: ["GRANTS", "LOANS", "BUSINESS_FUNDING", "LOCAL_PROGRAMS"] } },
  { id: "government", label: "Government", filters: { q: "government official SBA federal state" } },
  { id: "local", label: "Local Only", filters: { localOnly: true } },
  { id: "national", label: "National", filters: { nationalOnly: true } },
  { id: "no-contracts", label: "No Contracts", filters: { noContracts: true } },
  { id: "quick", label: "Under 15 Minutes", filters: { under15Min: true } },
  { id: "high-value", label: "> $1,000 Value", filters: { minValue: 1000 } },
  { id: "expires-week", label: "Expires This Week", filters: { expiresThisWeek: true } },
  { id: "new-today", label: "New Today", filters: { newToday: true } },
];

export function parseFiltersFromSearchParams(params: Record<string, string | string[] | undefined>): OpportunitySearchFilters {
  const get = (key: string) => {
    const v = params[key];
    return typeof v === "string" ? v : undefined;
  };
  const getNum = (key: string) => {
    const v = get(key);
    return v ? Number(v) : undefined;
  };
  const getBool = (key: string) => get(key) === "true";

  return {
    q: get("q"),
    category: get("category") as OpportunityCategory | undefined,
    sourceId: get("sourceId"),
    location: get("location"),
    minValue: getNum("minValue"),
    maxValue: getNum("maxValue"),
    riskLevel: get("riskLevel") as RiskLevel | undefined,
    status: get("status") as PipelineStage | undefined,
    minScore: getNum("minScore"),
    legendaryOnly: getBool("legendaryOnly"),
    localOnly: getBool("localOnly"),
    nationalOnly: getBool("nationalOnly"),
    noContracts: getBool("noContracts"),
    under15Min: getBool("under15Min"),
    expiresThisWeek: getBool("expiresThisWeek"),
    newToday: getBool("newToday"),
    page: getNum("page") ?? 1,
    pageSize: getNum("pageSize") ?? 24,
    sortBy: (get("sortBy") as OpportunitySearchFilters["sortBy"]) ?? "match",
    sortDir: (get("sortDir") as OpportunitySearchFilters["sortDir"]) ?? "desc",
    tags: get("tags")?.split(",").filter(Boolean),
  };
}

export function filtersToQueryString(filters: OpportunitySearchFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(","));
    } else if (typeof value === "boolean") {
      if (value) params.set(key, "true");
    } else {
      params.set(key, String(value));
    }
  }
  return params.toString();
}
