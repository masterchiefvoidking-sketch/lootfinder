import { FilteredOpportunityPage } from "@/components/command-center/filtered-page";

export const dynamic = "force-dynamic";

export default function WatchlistPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FilteredOpportunityPage
      title="Watchlist"
      description="Opportunities you're reviewing or interested in."
      defaultFilters={{ statuses: ["REVIEWED", "INTERESTED"] }}
      searchParams={searchParams}
      basePath="/watchlist"
    />
  );
}
