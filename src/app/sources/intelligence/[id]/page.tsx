import { notFound } from "next/navigation";
import Link from "next/link";
import { getSourceWithIntelligence } from "@/lib/services/source-intelligence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  REPUTATION_LABELS,
  CATEGORY_LABELS,
  COMPLIANCE_STATUS_LABELS,
} from "@/lib/source-intelligence";
import { COLLECTION_METHOD_LABELS } from "@/lib/constants";
import { ArrowLeft, Shield, History, Network } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const source = await getSourceWithIntelligence(id);
  if (!source) notFound();

  const metrics = source.metrics;
  const compliance = source.compliance;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources/intelligence"><ArrowLeft className="h-4 w-4" /> Source Intelligence</Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{source.name}</h1>
          {source.url && (
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
              {source.url}
            </a>
          )}
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge>{REPUTATION_LABELS[source.reputation]}</Badge>
            <Badge variant="outline">{COMPLIANCE_STATUS_LABELS[source.complianceStatus]}</Badge>
            {source.primaryCategory && (
              <Badge variant="secondary">{CATEGORY_LABELS[source.primaryCategory]}</Badge>
            )}
            {!source.isActive && <Badge variant="outline">Inactive</Badge>}
          </div>
        </div>
        {metrics && (
          <div className="text-right">
            <div className="text-3xl font-bold text-primary">{metrics.intelligenceScore}</div>
            <p className="text-sm text-muted-foreground">Intelligence Score</p>
          </div>
        )}
      </div>

      {metrics && (
        <div className="grid gap-4 md:grid-cols-4">
          <MetricCard label="Opportunities" value={String(metrics.totalOpportunities)} />
          <MetricCard label="Avg Score" value={String(metrics.averageLootScore)} />
          <MetricCard label="Avg Value" value={formatCurrency(metrics.averageValue)} />
          <MetricCard label="Win Rate" value={`${metrics.winRate}%`} />
          <MetricCard label="Highest Value" value={formatCurrency(metrics.highestValueFound)} />
          <MetricCard label="Scam Flags" value={String(metrics.scamFlags)} />
          <MetricCard label="Avg Paperwork" value={String(metrics.averagePaperwork)} />
          <MetricCard label="Est. ROI/hr" value={`$${metrics.averageRoiEstimate}`} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Compliance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Status" value={COMPLIANCE_STATUS_LABELS[compliance.complianceStatus]} />
            <Row label="Collection" value={COLLECTION_METHOD_LABELS[compliance.collectionMethod] ?? compliance.collectionMethod} />
            <Row label="Allowed Methods" value={compliance.allowedMethods.join(", ") || "Default"} />
            <Row label="Frequency Limit" value={compliance.frequencyLimit} />
            <Row label="Manual Review" value={compliance.manualReviewRequired ? "Required" : "Not required"} />
            {compliance.termsOfUse && (
              <div className="pt-2">
                <p className="text-muted-foreground text-xs">Terms of Use</p>
                <p className="text-xs">{compliance.termsOfUse}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Geographic Coverage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Country" value={source.country || source.geographicScope || "—"} />
            <Row label="State" value={source.stateProvince || "—"} />
            <Row label="City" value={source.city || "—"} />
            <Row label="Organization" value={source.organization || "—"} />
            <Row label="Org Type" value={source.orgType ?? "—"} />
            <Row label="API" value={source.apiAvailable ? "Yes" : "No"} />
            <Row label="RSS" value={source.rssAvailable ? "Yes" : "No"} />
            <Row label="Auth Required" value={source.authRequired ? "Yes" : "No"} />
          </CardContent>
        </Card>
      </div>

      {source.layered.relatedSources.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Network className="h-4 w-4" />
              Related Sources (Layered Opportunities)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {source.layered.relatedSources.map((rel) => (
              <div key={rel.id} className="flex justify-between">
                <Link href={`/sources/intelligence/${rel.id}`} className="hover:text-primary">
                  {rel.name}
                </Link>
                <span className="text-muted-foreground">
                  Score {rel.metrics?.intelligenceScore ?? "—"}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {source.history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4" />
              History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {source.history.map((h) => (
              <div key={h.id} className="border-b border-border/50 pb-2">
                <div className="flex justify-between">
                  <span className="font-medium">{h.eventType.replace(/_/g, " ")}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(h.createdAt)}</span>
                </div>
                <p className="text-muted-foreground text-xs">{h.explanation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {source.opportunities.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Opportunities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {source.opportunities.map((opp) => (
              <div key={opp.id} className="flex justify-between">
                <Link href={`/opportunities/${opp.id}`} className="hover:text-primary">
                  {opp.title}
                </Link>
                <span className="text-muted-foreground">
                  {opp.score?.totalScore ?? "—"} · {formatCurrency(opp.estimatedValue)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}
