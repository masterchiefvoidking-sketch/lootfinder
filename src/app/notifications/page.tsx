import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { listNotifications, countUnreadNotifications } from "@/lib/notifications";
import {
  NOTIFICATION_TYPE_LABELS,
  NOTIFICATION_CATEGORY_LABELS,
  NOTIFICATION_PRIORITY_LABELS,
} from "@/lib/notifications/labels";
import { deriveNotificationStatus } from "@/lib/notifications/state-machine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, BellOff } from "lucide-react";
import { MarkNotificationReadButton } from "@/components/notifications/mark-notification-read";
import { NotificationActions } from "@/components/notifications/notification-actions";
import type { NotificationCategory, NotificationPriority } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

const PRIORITY_VARIANT: Record<NotificationPriority, "danger" | "secondary" | "success" | "outline" | "default"> = {
  CRITICAL: "danger",
  HIGH: "danger",
  MEDIUM: "secondary",
  LOW: "outline",
  INFORMATIONAL: "outline",
};

interface NotificationsPageProps {
  searchParams: Promise<{
    category?: string;
    status?: string;
    priority?: string;
  }>;
}

export default async function NotificationsPage({ searchParams }: NotificationsPageProps) {
  const userId = await resolveUserId();
  const params = await searchParams;
  const unreadCount = await countUnreadNotifications(userId);

  const { items: notifications } = await listNotifications({
    userId,
    limit: 50,
    ...(params.category
      ? { category: params.category as NotificationCategory }
      : {}),
    ...(params.priority
      ? { priority: params.priority as NotificationPriority }
      : {}),
    ...(params.status === "archived"
      ? { includeArchived: true, includeDismissed: true, status: "ARCHIVED" }
      : params.status === "dismissed"
        ? { includeDismissed: true, status: "DISMISSED" }
        : params.status === "snoozed"
          ? { includeSnoozed: true, status: "SNOOZED" }
          : params.status === "unread"
            ? { unreadOnly: true }
            : {}),
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" />
            Notification Center
          </h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <FilterLink href="/notifications" label="All" active={!params.status && !params.category} />
        <FilterLink href="/notifications?status=unread" label="Unread" active={params.status === "unread"} />
        <FilterLink href="/notifications?status=snoozed" label="Snoozed" active={params.status === "snoozed"} />
        <FilterLink href="/notifications?status=dismissed" label="Dismissed" active={params.status === "dismissed"} />
        <FilterLink href="/notifications?status=archived" label="Archived" active={params.status === "archived"} />
        <FilterLink href="/notifications?category=RADAR" label="Radar" active={params.category === "RADAR"} />
        <FilterLink href="/notifications?category=AUTOMATION" label="Automation" active={params.category === "AUTOMATION"} />
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-muted-foreground">
            <BellOff className="h-8 w-8 mb-2 opacity-50" />
            <p>No notifications match your filters.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const status = deriveNotificationStatus(n);
            const isUnread = status === "UNREAD";
            return (
              <Card key={n.id} className={isUnread ? "border-primary/30" : "opacity-80"}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={PRIORITY_VARIANT[n.priority]}>
                          {NOTIFICATION_PRIORITY_LABELS[n.priority]}
                        </Badge>
                        <Badge variant="outline">
                          {NOTIFICATION_CATEGORY_LABELS[n.category]}
                        </Badge>
                        <Badge variant="secondary">
                          {NOTIFICATION_TYPE_LABELS[n.type]}
                        </Badge>
                        {isUnread && <Badge variant="success">New</Badge>}
                      </div>
                      <CardTitle className="text-base">{n.title}</CardTitle>
                    </div>
                    {isUnread && <MarkNotificationReadButton id={n.id} />}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{new Date(n.occurredAt).toLocaleString()}</span>
                    <div className="flex gap-3">
                      {n.actionUrl && (
                        <Link href={n.actionUrl} className="text-primary hover:underline">
                          {n.actionLabel ?? "View"} →
                        </Link>
                      )}
                      {n.opportunity && !n.actionUrl && (
                        <Link href={`/opportunities/${n.opportunity.id}`} className="text-primary hover:underline">
                          View opportunity →
                        </Link>
                      )}
                    </div>
                  </div>
                  <NotificationActions id={n.id} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilterLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-md px-2 py-1 ${active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary"}`}
    >
      {label}
    </Link>
  );
}
