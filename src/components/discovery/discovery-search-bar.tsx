"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import { filtersToQueryString } from "@/lib/discovery/filters";
import type { DiscoverySearchFilters } from "@/lib/discovery/types";

interface DiscoverySearchBarProps {
  basePath?: string;
  suggestions?: { text: string; type: string }[];
  recentQueries?: string[];
}

export function DiscoverySearchBar({
  basePath = "/discover",
  suggestions = [],
  recentQueries = [],
}: DiscoverySearchBarProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [, startTransition] = useTransition();

  const apply = useCallback(
    (filters: Partial<DiscoverySearchFilters>) => {
      const current: DiscoverySearchFilters = { q: params.get("q") ?? undefined };
      const merged = { ...current, ...filters };
      const qs = filtersToQueryString(merged);
      startTransition(() => router.push(`${basePath}${qs ? `?${qs}` : ""}`));
    },
    [basePath, params, router]
  );

  const allSuggestions = [
    ...recentQueries.map((text) => ({ text, type: "recent" })),
    ...suggestions.filter((s) => !recentQueries.includes(s.text)),
  ].slice(0, 8);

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
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder='Search naturally — e.g. "HVAC rebates" or "business grants for contractors"'
            className="pl-10 h-11 text-base"
          />
        </div>
        <Button type="submit" size="default">
          Search
        </Button>
        {params.toString() && (
          <Button type="button" variant="ghost" onClick={() => router.push(basePath)}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </form>
      {allSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {allSuggestions.map((s) => (
            <Button
              key={s.text}
              variant="outline"
              size="sm"
              className="text-xs h-7"
              onClick={() => {
                setQ(s.text);
                apply({ q: s.text });
              }}
            >
              {s.type === "recent" ? "↩ " : ""}
              {s.text}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
