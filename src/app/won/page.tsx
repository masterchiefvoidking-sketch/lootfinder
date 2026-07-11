import { FilteredOpportunityPage } from "@/components/command-center/filtered-page";

export const dynamic = "force-dynamic";

export default function WonPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FilteredOpportunityPage
      title="Won Loot"
      description="Victories — opportunities you've won."
      defaultFilters={{ status: "WON" }}
      searchParams={searchParams}
      basePath="/won"
    />
  );
}
