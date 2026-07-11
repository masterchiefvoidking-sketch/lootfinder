import type { ComponentType } from "react";
import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getAutomationDashboard } from "@/lib/services/automation";
import { AutomationNav } from "@/components/automation/automation-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bot, Shield, Bell, CheckSquare, Clock, Zap } from "lucide-react";
import { RunAutomationButton } from "@/components/automation/run-automation-button";

export const dynamic = "force-dynamic";

export default async function AutomationsPage() {
  const userId = await resolveUserId();
  const dashboard = await getAutomationDashboard(userId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" />
            Automation Engine
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Proactive scouting, reminders, and organization — always legal, transparent, and user-controlled.
          </p>
        </div>
        <RunAutomationButton />
      </div>

      <AutomationNav />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Zap} label="Active Rules" value={String(dashboard.activeRules)} />
        <MetricCard icon={CheckSquare} label="Pending Approvals" value={String(dashboard.pendingApprovals)} href="/automations/approvals" />
        <MetricCard icon={Bell} label="Unread Notifications" value={String(dashboard.unreadNotifications)} href="/automations/notifications" />
        <MetricCard icon={Clock} label="Due Source Checks" value={String(dashboard.dueChecks)} href="/automations/checks" />
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-4 text-sm space-y-1">
          <p className="flex items-center gap-2 font-medium">
            <Shield className="h-4 w-4 text-primary" />
            Safety First
          </p>
          <p className="text-muted-foreground">
            Automation never bypasses logins, auto-submits forms, scrapes forbidden sources, or makes financial commitments.
            It reminds, organizes, re-scores, and prepares — you make the final move.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Automation Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {dashboard.recentLogs.length === 0 ? (
              <p className="text-muted-foreground">No automation events yet.</p>
            ) : (
              dashboard.recentLogs.map((log) => (
                <div key={log.id} className="border-b border-border/50 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{log.automationName}</span>
                    {log.blocked && <Badge variant="outline" className="text-xs">Blocked</Badge>}
                    {!log.success && <Badge variant="outline" className="text-xs">Failed</Badge>}
                  </div>
                  <p className="text-muted-foreground text-xs">{log.explanation || log.action}</p>
                  <p className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</p>
                </div>
              ))
            )}
            <Link href="/automations/logs" className="text-xs text-primary hover:underline">View all logs →</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upcoming Automated Reminders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {dashboard.upcomingReminders.length === 0 ? (
              <p className="text-muted-foreground">No automated reminders scheduled.</p>
            ) : (
              dashboard.upcomingReminders.map((r) => (
                <div key={r.id} className="flex justify-between border-b border-border/50 pb-2">
                  <span>{r.title}</span>
                  <span className="text-muted-foreground">{new Date(r.dueAt).toLocaleDateString()}</span>
                </div>
              ))
            )}
            <Link href="/automations/reminders" className="text-xs text-primary hover:underline">Reminder settings →</Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  href?: string;
}) {
  const content = (
    <Card className={href ? "hover:border-primary/40 transition-colors" : ""}>
      <CardContent className="pt-4">
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
          <Icon className="h-4 w-4" />
          {label}
        </div>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}
