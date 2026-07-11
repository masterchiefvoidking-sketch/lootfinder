import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getActivityLog } from "@/lib/services/connectors";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const userId = await resolveUserId();
  const activities = await getActivityLog(userId, 100);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/integrations" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Integration Hub
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          Activity Log
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Auditable record of all connector events — timestamped and searchable.
        </p>
      </div>

      <Card>
        <CardContent className="py-4 space-y-3">
          {activities.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No activity recorded yet.</p>
          ) : (
            activities.map((a) => (
              <div key={a.id} className="flex items-start gap-3 border-b border-border/50 pb-3 last:border-0">
                <span className="text-xs text-muted-foreground w-36 shrink-0">
                  {a.createdAt.toLocaleString()}
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {a.activityType.replace(/_/g, " ")}
                    </Badge>
                    {a.connector && (
                      <span className="text-xs text-muted-foreground">{a.connector.name}</span>
                    )}
                  </div>
                  <p className="text-sm font-medium mt-0.5">{a.title}</p>
                  {a.description && (
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
