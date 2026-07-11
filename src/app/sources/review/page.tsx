import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getImportQueue } from "@/lib/services/import-queue";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, IMPORT_METHOD_LABELS, IMPORT_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import type { ImportStatus } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

export default async function ReviewQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const validStatus = status && Object.keys(IMPORT_STATUS_LABELS).includes(status)
    ? (status as ImportStatus)
    : undefined;

  const userId = await resolveUserId();
  const drafts = await getImportQueue(userId, validStatus);
  const pending = drafts.filter((d) => ["IMPORTED", "NEEDS_REVIEW", "DUPLICATE"].includes(d.importStatus));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold">Import Review Queue</h1>
        <p className="text-sm text-muted-foreground">
          {pending.length} item{pending.length !== 1 ? "s" : ""} awaiting action
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <FilterLink label="All" href="/sources/review" active={!validStatus} />
        {(["NEEDS_REVIEW", "DUPLICATE", "APPROVED", "REJECTED", "SCAM_BAD_SOURCE"] as const).map((s) => (
          <FilterLink key={s} label={IMPORT_STATUS_LABELS[s]} href={`/sources/review?status=${s}`} active={validStatus === s} />
        ))}
      </div>

      {drafts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Queue empty. <Link href="/sources" className="text-primary hover:underline">Add sources</Link> to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {drafts.map((draft) => (
            <Card key={draft.id} className={draft.importStatus === "DUPLICATE" ? "border-amber-500/30" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <CardTitle className="text-base">
                      <Link href={`/sources/review/${draft.id}`} className="hover:text-primary">
                        {draft.title}
                      </Link>
                    </CardTitle>
                    <CardDescription className="line-clamp-2">{draft.summary || "No summary yet"}</CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={draft.importStatus} />
                    <span className="text-xs text-muted-foreground">{IMPORT_METHOD_LABELS[draft.importMethod]}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3 text-sm">
                <Badge variant="secondary">{CATEGORY_LABELS[draft.category]}</Badge>
                <span className="text-accent font-medium">{formatCurrency(draft.estimatedValue)}</span>
                <span className="text-muted-foreground">{formatDate(draft.deadline)}</span>
                {draft.duplicateNote && (
                  <span className="flex items-center gap-1 text-amber-400 text-xs">
                    <AlertTriangle className="h-3 w-3" /> {draft.duplicateNote}
                  </span>
                )}
                <Link href={`/sources/review/${draft.id}`} className="ml-auto text-xs text-primary hover:underline">
                  Review →
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterLink({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1 text-xs border transition-colors ${
        active ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:bg-secondary"
      }`}
    >
      {label}
    </Link>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "APPROVED" ? "success"
    : status === "DUPLICATE" || status === "NEEDS_REVIEW" ? "warning"
    : status === "SCAM_BAD_SOURCE" || status === "REJECTED" ? "danger"
    : "secondary";
  return <Badge variant={variant}>{IMPORT_STATUS_LABELS[status] ?? status}</Badge>;
}
