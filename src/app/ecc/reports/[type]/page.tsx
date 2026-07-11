import Link from "next/link";
import { notFound } from "next/navigation";
import { exportReport } from "@/lib/services/ecc";
import { REPORT_TYPE_LABELS } from "@/lib/ecc/reports";
import type { ExecutiveReportType } from "@/generated/prisma/client";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

const VALID_TYPES = new Set<string>(Object.keys(REPORT_TYPE_LABELS));

interface PageProps {
  params: Promise<{ type: string }>;
}

export default async function EccReportDetailPage({ params }: PageProps) {
  const { type } = await params;
  const normalized = type.toUpperCase().replace(/-/g, "_");
  if (!VALID_TYPES.has(normalized)) notFound();

  const reportType = normalized as ExecutiveReportType;
  const markdown = await exportReport(reportType, "markdown");
  const title = REPORT_TYPE_LABELS[reportType];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-4">
      <Link href="/ecc/reports" className="text-sm text-primary hover:underline flex items-center gap-1">
        <ArrowLeft className="h-3 w-3" /> All reports
      </Link>
      <h1 className="text-2xl font-bold">{title}</h1>
      <pre className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-4 text-xs font-mono overflow-x-auto">
        {markdown}
      </pre>
    </div>
  );
}
