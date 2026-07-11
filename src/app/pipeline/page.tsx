import { resolveUserId } from "@/lib/auth/scoping";
import { getPipelineBoard } from "@/lib/services/command-center";
import { PipelineBoard } from "@/components/command-center/pipeline-board";

export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const userId = await resolveUserId();
  const opportunities = await getPipelineBoard(userId);

  return (
    <div className="mx-auto max-w-[100vw] px-4 py-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Opportunity Pipeline</h1>
        <p className="text-sm text-muted-foreground">
          Drag opportunities between stages. Every move is recorded in the timeline.
        </p>
      </div>
      <PipelineBoard opportunities={opportunities} />
    </div>
  );
}
