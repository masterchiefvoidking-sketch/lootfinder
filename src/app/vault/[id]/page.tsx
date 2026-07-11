import Link from "next/link";
import { notFound } from "next/navigation";
import { getApplicationDetail } from "@/lib/services/vault";
import { resolveUserId } from "@/lib/auth/scoping";
import { ReviewPanel } from "@/components/vault/review-panel";
import { ExportBundleControls } from "@/components/vault/export-bundle-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DOCUMENT_TYPE_LABELS,
  APPLICATION_STATUS_LABELS,
  CORE_RULE,
  SENSITIVITY_LABELS,
} from "@/lib/vault";
import type { VaultApplicationStatus } from "@/generated/prisma/client";
import { ArrowLeft, FileText, CheckCircle, AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ApplicationWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await resolveUserId();
  const detail = await getApplicationDetail(id, userId);
  if (!detail) notFound();

  const { app, docSuggestions, review, canSubmit: ready } = detail;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <Link href="/vault" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Document Vault
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{app.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge>{APPLICATION_STATUS_LABELS[app.status as VaultApplicationStatus]}</Badge>
            {app.deadline && (
              <span className="text-sm text-muted-foreground">Deadline: {app.deadline.toLocaleDateString()}</span>
            )}
          </div>
          {app.opportunity && (
            <Link href={`/opportunities/${app.opportunityId}`} className="text-sm text-primary hover:underline mt-1 block">
              View opportunity →
            </Link>
          )}
        </div>
        <ExportBundleControls applicationId={id} hasSensitive={review.riskFlags.length > 0} />
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3 text-sm text-muted-foreground">
          {CORE_RULE}
        </CardContent>
      </Card>

      <ReviewPanel applicationId={id} review={review} canSubmit={ready} userApproved={app.userApproved} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Application Fields</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {app.fields.map((field) => (
              <div key={field.id} className="text-sm border-b border-border/50 pb-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{field.label}</span>
                  {field.isRequired && <span className="text-red-500 text-xs">required</span>}
                  {field.isComplete ? (
                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  )}
                </div>
                <p className="text-muted-foreground mt-0.5">{field.value || "—"}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Required Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {docSuggestions.map(({ requirement, suggestions }) => (
              <div key={requirement.id} className="border-b border-border/50 pb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{requirement.requirementName}</span>
                  {requirement.isAttached ? (
                    <Badge variant="outline" className="text-emerald-600">Attached</Badge>
                  ) : requirement.isRequired ? (
                    <Badge variant="outline" className="text-amber-600">Missing</Badge>
                  ) : (
                    <Badge variant="outline">Optional</Badge>
                  )}
                </div>
                {requirement.document && (
                  <p className="text-xs text-muted-foreground">
                    Using: {requirement.document.title} ({SENSITIVITY_LABELS[requirement.document.sensitivityLevel]})
                  </p>
                )}
                {!requirement.isAttached && suggestions.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-muted-foreground">Suggested from vault:</p>
                    {suggestions.slice(0, 2).map((s) => (
                      <div key={s.documentId} className="text-xs flex justify-between bg-secondary/50 rounded px-2 py-1">
                        <span>{s.title}</span>
                        <span>{s.confidence}% match · {s.expirationStatus}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Checklist</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {app.checklist.map((item) => (
              <li key={item.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={item.isCompleted} readOnly className="rounded" />
                <span className={item.isCompleted ? "line-through text-muted-foreground" : ""}>{item.title}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {app.submissionInstructions && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Submission Instructions</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{app.submissionInstructions}</CardContent>
        </Card>
      )}

      {app.evidenceLogs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Evidence Log</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {app.evidenceLogs.map((log) => (
                <li key={log.id} className="border-b border-border/50 pb-2">
                  <span className="font-medium">{log.eventType}</span>
                  {log.confirmationNumber && <span className="ml-2 text-muted-foreground">#{log.confirmationNumber}</span>}
                  <p className="text-xs text-muted-foreground">{log.createdAt.toLocaleDateString()} · {log.submittedBy}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
