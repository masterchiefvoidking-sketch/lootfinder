import { getOpportunities, getDashboardStats } from "@/lib/services/opportunity";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Compass, Flame, ShieldAlert, Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [opportunities, stats] = await Promise.all([
    getOpportunities(),
    getDashboardStats(),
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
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
