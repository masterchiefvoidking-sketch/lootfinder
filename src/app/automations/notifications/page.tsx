import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getNotifications } from "@/lib/services/automation";
import { AutomationNav } from "@/components/automation/automation-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NOTIFICATION_TYPE_LABELS } from "@/lib/automation";
import { MarkNotificationReadButton } from "@/components/automation/mark-notification-read";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const userId = await resolveUserId();
  const notifications = await getNotifications(userId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Notification Center</h1>
        <p className="text-sm text-muted-foreground">
          Smart notifications — only when useful. Duplicates suppressed to avoid spam.
        </p>
      </div>
      <AutomationNav />

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground text-sm">
            No notifications yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card key={n.id} className={n.isRead ? "opacity-60" : "border-primary/30"}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant={n.isRead ? "secondary" : "default"} className="mb-1">
                      {NOTIFICATION_TYPE_LABELS[n.type]}
                    </Badge>
                    <CardTitle className="text-base">{n.title}</CardTitle>
                  </div>
                  {!n.isRead && <MarkNotificationReadButton id={n.id} />}
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <p className="text-muted-foreground">{n.message}</p>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  {n.opportunity && (
                    <Link href={`/opportunities/${n.opportunity.id}`} className="text-primary hover:underline">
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
