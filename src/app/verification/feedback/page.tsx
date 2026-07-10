import Link from "next/link";
import { getPendingFeedback } from "@/lib/services/vee";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const FEEDBACK_LABELS: Record<string, string> = {
  BROKEN_LINK: "Broken link",
  OUTDATED_INFO: "Outdated information",
  INCORRECT_SUMMARY: "Incorrect summary",
  EXPIRED_OPPORTUNITY: "Expired opportunity",
  NEW_OFFICIAL_INFO: "New official information",
};

export default async function VerificationFeedbackPage() {
  const feedback = await getPendingFeedback();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/verification">
            <ArrowLeft className="h-4 w-4" />
            Verification Hub
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          Feedback Review Queue
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          User reports are reviewed before affecting verification status.
        </p>
      </div>

      {feedback.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No pending feedback reports.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {feedback.map((f) => (
            <Card key={f.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm">
                    <Link href={`/opportunities/${f.opportunityId}`} className="hover:text-primary">
                      {f.opportunity.title}
                    </Link>
                  </CardTitle>
                  <Badge variant="outline">{f.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{FEEDBACK_LABELS[f.feedbackType] ?? f.feedbackType}</Badge>
                  <span className="text-xs text-muted-foreground">{f.createdAt.toLocaleDateString()}</span>
                </div>
                {f.description && <p className="text-muted-foreground">{f.description}</p>}
                {f.submittedUrl && (
                  <a href={f.submittedUrl} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">
                    Submitted URL
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
