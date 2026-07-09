import { FilteredOpportunityPage } from "@/components/command-center/filtered-page";

export const dynamic = "force-dynamic";

export default function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FilteredOpportunityPage
      title="Applications"
      description="Opportunities you're applying for or waiting on."
      defaultFilters={{ statuses: ["APPLYING", "WAITING"] }}
      searchParams={searchParams}
      basePath="/applications"
    />
  );
}
