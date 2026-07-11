import type { SearchContext, SavedSearchNotificationMode, SearchSortField, SearchExecutionStatus } from "@/generated/prisma/client";
import { FILTER_SCHEMA_VERSION } from "./version";

export type { SearchContext, SavedSearchNotificationMode, SearchSortField, SearchExecutionStatus };

export interface SearchFilterDefinition {
  version: typeof FILTER_SCHEMA_VERSION;
  categories?: string[];
  opportunityTypes?: string[];
  locations?: {
    country?: string;
    state?: string;
    county?: string;
    city?: string;
    postalCode?: string;
    radiusMiles?: number;
  };
  minimumValueMinor?: number;
  maximumValueMinor?: number;
  currency?: string;
  minimumLootScore?: number;
  minimumProfileMatch?: number;
  minimumVerificationConfidence?: number;
  priorities?: string[];
  statuses?: string[];
  sourceTrustLevels?: string[];
  deadline?: {
    from?: string;
    to?: string;
    includeUnknown?: boolean;
  };
  maximumEffortMinutes?: number;
  maximumRiskLevel?: string;
  verifiedOnly?: boolean;
  activeOnly?: boolean;
  noContractOnly?: boolean;
  localOnly?: boolean;
  tags?: string[];
  excludedCategories?: string[];
  excludedSources?: string[];
}

export interface SearchSortDefinition {
  field: SearchSortField;
  direction: "asc" | "desc";
}

export interface CanonicalSavedSearchRecord {
  id: string;
  userId: string;
  profileId: string | null;
  name: string;
  description: string;
  context: SearchContext;
  queryText: string;
  filters: SearchFilterDefinition;
  sort: SearchSortDefinition;
  isActive: boolean;
  includeInDiscovery: boolean;
  notificationMode: SavedSearchNotificationMode;
  lastExecutedAt: Date | null;
  lastSuccessfulAt: Date | null;
  lastResultCount: number | null;
  nextReviewAt: Date | null;
  migrationWarning: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SearchExecutionRecord {
  id: string;
  userId: string;
  savedSearchId: string | null;
  context: SearchContext;
  queryText: string;
  filtersSnapshot: SearchFilterDefinition;
  sortSnapshot: SearchSortDefinition;
  status: SearchExecutionStatus;
  resultCount: number | null;
  startedAt: Date;
  completedAt: Date | null;
  errorCode: string | null;
  errorSummary: string | null;
}

export interface ExecuteSavedSearchResult {
  execution: SearchExecutionRecord;
  items: Array<{ id: string; title: string; rankScore: number }>;
  total: number;
  cursor?: string | null;
}

export const DEFAULT_SORT: SearchSortDefinition = { field: "USER_RANK", direction: "desc" };

export function emptyFilters(): SearchFilterDefinition {
  return { version: FILTER_SCHEMA_VERSION };
}
