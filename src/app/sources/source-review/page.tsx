import Link from "next/link";
import { getSourceReviewQueue } from "@/lib/services/source-intelligence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DISCOVERY_METHOD_LABELS, CATEGORY_LABELS } from "@/lib/source-intelligence";
import { SourceReviewActions } from "@/components/source-intelligence/review-actions";
import { ArrowLeft, AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SourceReviewPage() {
  const reviews = await getSourceReviewQueue();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources/intelligence"><ArrowLeft className="h-4 w-4" /> Source Intelligence</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">Source Review Queue</h1>
        <p className="text-sm text-muted-foreground">
          {reviews.length} discovered source{reviews.length !== 1 ? "s" : ""} awaiting review before activation.
        </p>
      </div>

      {reviews.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No pending source reviews. <Link href="/sources/discover" className="text-primary hover:underline">Discover sources</Link> to add more.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <Card key={review.id} className={review.duplicateOfId ? "border-amber-500/30" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{review.name}</CardTitle>
                    {review.url && (
                      <a href={review.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                        {review.url}
                      </a>
                    )}
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {review.description && <p className="text-muted-foreground">{review.description}</p>}
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{DISCOVERY_METHOD_LABELS[review.discoveryMethod]}</Badge>
                  {review.primaryCategory && (
                    <Badge variant="secondary">{CATEGORY_LABELS[review.primaryCategory]}</Badge>
                  )}
                  {review.stateProvince && <Badge variant="outline">{review.stateProvince}</Badge>}
                </div>
                {review.duplicateOfId && (
                  <p className="flex items-center gap-1 text-amber-400 text-xs">
                    <AlertTriangle className="h-3 w-3" /> {review.reviewNotes}
                  </p>
                )}
                <SourceReviewActions reviewId={review.id} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
