import { Suspense } from "react";
import { resolveUserId } from "@/lib/auth/scoping";
import { searchOpportunities } from "@/lib/services/command-center";
import { SearchBar } from "@/components/command-center/search-bar";
import { OpportunityList } from "@/components/command-center/opportunity-list";
import { PageHeader } from "@/components/ux/page-header";
import { ListSkeleton } from "@/components/ux/loading-skeleton";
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
  breadcrumbs?: { label: string; href?: string }[];
}

export async function FilteredOpportunityPage({
  title,
  description,
  defaultFilters,
  searchParams,
  basePath,
  breadcrumbs,
}: FilteredOpportunityPageProps) {
  const params = await searchParams;
  const filters = { ...defaultFilters, ...parseFiltersFromSearchParams(params) };
  const userId = await resolveUserId();
  const search = await searchOpportunities(userId, filters);

  return (
    <div className="page-container page-section">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs ?? [{ label: "Command Center", href: "/" }, { label: title }]}
      />
      <Suspense fallback={<ListSkeleton count={1} />}>
        <SearchBar basePath={basePath} />
      </Suspense>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {search.total} {search.total === 1 ? "opportunity" : "opportunities"}
      </p>
      <OpportunityList items={search.items} basePath={basePath} />
    </div>
  );
}
