import { getAutomationLogs } from "@/lib/services/automation";
import { AutomationNav } from "@/components/automation/automation-nav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AutomationLogsPage() {
  const logs = await getAutomationLogs(100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Automation Logs</h1>
        <p className="text-sm text-muted-foreground">
          Every automated action is logged. No silent automation.
        </p>
      </div>
      <AutomationNav />

      <Card>
        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 pr-4">Time</th>
                  <th className="pb-2 pr-4">Automation</th>
                  <th className="pb-2 pr-4">Trigger</th>
                  <th className="pb-2 pr-4">Action</th>
                  <th className="pb-2 pr-4">Opportunity</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2">Explanation</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-border/50">
                    <td className="py-2 pr-4 text-xs whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-4">{log.automationName}</td>
                    <td className="py-2 pr-4 text-muted-foreground text-xs">{log.trigger}</td>
                    <td className="py-2 pr-4">{log.action}</td>
                    <td className="py-2 pr-4">
                      {log.opportunity ? (
                        <Link href={`/opportunities/${log.opportunity.id}`} className="text-primary hover:underline text-xs">
                          {log.opportunity.title.slice(0, 30)}
                        </Link>
                      ) : "—"}
                    </td>
                    <td className="py-2 pr-4">
                      {log.blocked ? (
                        <Badge variant="outline">Blocked</Badge>
                      ) : log.success ? (
                        <Badge>Success</Badge>
                      ) : (
                        <Badge variant="secondary">Failed</Badge>
                      )}
                    </td>
                    <td className="py-2 text-xs text-muted-foreground max-w-xs">{log.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
