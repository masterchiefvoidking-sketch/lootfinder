"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import { PRESET_FILTERS, filtersToQueryString } from "@/lib/command-center/filters";
import type { OpportunitySearchFilters } from "@/lib/command-center/filters";

export function SearchBar({ basePath = "/" }: { basePath?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [, startTransition] = useTransition();

  const apply = useCallback(
    (filters: Partial<OpportunitySearchFilters>) => {
      const current: OpportunitySearchFilters = { q: params.get("q") ?? undefined };
      const merged = { ...current, ...filters };
      const qs = filtersToQueryString(merged);
      startTransition(() => router.push(`${basePath}${qs ? `?${qs}` : ""}`));
    },
    [basePath, params, router]
  );

  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ q });
        }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search opportunities..."
            className="pl-9"
          />
        </div>
        <Button type="submit" size="sm">
          Search
        </Button>
        {params.toString() && (
          <Button type="button" variant="ghost" size="sm" onClick={() => router.push(basePath)}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </form>
      <div className="flex flex-wrap gap-1.5">
        {PRESET_FILTERS.map((preset) => (
          <Button
            key={preset.id}
            variant="outline"
            size="sm"
            className="text-xs h-7"
            onClick={() => apply(preset.filters)}
          >
            {preset.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
