import type { SearchFilterDefinition, SearchSortDefinition } from "./types";
import { FILTER_SCHEMA_VERSION } from "./version";

function stripEmpty<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === "object" && !Array.isArray(v)) {
      const nested = stripEmpty(v as Record<string, unknown>);
      if (Object.keys(nested).length > 0) out[k] = nested;
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

export function serializeFilters(filters: SearchFilterDefinition): string {
  const normalized = stripEmpty({ ...filters, version: FILTER_SCHEMA_VERSION });
  const ordered = JSON.stringify(normalized, Object.keys(normalized).sort());
  return ordered;
}

export function serializeSort(sort: SearchSortDefinition): string {
  return JSON.stringify({ field: sort.field, direction: sort.direction });
}

export function dedupeKey(input: {
  userId: string;
  profileId?: string | null;
  context: string;
  queryText?: string | null;
  filters: SearchFilterDefinition;
  sort: SearchSortDefinition;
}): string {
  return [
    input.userId,
    input.profileId ?? "",
    input.context,
    (input.queryText ?? "").trim().toLowerCase(),
    serializeFilters(input.filters),
    serializeSort(input.sort),
  ].join("|");
}
