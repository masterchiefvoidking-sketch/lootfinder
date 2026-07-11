import { Suspense } from "react";
import { resolveUserId } from "@/lib/auth/scoping";
import { searchOpportunities } from "@/lib/services/command-center";
import { SearchBar } from "@/components/command-center/search-bar";
import { OpportunityList } from "@/components/command-center/opportunity-list";
import {
  parseFiltersFromSearchParams,
  type OpportunitySearchFilters,
} from "@/lib/command-center/filters";

export const dynamic = "force-dynamic";

interface FilteredOpportunityPageProps {
  title: string;
  description: string;
  defaultFilters: OpportunitySearchFilters;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  basePath: string;
}

export async function FilteredOpportunityPage({
  title,
  description,
  defaultFilters,
  searchParams,
  basePath,
}: FilteredOpportunityPageProps) {
  const params = await searchParams;
  const filters = { ...defaultFilters, ...parseFiltersFromSearchParams(params) };
  const userId = await resolveUserId();
  const search = await searchOpportunities(userId, filters);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Suspense>
        <SearchBar basePath={basePath} />
      </Suspense>
      <p className="text-sm text-muted-foreground">{search.total} opportunities</p>
      <OpportunityList items={search.items} />
    </div>
  );
}
