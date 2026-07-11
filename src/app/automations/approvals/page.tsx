import { resolveUserId } from "@/lib/auth/scoping";
import { getPendingApprovals } from "@/lib/services/automation";
import { AutomationNav } from "@/components/automation/automation-nav";
import { ApprovalQueue } from "@/components/automation/approval-queue";
import { Card, CardContent } from "@/components/ui/card";
import { Shield } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const userId = await resolveUserId();
  const approvals = await getPendingApprovals(userId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          Approval Queue
        </h1>
        <p className="text-sm text-muted-foreground">
          Automation prepares drafts and suggestions. You approve before any sensitive action.
        </p>
      </div>
      <AutomationNav />

      {approvals.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground text-sm">
            No pending approvals. Automation will queue actions here when user consent is required.
          </CardContent>
        </Card>
      ) : (
        <ApprovalQueue approvals={approvals} />
      )}
    </div>
  );
}
