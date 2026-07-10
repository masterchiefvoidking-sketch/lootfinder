"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { rerunAnalysisAction } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { RECOMMENDATION_LABELS, type AnalystResult } from "@/lib/analyst";
import {
  Brain,
  CheckCircle2,
  XCircle,
  HelpCircle,
  AlertTriangle,
  RefreshCw,
  Shield,
} from "lucide-react";

function confidenceColor(level: string) {
  if (level === "high") return "text-emerald-400";
  if (level === "medium") return "text-yellow-400";
  return "text-orange-400";
}

function recommendationVariant(rec: string): "success" | "warning" | "danger" | "secondary" | "outline" {
  if (rec === "APPLY_NOW") return "success";
  if (rec === "SKIP") return "danger";
  if (rec === "RESEARCH_FURTHER") return "warning";
  return "outline";
}

export function AnalystReport({
  opportunityId,
  analysis: initial,
}: {
  opportunityId: string;
  analysis: AnalystResult;
}) {
  const router = useRouter();
  const [analysis, setAnalysis] = useState(initial);
  const [loading, setLoading] = useState(false);
  const { executiveSummary: exec, explainability: exp, breakdown } = analysis;

  async function refresh() {
    setLoading(true);
    const result = await rerunAnalysisAction(opportunityId);
    if (result?.analysis) setAnalysis(result.analysis as AnalystResult);
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              AI Opportunity Analyst
            </CardTitle>
            <Button size="sm" variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={`h-3 w-3 mr-1 ${loading ? "animate-spin" : ""}`} />
              Re-analyze
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div>
              <span className="text-muted-foreground">Type</span>
              <p className="font-medium">{exec.opportunityType}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Est. Value</span>
              <p className="font-medium text-accent">{formatCurrency(exec.estimatedValue)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Est. Time</span>
              <p className="font-medium">
                {exec.estimatedTimeMinutes < 60
                  ? `${exec.estimatedTimeMinutes} min`
                  : `${Math.round(exec.estimatedTimeMinutes / 60)}h`}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Confidence</span>
              <p className={`font-bold ${confidenceColor(exec.confidenceLevel)}`}>
                {exec.confidenceScore}% ({exec.confidenceLevel})
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Recommendation</span>
              <Badge variant={recommendationVariant(exec.overallRecommendation)} className="mt-0.5">
                {exec.recommendationLabel}
              </Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Worth Your Time?</span>
              <p className="font-medium">{exec.worthYourTime ? "Likely yes*" : "Probably not*"}</p>
            </div>
          </div>

          <div className="rounded-md border border-border bg-card/50 p-3 text-sm space-y-2">
            <p className="font-medium">Next best action</p>
            <p className="text-primary">{exec.nextBestAction}</p>
            <p className="text-muted-foreground text-xs">{exec.recommendationReasoning}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Quick Answers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <QA q="What is this?" a={breakdown.whatIsThis} />
          <QA q="Why does it exist?" a={breakdown.whyDoesItExist} />
          <QA q="Who is it for?" a={breakdown.whoIsItFor} />
          <QA q="Why recommended to me?" a={breakdown.whyRecommendedToYou} />
          <QA q="What's the catch?" a={breakdown.theCatch.join("; ")} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <SignalList icon={CheckCircle2} title="Positive Signals" items={exp.positiveSignals} color="text-green-400" />
        <SignalList icon={XCircle} title="Negative Signals" items={exp.negativeSignals} color="text-red-400" />
        <SignalList icon={HelpCircle} title="Unknown Information" items={exp.unknownInformation} color="text-yellow-400" />
        <SignalList icon={AlertTriangle} title="Risk Factors" items={exp.riskFactors} color="text-orange-400" />
      </div>

      {analysis.categoryAnalysis.grant && (
        <CategoryCard title="Grant Analysis" items={[
          ["Eligibility", analysis.categoryAnalysis.grant.eligibility],
          ["Complexity", analysis.categoryAnalysis.grant.applicationComplexity],
          ["Profile fit (estimate)", analysis.categoryAnalysis.grant.profileQualification.likelihood],
          ["Basis", analysis.categoryAnalysis.grant.profileQualification.basis],
        ]} />
      )}
      {analysis.categoryAnalysis.loan && (
        <CategoryCard title="Loan Analysis" items={[
          ["Type", analysis.categoryAnalysis.loan.loanType],
          ["Borrowing cost", analysis.categoryAnalysis.loan.estimatedBorrowingCost],
          ["Collateral", analysis.categoryAnalysis.loan.collateralRequirements],
          ...analysis.categoryAnalysis.loan.missingInformation.map((m) => ["Missing", m] as [string, string]),
        ]} />
      )}
      {analysis.categoryAnalysis.rebate && (
        <CategoryCard title="Rebate Analysis" items={[
          ["Expected payout", analysis.categoryAnalysis.rebate.expectedPayout],
          ["Purchase deadline", analysis.categoryAnalysis.rebate.purchaseDeadline],
          ["Processing time", analysis.categoryAnalysis.rebate.processingTime],
        ]} />
      )}
      {analysis.categoryAnalysis.auction && (
        <CategoryCard title="Auction Analysis" items={[
          ["Market value (est.)", analysis.categoryAnalysis.auction.estimatedMarketValue],
          ["End time", analysis.categoryAnalysis.auction.auctionEndTime],
          ["Total cost (est.)", analysis.categoryAnalysis.auction.estimatedTotalAcquisitionCost],
        ]} />
      )}
      {analysis.categoryAnalysis.deal && (
        <CategoryCard title="Deal Analysis" items={[
          ["Est. savings", analysis.categoryAnalysis.deal.estimatedSavings],
          ["Time sensitivity", analysis.categoryAnalysis.deal.timeSensitivity],
          ["Comparables", analysis.categoryAnalysis.deal.comparablePricing],
        ]} />
      )}
      {analysis.categoryAnalysis.contract && (
        <CategoryCard title="Contract Review Highlights" items={[
          ["Commitment", analysis.categoryAnalysis.contract.lengthOfCommitment],
          ["Auto-renewal", analysis.categoryAnalysis.contract.automaticRenewal],
          ["Personal guarantee", analysis.categoryAnalysis.contract.personalGuarantee],
          ["Disclaimer", analysis.categoryAnalysis.contract.disclaimer],
        ]} />
      )}

      {analysis.personalizationNotes.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Personalization</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="text-sm space-y-1 text-muted-foreground">
              {analysis.personalizationNotes.map((n) => (
                <li key={n}>• {n}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card className="border-muted">
        <CardContent className="py-3 flex gap-2 text-xs text-muted-foreground">
          <Shield className="h-4 w-4 shrink-0" />
          <div className="space-y-1">
            {analysis.safetyDisclaimers.map((d) => (
              <p key={d}>{d}</p>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function QA({ q, a }: { q: string; a: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{q}</p>
      <p>{a}</p>
    </div>
  );
}

function SignalList({
  icon: Icon,
  title,
  items,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  items: string[];
  color: string;
}) {
  if (!items.length) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className={`text-sm flex items-center gap-1.5 ${color}`}>
          <Icon className="h-3.5 w-3.5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="text-sm space-y-1 text-muted-foreground">
          {items.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function CategoryCard({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-2 text-sm">
        {items.map(([label, value]) => (
          <div key={label}>
            <span className="text-muted-foreground text-xs">{label}</span>
            <p>{value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
