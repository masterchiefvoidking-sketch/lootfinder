import { Suspense } from "react";
import Link from "next/link";
import {
  getCommandCenterStats,
  searchOpportunities,
} from "@/lib/services/command-center";
import { getActiveProfile } from "@/lib/services/profile";
import { getDueDashboardReminders } from "@/lib/services/reminders";
import { StatWidget, formatStatCurrency } from "@/components/command-center/stat-widget";
import { SearchBar } from "@/components/command-center/search-bar";
import { OpportunityList } from "@/components/command-center/opportunity-list";
import { Card, CardContent } from "@/components/ui/card";
import { parseFiltersFromSearchParams } from "@/lib/command-center/filters";
import { PROFILE_TYPE_LABELS } from "@/lib/constants";
import {
  Target,
  Sparkles,
  Clock,
  FileText,
  DollarSign,
  Trophy,
  BarChart3,
  Zap,
  TrendingUp,
  User,
  Bell,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFiltersFromSearchParams(params);
  const [stats, search, activeProfile, reminders] = await Promise.all([
    getCommandCenterStats(),
    searchOpportunities(filters),
    getActiveProfile(),
    getDueDashboardReminders(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Command Center</h1>
        <p className="text-muted-foreground text-sm">
          Your operational hub — discover, evaluate, organize, and win loot.
        </p>
      </div>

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
              Settings →
            </Link>
          </CardContent>
        </Card>
      )}

      {reminders.length > 0 && (
        <Card className="border-yellow-500/30">
          <CardContent className="py-3 space-y-1">
            <p className="text-sm font-medium flex items-center gap-2">
              <Bell className="h-4 w-4 text-yellow-400" />
              Upcoming reminders
            </p>
            {reminders.slice(0, 3).map((r) => (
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

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatWidget icon={Target} label="Total Opportunities" value={stats.total} />
        <StatWidget icon={Sparkles} label="New Today" value={stats.newToday} accent />
        <StatWidget icon={Zap} label="Legendary Loot" value={stats.legendary} accent />
        <StatWidget icon={Clock} label="Expiring Soon" value={stats.expiringSoon} />
        <StatWidget icon={FileText} label="Active Applications" value={stats.activeApplications} />
        <StatWidget icon={DollarSign} label="Est. Potential Value" value={formatStatCurrency(stats.estimatedPotential)} />
        <StatWidget icon={Trophy} label="Total Won Value" value={formatStatCurrency(stats.totalWonValue)} accent />
        <StatWidget icon={BarChart3} label="Avg Loot Score" value={stats.avgScore} />
        <StatWidget icon={TrendingUp} label="Avg Effort Score" value={stats.avgEffort} />
        <StatWidget icon={Target} label="Success Rate" value={`${stats.successRate}%`} />
      </div>

      <Suspense>
        <SearchBar />
      </Suspense>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {search.total} opportunit{search.total === 1 ? "y" : "ies"}
          {search.totalPages > 1 && ` · Page ${search.page} of ${search.totalPages}`}
        </span>
        <Link href="/pipeline" className="text-primary hover:underline">
          Pipeline view →
        </Link>
      </div>

      <OpportunityList items={search.items} />
    </div>
  );
}
