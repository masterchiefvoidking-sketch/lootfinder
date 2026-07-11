"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { searchOfflineCache } from "@/lib/mobile/search";
import { loadOfflineCache } from "@/lib/mobile/client/cache";
import type { MobileSearchResult } from "@/lib/mobile/types";
import Link from "next/link";

export function MobileSearchPanel({ userId }: { userId: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MobileSearchResult[]>([]);

  async function handleSearch(value: string) {
    setQuery(value);
    const cache = await loadOfflineCache(userId);
    if (!cache) {
      setResults([]);
      return;
    }
    setResults(searchOfflineCache(value, cache));
  }

  return (
    <div className="space-y-4">
      <Input
        value={query}
        onChange={(e) => void handleSearch(e.target.value)}
        placeholder="Search opportunities, projects, timeline…"
        aria-label="Mobile search"
        className="min-h-[44px]"
      />
      <ul className="space-y-2">
        {results.map((r) => (
          <li key={`${r.type}-${r.id}`}>
            <Link href={r.href} className="block rounded border border-border p-3 hover:border-primary/50 min-h-[44px]">
              <p className="font-medium text-sm">{r.title}</p>
              <p className="text-xs text-muted-foreground">
                {r.type}
                {r.offline ? " · offline" : ""}
                {r.subtitle ? ` · ${r.subtitle}` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {query && results.length === 0 && (
        <p className="text-sm text-muted-foreground">No offline matches. Connect to search live data.</p>
      )}
    </div>
  );
}
