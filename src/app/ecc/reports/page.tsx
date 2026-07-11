import Link from "next/link";
import { generateExecutiveReport, exportReport } from "@/lib/services/ecc";
import { REPORT_TYPE_LABELS } from "@/lib/ecc/reports";
import type { ExecutiveReportType } from "@/generated/prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, ArrowLeft, Download } from "lucide-react";

export const dynamic = "force-dynamic";

const REPORT_TYPES: ExecutiveReportType[] = [
  "DAILY_BRIEF",
  "WEEKLY_BRIEF",
  "RISK_SUMMARY",
  "PORTFOLIO_SUMMARY",
  "OPPORTUNITY_SUMMARY",
  "AUTOMATION_SUMMARY",
];

export default async function EccReportsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Command Center
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" />
          Executive Reports
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Generate and export operational reports. Supports Markdown and CSV export.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {REPORT_TYPES.map((type) => (
          <ReportCard key={type} reportType={type} />
        ))}
      </div>
    </div>
  );
}

async function ReportCard({ reportType }: { reportType: ExecutiveReportType }) {
  const { record } = await generateExecutiveReport(reportType);
  const markdown = await exportReport(reportType, "markdown");

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{REPORT_TYPE_LABELS[reportType]}</CardTitle>
        <p className="text-xs text-muted-foreground">
          Generated {record.createdAt.toLocaleString()}
        </p>
      </CardHeader>
      <CardContent className="flex gap-2">
        <Link
          href={`/ecc/reports/${reportType.toLowerCase()}`}
          className="text-xs text-primary hover:underline"
        >
          View summary →
        </Link>
        <a
          href={`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`}
          download={`${reportType.toLowerCase()}.md`}
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          <Download className="h-3 w-3" /> Markdown
        </a>
      </CardContent>
    </Card>
  );
}
