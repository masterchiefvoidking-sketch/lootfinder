import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getRiskFlagLabel } from "@/lib/risk";
import { RISK_LABELS } from "@/lib/constants";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { RiskFlag } from "@/generated/prisma/client";

interface RiskFlagsProps {
  flags: RiskFlag[];
}

export function RiskFlags({ flags }: RiskFlagsProps) {
  if (flags.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-6 text-emerald-400">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-sm">No risk flags detected — looks clean.</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-red-400" />
          Risk Flags ({flags.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {flags.map((flag) => (
          <div key={flag.id} className="rounded-md border border-border p-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{getRiskFlagLabel(flag.type)}</span>
              <Badge
                variant={
                  flag.severity === "CRITICAL" || flag.severity === "HIGH"
                    ? "danger"
                    : flag.severity === "MEDIUM"
                      ? "warning"
                      : "secondary"
                }
              >
                {RISK_LABELS[flag.severity]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{flag.explanation}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
