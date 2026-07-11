import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { OpportunityDelta } from "@/lib/radar";

export function DiffViewer({ deltas }: { deltas: OpportunityDelta[] }) {
  if (!deltas.length) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          No field-level changes recorded.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {deltas.map((d, i) => (
        <Card key={i}>
          <CardContent className="py-4">
            <p className="text-sm font-medium mb-3">{d.label}</p>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Before</p>
                <p className="line-through text-muted-foreground">{d.yesterday || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">After</p>
                <p className="font-semibold text-primary">{d.today || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Change</p>
                <p className="font-medium">{d.change}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline" className="text-[10px]">{d.impact}</Badge>
              <Badge variant="secondary" className="text-[10px]">{d.recommendation}</Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
