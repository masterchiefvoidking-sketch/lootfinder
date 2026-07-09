import { getOpportunitiesWithMatches, getDashboardStats } from "@/lib/services/opportunity";
import { getActiveProfile } from "@/lib/services/profile";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Compass, Flame, ShieldAlert, Target, User } from "lucide-react";
import { PROFILE_TYPE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [opportunities, stats, activeProfile] = await Promise.all([
    getOpportunitiesWithMatches(),
    getDashboardStats(),
    getActiveProfile(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Compass className="h-6 w-6 text-primary" />
          Command Center
        </h1>
        <p className="text-muted-foreground text-sm">
          Find loot → score loot → explain loot → save loot → act on loot.
        </p>
      </div>

      {activeProfile ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span>
                Matching against:{" "}
                <strong>
                  {activeProfile.name || PROFILE_TYPE_LABELS[activeProfile.profileType]}
                </strong>
                {activeProfile.location ? ` · ${activeProfile.location}` : ""}
              </span>
            </div>
            <Link href="/profile" className="text-primary hover:underline text-xs">
              Edit profiles →
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-yellow-500/30 bg-yellow-500/5">
          <CardContent className="py-3 text-sm">
            No active profile.{" "}
            <Link href="/profile" className="text-primary hover:underline">
              Set up your profile
            </Link>{" "}
            to see personalized matches.
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Target} label="Total Opportunities" value={stats.total} />
        <StatCard icon={Flame} label="Hot Loot (75+)" value={stats.highScore} accent />
        <StatCard icon={Compass} label="Pending Action" value={stats.pending} />
        <StatCard icon={ShieldAlert} label="Flagged Scams" value={stats.scams} danger />
      </div>

      {opportunities.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>No loot found yet. Add an opportunity or run the seed script.</p>
            <p className="text-xs mt-2">Run: npm run db:seed</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Sorted by profile match</span>
            {activeProfile && <Badge variant="outline">Best fits first</Badge>}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} profileMatch={opp.profileMatch} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
  danger,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  accent?: boolean;
  danger?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Icon className={`h-4 w-4 ${accent ? "text-primary" : danger ? "text-red-400" : ""}`} />
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold ${accent ? "text-primary" : danger ? "text-red-400" : ""}`}>
          {value}
        </div>
      </CardContent>
    </Card>
  );
}
