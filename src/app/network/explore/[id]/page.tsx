import Link from "next/link";
import { notFound } from "next/navigation";
import { exploreOpportunity } from "@/lib/services/oin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { CONFIDENCE_LABELS, CONFIDENCE_COLORS, EDGE_TYPE_LABELS } from "@/lib/oin";
import { ArrowLeft, Network, AlertTriangle, GitBranch } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NetworkExplorerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const exploration = await exploreOpportunity(id);
  if (!exploration) notFound();

  const { opportunity, sections, alternatives, dependencies, visualization, explanations, stats } = exploration;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      <div>
        <Link href="/network" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 mb-2">
          <ArrowLeft className="h-4 w-4" /> Intelligence Network
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Network className="h-6 w-6 text-primary" />
          {opportunity.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {stats.connectedNodes} connected nodes · {stats.connectedEdges} relationships
        </p>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3 text-xs text-muted-foreground">
          All relationships are labeled <strong>Confirmed</strong>, <strong>Likely</strong>, or <strong>Possible</strong>.
          Dashed lines in the graph indicate inferred (not observed) relationships. Verify before combining programs.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Relationship Map</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative h-64 bg-muted/30 rounded-lg overflow-hidden">
            <svg viewBox="-150 -150 300 300" className="w-full h-full">
              {visualization.edges.map((e) => {
                const source = visualization.nodes.find((n) => n.id === e.source);
                const target = visualization.nodes.find((n) => n.id === e.target);
                if (!source || !target) return null;
                return (
                  <line
                    key={e.id}
                    x1={source.x ?? 0}
                    y1={source.y ?? 0}
                    x2={target.x ?? 0}
                    y2={target.y ?? 0}
                    stroke="currentColor"
                    strokeOpacity={0.3}
                    strokeDasharray={e.dashed ? "4 4" : undefined}
                    className="text-primary"
                  />
                );
              })}
              {visualization.nodes.map((n) => (
                <g key={n.id} transform={`translate(${n.x ?? 0}, ${n.y ?? 0})`}>
                  <circle r={n.id === `opp-${id}` ? 12 : 8} className="fill-primary/80" />
                  <text y={20} textAnchor="middle" className="fill-foreground text-[8px]">
                    {n.label.slice(0, 20)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{section.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {section.items.length === 0 ? (
                <p className="text-xs text-muted-foreground">None found</p>
              ) : (
                section.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-start gap-2 text-sm py-1 border-b border-border/50">
                    <div>
                      {item.href ? (
                        <Link href={item.href} className="hover:text-primary font-medium">{item.label}</Link>
                      ) : (
                        <span className="font-medium">{item.label}</span>
                      )}
                      <p className="text-xs text-muted-foreground">{item.reason}</p>
                    </div>
                    <Badge variant="outline" className={`text-[10px] shrink-0 ${CONFIDENCE_COLORS[item.confidence]}`}>
                      {CONFIDENCE_LABELS[item.confidence]}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {alternatives.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alternative Opportunities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alternatives.map((alt) => (
              <div key={alt.opportunityId} className="flex justify-between items-start py-2 border-b border-border/50 text-sm">
                <div>
                  <Link href={`/network/explore/${alt.opportunityId}`} className="hover:text-primary font-medium">
                    {alt.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{alt.explanation}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge variant="outline" className="text-[10px]">{CONFIDENCE_LABELS[alt.confidence]}</Badge>
                  <p className="text-xs mt-1">{formatCurrency(alt.estimatedValue)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="h-4 w-4" /> Dependency Chain
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-start gap-1 text-sm">
            {dependencies.steps.map((step, i) => (
              <div key={i} className="flex items-center gap-2">
                {i > 0 && <span className="text-muted-foreground ml-4">↓</span>}
                <div className="flex items-center gap-2 py-1">
                  <span>{step.label}</span>
                  <Badge variant="outline" className="text-[10px]">{CONFIDENCE_LABELS[step.confidence]}</Badge>
                  {step.isRequired && <span className="text-xs text-amber-600">required</span>}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {explanations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Why These Relationships Exist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {explanations.map((exp, i) => (
              <div key={i} className="border-b border-border/50 pb-2">
                <p className="font-medium">{EDGE_TYPE_LABELS[exp.relationshipType]}</p>
                <p className="text-xs text-muted-foreground">{exp.reason}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="outline" className="text-[10px]">{CONFIDENCE_LABELS[exp.confidence]}</Badge>
                  <span className="text-[10px] text-muted-foreground">{exp.isObserved ? "Observed" : "Inferred"}</span>
                </div>
                <ul className="text-xs text-muted-foreground mt-1 list-disc list-inside">
                  {exp.evidence.map((e, j) => <li key={j}>{e}</li>)}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/opportunities/${id}`}>View Opportunity</Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/discover">Find Related</Link>
        </Button>
      </div>
    </div>
  );
}
