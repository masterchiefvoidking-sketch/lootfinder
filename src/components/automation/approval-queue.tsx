"use client";

import { useRouter } from "next/navigation";
import { resolveApprovalAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { APPROVAL_TYPE_LABELS } from "@/lib/automation";
import Link from "next/link";

export function ApprovalQueue({
  approvals,
}: {
  approvals: {
    id: string;
    type: keyof typeof APPROVAL_TYPE_LABELS;
    title: string;
    description: string;
    createdAt: Date;
    opportunity: { id: string; title: string; score?: { totalScore: number } | null };
  }[];
}) {
  const router = useRouter();

  async function resolve(id: string, status: "APPROVED" | "REJECTED") {
    await resolveApprovalAction(id, status);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {approvals.map((a) => (
        <Card key={a.id} className="border-yellow-500/30">
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="outline" className="mb-1">{APPROVAL_TYPE_LABELS[a.type]}</Badge>
                <p className="font-medium">{a.title}</p>
                {a.description && <p className="text-sm text-muted-foreground">{a.description}</p>}
              </div>
              {a.opportunity.score && (
                <span className="text-lg font-bold text-primary">{a.opportunity.score.totalScore}</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Requested {new Date(a.createdAt).toLocaleString()} ·{" "}
              <Link href={`/opportunities/${a.opportunity.id}`} className="text-primary hover:underline">
                View opportunity
              </Link>
            </p>
            <p className="text-xs border-l-2 border-yellow-500 pl-2 text-muted-foreground">
              Approving allows you to proceed manually. Automation will not auto-submit on your behalf.
            </p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => resolve(a.id, "APPROVED")}>Approve (proceed manually)</Button>
              <Button size="sm" variant="outline" onClick={() => resolve(a.id, "REJECTED")}>Reject</Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
