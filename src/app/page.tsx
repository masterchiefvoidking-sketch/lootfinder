import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getExecutiveDashboard } from "@/lib/services/ecc";
import { getActiveProfile } from "@/lib/services/profile";
import { EccDashboard, EccSearchBar } from "@/components/ecc/ecc-dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { PROFILE_TYPE_LABELS } from "@/lib/constants";
import { User, Bell, LayoutDashboard } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ExecutiveCommandCenterPage() {
  const userId = await resolveUserId();
  const [data, activeProfile] = await Promise.all([
    getExecutiveDashboard(),
    getActiveProfile(userId),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <LayoutDashboard className="h-6 w-6 text-primary" />
          Executive Command Center
        </h1>
        <p className="text-muted-foreground text-sm max-w-3xl">
          What matters, what changed, and what to do next — your mission control for LootFinder.
        </p>
      </div>

      <EccSearchBar />

      {activeProfile && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span>
                Active profile:{" "}
                <strong>{activeProfile.name || PROFILE_TYPE_LABELS[activeProfile.profileType]}</strong>
              </span>
            </div>
            <Link href="/profile" className="text-primary hover:underline text-xs">
              Personalization →
            </Link>
          </CardContent>
        </Card>
      )}

      {data.reminders.length > 0 && (
        <Card className="border-yellow-500/30">
          <CardContent className="py-3 space-y-1">
            <p className="text-sm font-medium flex items-center gap-2">
              <Bell className="h-4 w-4 text-yellow-400" />
              Upcoming reminders
            </p>
            {data.reminders.slice(0, 3).map((r) => (
              <p key={r.id} className="text-xs text-muted-foreground">
                {r.title} — {r.dueAt.toLocaleDateString()}
                {r.opportunity && (
                  <Link href={`/opportunities/${r.opportunity.id}`} className="text-primary ml-1">
                    View
                  </Link>
                )}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/ecc/briefing" className="text-primary hover:underline">Daily Briefing →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/timeline" className="text-primary hover:underline">Activity →</Link>
        <Link href="/ecc/timeline" className="text-primary hover:underline">Timeline →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/ecc/reports" className="text-primary hover:underline">Reports →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/ecc/risks" className="text-primary hover:underline">Risk Center →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/discover" className="text-primary hover:underline">Discover →</Link>
      </div>

      <EccDashboard data={data} />
    </div>
  );
}
