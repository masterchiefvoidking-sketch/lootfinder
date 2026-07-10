import Link from "next/link";
import { getNetworkDashboard, getAllGoals, seedOinData } from "@/lib/services/oin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OIN_DISCLAIMER, CONFIDENCE_LABELS } from "@/lib/oin";
import { Network, GitBranch, Target, MapPin, Factory, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NetworkPage() {
  await seedOinData();
  const dashboard = await getNetworkDashboard();
  const goals = await getAllGoals();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Network className="h-6 w-6 text-primary" />
          Opportunity Intelligence Network
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
          Explore relationships between opportunities, programs, organizations, and funding sources.
          {OIN_DISCLAIMER}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Network} title="Graph Nodes" value={String(dashboard.stats.nodeCount)} />
        <MetricCard icon={GitBranch} title="Relationships" value={String(dashboard.stats.edgeCount)} />
        <MetricCard icon={Target} title="Goal Templates" value={String(dashboard.goals.length)} />
        <MetricCard icon={Factory} title="Industry Maps" value={String(dashboard.industries.length)} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/network/goals" className="text-primary hover:underline">Goal Roadmaps →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/network/industries" className="text-primary hover:underline">Industry Maps →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/network/geo" className="text-primary hover:underline">Geographic View →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/discover" className="text-primary hover:underline">Search Opportunities →</Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Target className="h-5 w-5" /> Goal-Oriented Navigation
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => (
            <Link key={g.slug} href={`/network/goals/${g.slug}`}>
              <Card className="hover:border-primary/40 transition-colors h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{g.goal}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground line-clamp-2">{g.description}</p>
                  <p className="text-xs text-primary mt-2">{g.steps.length} steps in roadmap →</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <GitBranch className="h-5 w-5" /> Opportunity Chains
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.chains.map((chain) => (
            <Link key={chain.slug} href={`/network/chains/${chain.slug}`}>
              <Card className="hover:border-primary/40 transition-colors h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{chain.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{chain.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Sparkles className="h-5 w-5" /> Detected Patterns
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {dashboard.patterns.slice(0, 6).map((p, i) => (
            <Card key={i}>
              <CardContent className="py-3 text-sm">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-medium">{p.description}</span>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {CONFIDENCE_LABELS[p.confidence]}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{p.evidence}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <MapPin className="h-5 w-5" /> Geographic Clusters
        </h2>
        <div className="flex flex-wrap gap-2">
          {dashboard.geo.slice(0, 8).map((g) => (
            <Link key={g.state} href={`/network/geo?state=${g.state}`}>
              <Badge variant="outline" className="hover:bg-primary/10 cursor-pointer">
                {g.location} ({g.opportunityCount})
              </Badge>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4 flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary shrink-0" />
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
