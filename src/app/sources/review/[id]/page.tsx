import { notFound } from "next/navigation";
import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getImportDraftById } from "@/lib/services/import-queue";
import { ReviewActions } from "@/components/sources/review-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, IMPORT_METHOD_LABELS, IMPORT_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ReviewDraftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await resolveUserId();
  const draft = await getImportDraftById(id, userId);
  if (!draft) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources/review"><ArrowLeft className="h-4 w-4" /> Back to queue</Link>
      </Button>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{IMPORT_STATUS_LABELS[draft.importStatus]}</Badge>
          <Badge variant="outline">{IMPORT_METHOD_LABELS[draft.importMethod]}</Badge>
          <Badge variant="outline">{CATEGORY_LABELS[draft.category]}</Badge>
        </div>
        <h1 className="text-2xl font-bold">{draft.title}</h1>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Draft Details</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <div><span className="text-muted-foreground">Summary: </span>{draft.summary || "—"}</div>
          <div><span className="text-muted-foreground">Value: </span>{formatCurrency(draft.estimatedValue)}</div>
          <div><span className="text-muted-foreground">Deadline: </span>{formatDate(draft.deadline)}</div>
          <div><span className="text-muted-foreground">Location: </span>{draft.locationLimits || "—"}</div>
          <div><span className="text-muted-foreground">Eligibility: </span>{draft.eligibility || "—"}</div>
          {draft.sourceUrl && (
            <div>
              <a href={draft.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                <ExternalLink className="h-3 w-3" /> {draft.sourceUrl}
              </a>
            </div>
          )}
          {draft.duplicateNote && (
            <div className="text-amber-400">Duplicate note: {draft.duplicateNote}</div>
          )}
          {draft.source && (
            <div><span className="text-muted-foreground">Source: </span>{draft.source.name}</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Review Actions</CardTitle></CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">
            Approving scores this opportunity and publishes it to the main dashboard.
          </p>
          <ReviewActions draftId={draft.id} status={draft.importStatus} />
        </CardContent>
      </Card>
    </div>
  );
}
