import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getAlerts } from "@/lib/services/opportunity";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ALERT_TYPE_LABELS } from "@/lib/constants";
import { Bell, BellOff } from "lucide-react";
import { MarkReadButton } from "@/components/alerts/mark-read-button";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  const userId = await resolveUserId();
  const alerts = await getAlerts(userId);
  const unread = alerts.filter((a) => !a.isRead);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" />
            Alerts
          </h1>
          <p className="text-sm text-muted-foreground">
            {unread.length} unread alert{unread.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {alerts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-muted-foreground">
            <BellOff className="h-8 w-8 mb-2 opacity-50" />
            <p>No alerts yet. High-score opportunities and approaching deadlines will show here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Card key={alert.id} className={alert.isRead ? "opacity-60" : "border-primary/30"}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={alert.isRead ? "secondary" : "default"}>
                        {ALERT_TYPE_LABELS[alert.type]}
                      </Badge>
                      {!alert.isRead && <Badge variant="success">New</Badge>}
                    </div>
                    <CardTitle className="text-base">{alert.title}</CardTitle>
                  </div>
                  {!alert.isRead && <MarkReadButton alertId={alert.id} />}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">{alert.message}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{new Date(alert.createdAt).toLocaleString()}</span>
                  {alert.opportunity && (
                    <Link href={`/opportunities/${alert.opportunity.id}`} className="text-primary hover:underline">
                      View opportunity →
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
