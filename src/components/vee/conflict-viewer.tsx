import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ConflictItem } from "@/lib/vee";
import { AlertTriangle } from "lucide-react";

export function ConflictViewer({ conflicts }: { conflicts: ConflictItem[] }) {
  if (!conflicts.length) return null;

  return (
    <Card className="border-yellow-500/40">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2 text-yellow-400">
          <AlertTriangle className="h-4 w-4" />
          Conflicts Detected
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {conflicts.map((c) => (
          <div key={c.field} className="rounded-md border border-yellow-500/20 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{c.label}</span>
              <Badge variant="outline" className="text-[10px]">Conflict Detected</Badge>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 text-sm">
              <div className="rounded bg-muted/50 p-2">
                <p className="text-xs text-muted-foreground">{c.sourceAName}</p>
                <p className="font-medium">{c.sourceAValue}</p>
              </div>
              <div className="rounded bg-muted/50 p-2">
                <p className="text-xs text-muted-foreground">{c.sourceBName}</p>
                <p className="font-medium">{c.sourceBValue}</p>
              </div>
            </div>
            <p className="text-xs text-yellow-400/90">{c.recommendation}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
