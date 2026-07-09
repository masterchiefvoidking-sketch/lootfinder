import { FilteredOpportunityPage } from "@/components/command-center/filtered-page";

export const dynamic = "force-dynamic";

export default function MissionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FilteredOpportunityPage
      title="Active Missions"
      description="Opportunities in research or application phase."
      defaultFilters={{ statuses: ["RESEARCHING", "APPLYING"] }}
      searchParams={searchParams}
      basePath="/missions"
    />
  );
}
