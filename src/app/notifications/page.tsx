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
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { FilterBar, FilterChip } from "@/components/ux/filter-bar";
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
    ...(params.category ? { category: params.category as NotificationCategory } : {}),
    ...(params.priority ? { priority: params.priority as NotificationPriority } : {}),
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

  const hasFilters = Boolean(params.status || params.category || params.priority);

  return (
    <div className="page-container page-section max-w-3xl">
      <PageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""} need your attention.`
            : "You're all caught up. New alerts will appear here."
        }
        icon={Bell}
        breadcrumbs={[{ label: "Command Center", href: "/" }, { label: "Notifications" }]}
      />

      <FilterBar>
        <FilterChip href="/notifications" label="All" active={!params.status && !params.category} />
        <FilterChip href="/notifications?status=unread" label="Unread" active={params.status === "unread"} />
        <FilterChip href="/notifications?status=snoozed" label="Snoozed" active={params.status === "snoozed"} />
        <FilterChip href="/notifications?status=dismissed" label="Dismissed" active={params.status === "dismissed"} />
        <FilterChip href="/notifications?status=archived" label="Archived" active={params.status === "archived"} />
        <FilterChip href="/notifications?category=RADAR" label="Radar" active={params.category === "RADAR"} />
        <FilterChip href="/notifications?category=AUTOMATION" label="Automation" active={params.category === "AUTOMATION"} />
      </FilterBar>

      {notifications.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title={hasFilters ? "No notifications match your filters" : "No notifications yet"}
          description={
            hasFilters
              ? "Try a different filter or view all notifications."
              : "When opportunities score high, deadlines approach, or automations run, you'll see alerts here."
          }
          primaryAction={
            hasFilters
              ? { label: "View all", href: "/notifications" }
              : { label: "Discover opportunities", href: "/discover" }
          }
          secondaryAction={{ label: "Set up automations", href: "/automations" }}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const status = deriveNotificationStatus(n);
            const isUnread = status === "UNREAD";
            return (
              <Card key={n.id} className={isUnread ? "border-primary/30" : "opacity-90"}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={PRIORITY_VARIANT[n.priority]}>
                          {NOTIFICATION_PRIORITY_LABELS[n.priority]}
                        </Badge>
                        <Badge variant="outline">{NOTIFICATION_CATEGORY_LABELS[n.category]}</Badge>
                        {isUnread && <Badge variant="success">New</Badge>}
                      </div>
                      <CardTitle className="text-base">{n.title}</CardTitle>
                    </div>
                    {isUnread && <MarkNotificationReadButton id={n.id} />}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <time dateTime={new Date(n.occurredAt).toISOString()}>
                      {new Date(n.occurredAt).toLocaleString()}
                    </time>
                    <div className="flex gap-3">
                      {n.actionUrl && (
                        <Link href={n.actionUrl} className="text-primary hover:underline min-h-[32px] inline-flex items-center">
                          {n.actionLabel ?? "View"} →
                        </Link>
                      )}
                      {n.opportunity && !n.actionUrl && (
                        <Link
                          href={`/opportunities/${n.opportunity.id}`}
                          className="text-primary hover:underline min-h-[32px] inline-flex items-center"
                        >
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
