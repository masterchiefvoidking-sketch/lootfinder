import { getSources } from "@/lib/services/opportunity";
import { OpportunityForm } from "@/components/opportunities/opportunity-form";

export const dynamic = "force-dynamic";

export default async function NewOpportunityPage() {
  const sources = await getSources();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Add Loot</h1>
        <p className="text-sm text-muted-foreground">
          Manually add an opportunity. LootFinder will score it, flag risks, and generate an action plan.
        </p>
      </div>
      <OpportunityForm sources={sources} />
    </div>
  );
}
