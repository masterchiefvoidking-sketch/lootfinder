"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const CATEGORIES = [
  "TOOLS", "VEHICLES", "TRAILERS", "ELECTRONICS", "FURNITURE",
  "APPLIANCES", "OUTDOOR_EQUIPMENT", "CONSTRUCTION_EQUIPMENT",
];

const RATINGS = ["LEGENDARY", "EXCELLENT", "GOOD", "FAIR"];

export function MarketplaceFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("query") ?? "");

  function apply(filters: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(filters)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    router.push(`/marketplace?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-2 items-end">
      <div className="flex-1 min-w-[200px]">
        <Input
          placeholder="Search listings..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && apply({ query })}
        />
      </div>
      <select
        className="h-9 rounded-md border border-border bg-background px-2 text-sm"
        defaultValue={searchParams.get("category") ?? ""}
        onChange={(e) => apply({ category: e.target.value })}
      >
        <option value="">All Categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
        ))}
      </select>
      <select
        className="h-9 rounded-md border border-border bg-background px-2 text-sm"
        defaultValue={searchParams.get("dealRating") ?? ""}
        onChange={(e) => apply({ dealRating: e.target.value })}
      >
        <option value="">All Ratings</option>
        {RATINGS.map((r) => (
          <option key={r} value={r}>{r}</option>
        ))}
      </select>
      <select
        className="h-9 rounded-md border border-border bg-background px-2 text-sm"
        defaultValue={searchParams.get("sort") ?? "savings"}
        onChange={(e) => apply({ sort: e.target.value })}
      >
        <option value="savings">Sort: Savings</option>
        <option value="price">Sort: Price</option>
        <option value="distance">Sort: Distance</option>
        <option value="confidence">Sort: Confidence</option>
        <option value="date">Sort: Date</option>
      </select>
      <Button size="sm" variant="outline" onClick={() => apply({ query })}>
        Search
      </Button>
    </div>
  );
}
