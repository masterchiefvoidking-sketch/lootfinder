import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OpportunityHealth } from "@/lib/vee";
import { Activity } from "lucide-react";

function HealthBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 80 ? "bg-green-500" : value >= 60 ? "bg-blue-500" : value >= 40 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function HealthIndicators({
  health,
  healthLabel,
}: {
  health: OpportunityHealth;
  healthLabel: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          Opportunity Health — {healthLabel}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <HealthBar label="Verification quality" value={health.verificationQuality} />
        <HealthBar label="Completeness" value={health.completeness} />
        <HealthBar label="Freshness" value={health.freshness} />
        <HealthBar label="Source reliability" value={health.sourceReliability} />
        <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
          <div>
            <p className="text-lg font-bold">{health.missingInfoCount}</p>
            <p className="text-muted-foreground">Missing info</p>
          </div>
          <div>
            <p className="text-lg font-bold">{health.openQuestionCount}</p>
            <p className="text-muted-foreground">Open questions</p>
          </div>
          <div>
            <p className="text-lg font-bold">{health.recentChangeCount}</p>
            <p className="text-muted-foreground">Recent changes</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
