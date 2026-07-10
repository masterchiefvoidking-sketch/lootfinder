import { getScheduledChecks } from "@/lib/services/automation";
import { getSources } from "@/lib/services/opportunity";
import { AutomationNav } from "@/components/automation/automation-nav";
import { ScheduledCheckForm } from "@/components/automation/scheduled-check-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CHECK_METHOD_LABELS } from "@/lib/automation";

export const dynamic = "force-dynamic";

export default async function ScheduledChecksPage() {
  const [checks, sources] = await Promise.all([getScheduledChecks(), getSources()]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Scheduled Source Checks</h1>
        <p className="text-sm text-muted-foreground">
          Check approved sources on a schedule using permitted methods only. No unsafe scraping.
        </p>
      </div>
      <AutomationNav />
      <ScheduledCheckForm sources={sources} />

      <div className="space-y-3">
        {checks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No scheduled checks configured.</p>
        ) : (
          checks.map((check) => (
            <Card key={check.id}>
              <CardContent className="pt-4 flex justify-between items-start gap-3 text-sm">
                <div>
                  <p className="font-medium">{check.source.name}</p>
                  <p className="text-muted-foreground">
                    {CHECK_METHOD_LABELS[check.checkMethod]} · {check.interval.replace(/_/g, " ").toLowerCase()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Next: {check.nextCheckAt ? new Date(check.nextCheckAt).toLocaleString() : "Manual only"}
                    {check.lastCheckedAt && ` · Last: ${new Date(check.lastCheckedAt).toLocaleString()}`}
                  </p>
                </div>
                <Badge variant={check.isActive ? "default" : "secondary"}>
                  {check.isActive ? "Active" : "Inactive"}
                </Badge>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
