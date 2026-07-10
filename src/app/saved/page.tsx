import { FilteredOpportunityPage } from "@/components/command-center/filtered-page";

export const dynamic = "force-dynamic";

export default function SavedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FilteredOpportunityPage
      title="Saved Loot"
      description="All active opportunities in your pipeline."
      defaultFilters={{ statuses: ["NEW", "REVIEWED", "INTERESTED", "RESEARCHING", "APPLYING", "WAITING"] }}
      searchParams={searchParams}
      basePath="/saved"
    />
  );
}
