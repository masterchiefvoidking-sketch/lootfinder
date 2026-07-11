import { FilteredOpportunityPage } from "@/components/command-center/filtered-page";

export const dynamic = "force-dynamic";

export default function ArchivedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FilteredOpportunityPage
      title="Archived"
      description="Closed, ignored, or flagged opportunities."
      defaultFilters={{ status: "ARCHIVED" }}
      searchParams={searchParams}
      basePath="/archived"
    />
  );
}
