"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PIPELINE_STAGES, PIPELINE_LABELS } from "@/lib/command-center/constants";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { updatePipelineStageAction } from "@/app/actions";
import type { PipelineStage } from "@/generated/prisma/client";
import type { ProfileMatchResult } from "@/lib/matching";

type BoardOpportunity = {
  id: string;
  title: string;
  category: string;
  summary: string;
  estimatedValue: number;
  effortLevel: string;
  riskLevel: string;
  deadline: Date | null;
  locationLimits: string;
  sourceUrl: string | null;
  score: { totalScore: number; scoreBand: string; auditData: string } | null;
  riskFlags: { severity: string }[];
  savedLoot: { status: string } | null;
  source: { name: string } | null;
  profileMatch?: ProfileMatchResult;
};

export function PipelineBoard({ opportunities }: { opportunities: BoardOpportunity[] }) {
  const router = useRouter();
  const [dragging, setDragging] = useState<string | null>(null);

  async function handleDrop(stage: PipelineStage, opportunityId: string) {
    await updatePipelineStageAction(opportunityId, stage);
    router.refresh();
    setDragging(null);
  }

  const byStage = PIPELINE_STAGES.reduce(
    (acc, stage) => {
      acc[stage] = opportunities.filter((o) => (o.savedLoot?.status ?? "NEW") === stage);
      return acc;
    },
    {} as Record<PipelineStage, BoardOpportunity[]>
  );

  return (
    <div className="flex gap-3 overflow-x-auto pb-4 min-h-[60vh]">
      {PIPELINE_STAGES.map((stage) => (
        <div
          key={stage}
          className="w-72 shrink-0 flex flex-col rounded-lg border border-border bg-card/30"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("opportunityId");
            if (id) handleDrop(stage, id);
          }}
        >
          <div className="px-3 py-2 border-b border-border flex items-center justify-between">
            <span className="text-sm font-medium">{PIPELINE_LABELS[stage]}</span>
            <span className="text-xs text-muted-foreground">{byStage[stage].length}</span>
          </div>
          <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[70vh]">
            {byStage[stage].map((opp) => (
              <div
                key={opp.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("opportunityId", opp.id);
                  setDragging(opp.id);
                }}
                onDragEnd={() => setDragging(null)}
                className={`cursor-grab active:cursor-grabbing ${dragging === opp.id ? "opacity-50" : ""}`}
              >
                <OpportunityCard
                  opportunity={opp as never}
                  profileMatch={opp.profileMatch}
                  compact
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
