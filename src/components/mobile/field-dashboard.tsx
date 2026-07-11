"use client";

import Link from "next/link";
import type { FieldDashboardData } from "@/lib/mobile/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuickActionsGrid } from "./quick-actions";
import { SyncStatusBar } from "./offline-provider";

export function FieldDashboard({
  data,
  conflicts,
}: {
  data: Omit<FieldDashboardData, "sync">;
  conflicts: Array<{ id: string; explanation: string }>;
}) {
  return (
    <div className="space-y-4 max-w-full overflow-x-hidden">
      <SyncStatusBar />

      <QuickActionsGrid />

      {conflicts.length > 0 && (
        <Card className="border-amber-500/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-amber-600">Sync conflicts</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            {conflicts.map((c) => (
              <p key={c.id}>{c.explanation}</p>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Today&apos;s priorities</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {data.todayPriorities.length === 0 ? (
            <p className="text-muted-foreground">No priorities cached.</p>
          ) : (
            data.todayPriorities.map((p) => (
              <Link key={p.id} href={p.href} className="block rounded border border-border p-2 hover:border-primary/50">
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-muted-foreground">{p.reason}</p>
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Expiring deadlines</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            {data.expiringDeadlines.slice(0, 5).map((d) => (
              <div key={d.id} className="flex justify-between gap-2">
                <span className="truncate">{d.title}</span>
                <span className="text-muted-foreground shrink-0">{new Date(d.dueAt).toLocaleDateString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Open tasks</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            {data.openTasks.slice(0, 5).map((t) => (
              <Link
                key={t.id}
                href={t.projectId ? `/projects/${t.projectId}` : "/projects"}
                className="block truncate hover:text-primary"
              >
                {t.title}
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Recent captures</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          {data.recentCaptures.map((c) => (
            <div key={c.id} className="flex justify-between gap-2">
              <span className="truncate">{c.title}</span>
              <span className="text-muted-foreground shrink-0 text-xs">{c.syncStatus}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
