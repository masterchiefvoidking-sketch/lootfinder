"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SEARCH_CATEGORY_LABELS } from "@/lib/discovery/types";
import type { OpportunityCategory } from "@/generated/prisma/client";

const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "match", label: "Profile Match" },
  { value: "score", label: "Loot Score" },
  { value: "value", label: "Value" },
  { value: "deadline", label: "Deadline" },
  { value: "freshness", label: "Recently Updated" },
  { value: "effort", label: "Lowest Effort" },
];

export function DiscoveryFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  function apply(filters: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(filters)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    router.push(`/discover?${params.toString()}`);
  }

  function toggleBool(key: string) {
    const current = searchParams.get(key) === "true";
    apply({ [key]: current ? "" : "true" });
  }

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <h3 className="text-sm font-semibold">Filters</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          defaultValue={searchParams.get("categories") ?? ""}
          onChange={(e) => apply({ categories: e.target.value })}
        >
          <option value="">All Categories</option>
          {Object.entries(SEARCH_CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          defaultValue={searchParams.get("sortBy") ?? "relevance"}
          onChange={(e) => apply({ sortBy: e.target.value })}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Min value ($)"
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          defaultValue={searchParams.get("minValue") ?? ""}
          onBlur={(e) => apply({ minValue: e.target.value })}
        />
        <input
          type="text"
          placeholder="State / location"
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          defaultValue={searchParams.get("state") ?? ""}
          onBlur={(e) => apply({ state: e.target.value })}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: "legendaryOnly", label: "Legendary Loot" },
          { key: "localOnly", label: "Local Only" },
          { key: "nationalOnly", label: "National" },
          { key: "noContract", label: "No Contract" },
          { key: "verifiedSourceOnly", label: "Verified Source" },
          { key: "recentlyAdded", label: "Recently Added" },
          { key: "recentlyUpdated", label: "Recently Updated" },
        ].map(({ key, label }) => (
          <Button
            key={key}
            variant={searchParams.get(key) === "true" ? "default" : "outline"}
            size="sm"
            className="text-xs h-7"
            onClick={() => toggleBool(key)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
