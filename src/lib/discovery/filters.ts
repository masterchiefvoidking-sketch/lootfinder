import type { OpportunityCategory } from "@/generated/prisma/client";
import type { DiscoverySearchFilters } from "./types";
import { expandSemanticQuery } from "./semantic";
import { parseNaturalLanguageQuery } from "./query-parser";

export function parseDiscoveryFilters(
  params: Record<string, string | string[] | undefined>
): DiscoverySearchFilters {
  const get = (key: string) => {
    const v = params[key];
    return typeof v === "string" ? v : undefined;
  };
  const getNum = (key: string) => {
    const v = get(key);
    return v ? Number(v) : undefined;
  };
  const getBool = (key: string) => get(key) === "true";

  const categories = get("categories")?.split(",").filter(Boolean) as OpportunityCategory[] | undefined;

  return {
    q: get("q"),
    categories,
    country: get("country"),
    state: get("state"),
    county: get("county"),
    city: get("city"),
    maxDistanceMiles: getNum("maxDistanceMiles"),
    industry: get("industry"),
    businessSize: get("businessSize"),
    audience: get("audience") as DiscoverySearchFilters["audience"],
    opportunityType: get("opportunityType"),
    minValue: getNum("minValue"),
    maxValue: getNum("maxValue"),
    confirmedValueOnly: getBool("confirmedValueOnly"),
    deadlineBefore: get("deadlineBefore"),
    deadlineAfter: get("deadlineAfter"),
    maxApplicationMinutes: getNum("maxApplicationMinutes"),
    difficulty: get("difficulty") as DiscoverySearchFilters["difficulty"],
    riskLevel: get("riskLevel") as DiscoverySearchFilters["riskLevel"],
    minTrustRating: getNum("minTrustRating"),
    minApprovalLikelihood: getNum("minApprovalLikelihood"),
    verifiedSourceOnly: getBool("verifiedSourceOnly"),
    noContract: getBool("noContract"),
    renewable: getBool("renewable"),
    recurring: getBool("recurring"),
    oneTime: getBool("oneTime"),
    localOnly: getBool("localOnly"),
    nationalOnly: getBool("nationalOnly"),
    recentlyAdded: getBool("recentlyAdded"),
    recentlyUpdated: getBool("recentlyUpdated"),
    legendaryOnly: getBool("legendaryOnly"),
    minScore: getNum("minScore"),
    page: getNum("page") ?? 1,
    pageSize: getNum("pageSize") ?? 24,
    sortBy: (get("sortBy") as DiscoverySearchFilters["sortBy"]) ?? "relevance",
    sortDir: (get("sortDir") as DiscoverySearchFilters["sortDir"]) ?? "desc",
  };
}

export function filtersToQueryString(filters: DiscoverySearchFilters): string {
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

export interface FilterableOpportunity {
  id: string;
  title: string;
  summary: string;
  category: OpportunityCategory;
  eligibility: string;
  locationLimits: string;
  estimatedValue: number;
  effortLevel: string;
  estimatedTimeMinutes: number;
  riskLevel: string;
  contractBurden: number;
  repeatability: number;
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  sourceTrustLevel?: string;
  lootScore?: number;
  matchScore?: number;
}

export function applyDiscoveryFilters(
  items: FilterableOpportunity[],
  filters: DiscoverySearchFilters
): FilterableOpportunity[] {
  let result = [...items];

  if (filters.q) {
    const parsed = parseNaturalLanguageQuery(filters.q);
    const expansion = expandSemanticQuery(filters.q);
    result = result.filter((item) => {
      const haystack = `${item.title} ${item.summary} ${item.eligibility} ${item.locationLimits}`;
      const keywordMatch =
        parsed.raw === "" ||
        parsed.keywords.some((k) => haystack.toLowerCase().includes(k)) ||
        parsed.phrases.some((p) => haystack.toLowerCase().includes(p));
      const semanticMatch =
        expansion.expandedTerms.some((t) => haystack.toLowerCase().includes(t.toLowerCase())) ||
        expansion.matchedCategories.includes(item.category);
      return keywordMatch || semanticMatch;
    });
  }

  if (filters.categories?.length) {
    result = result.filter((i) => filters.categories!.includes(i.category));
  }
  if (filters.state) {
    result = result.filter((i) => i.locationLimits.toLowerCase().includes(filters.state!.toLowerCase()));
  }
  if (filters.city) {
    result = result.filter((i) => i.locationLimits.toLowerCase().includes(filters.city!.toLowerCase()));
  }
  if (filters.minValue != null) result = result.filter((i) => i.estimatedValue >= filters.minValue!);
  if (filters.maxValue != null) result = result.filter((i) => i.estimatedValue <= filters.maxValue!);
  if (filters.riskLevel) result = result.filter((i) => i.riskLevel === filters.riskLevel);
  if (filters.noContract) result = result.filter((i) => i.contractBurden <= 2);
  if (filters.localOnly) {
    result = result.filter((i) => /local|pickup|county|city/i.test(i.locationLimits));
  }
  if (filters.nationalOnly) {
    result = result.filter((i) => /nationwide|united states|online|federal/i.test(i.locationLimits));
  }
  if (filters.legendaryOnly) result = result.filter((i) => (i.lootScore ?? 0) >= 90);
  if (filters.minScore != null) result = result.filter((i) => (i.lootScore ?? 0) >= filters.minScore!);
  if (filters.verifiedSourceOnly) {
    result = result.filter((i) => i.isOfficialSource && i.hasVerifiedOrg);
  }
  if (filters.minTrustRating != null) {
    const trustMap: Record<string, number> = { VERIFIED: 5, HIGH: 4, MEDIUM: 3, LOW: 2, UNVERIFIED: 1 };
    result = result.filter((i) => (trustMap[i.sourceTrustLevel ?? "MEDIUM"] ?? 3) >= filters.minTrustRating!);
  }
  if (filters.maxApplicationMinutes != null) {
    result = result.filter((i) => i.estimatedTimeMinutes <= filters.maxApplicationMinutes!);
  }
  if (filters.recentlyAdded) {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    result = result.filter((i) => i.createdAt.getTime() >= cutoff);
  }
  if (filters.recentlyUpdated) {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    result = result.filter((i) => i.updatedAt.getTime() >= cutoff);
  }
  if (filters.recurring) result = result.filter((i) => i.repeatability >= 7);
  if (filters.oneTime) result = result.filter((i) => i.repeatability < 4);
  if (filters.deadlineBefore) {
    const before = new Date(filters.deadlineBefore);
    result = result.filter((i) => i.deadline && i.deadline <= before);
  }
  if (filters.deadlineAfter) {
    const after = new Date(filters.deadlineAfter);
    result = result.filter((i) => i.deadline && i.deadline >= after);
  }

  return result;
}
