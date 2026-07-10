"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setUserApprovalAction, applyReusableAnswersAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ReviewResult } from "@/lib/vault";
import { AlertTriangle, CheckCircle, Shield } from "lucide-react";

export function ReviewPanel({
  applicationId,
  review,
  canSubmit: ready,
  userApproved,
}: {
  applicationId: string;
  review: ReviewResult;
  canSubmit: boolean;
  userApproved: boolean;
}) {
  const router = useRouter();
  const [approved, setApproved] = useState(userApproved);
  const [message, setMessage] = useState<string | null>(null);

  async function handleApprove() {
    await setUserApprovalAction(applicationId, true);
    setApproved(true);
    setMessage("Approval recorded. You may proceed to export and manually submit.");
    router.refresh();
  }

  async function applyAnswers() {
    await applyReusableAnswersAction(applicationId);
    setMessage("Reusable answers applied to empty fields.");
    router.refresh();
  }

  const hasIssues =
    review.missingFields.length > 0 ||
    review.missingDocuments.length > 0 ||
    review.expiredDocuments.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="h-4 w-4" />
          Review Mode
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasIssues ? (
          <div className="space-y-2 text-sm">
            {review.missingFields.length > 0 && (
              <IssueList title="Missing fields" items={review.missingFields} />
            )}
            {review.missingDocuments.length > 0 && (
              <IssueList title="Missing documents" items={review.missingDocuments} />
            )}
            {review.expiredDocuments.length > 0 && (
              <IssueList title="Expired documents" items={review.expiredDocuments} variant="error" />
            )}
          </div>
        ) : (
          <p className="text-sm text-emerald-600 flex items-center gap-1">
            <CheckCircle className="h-4 w-4" /> All required fields and documents present
          </p>
        )}

        {review.riskFlags.length > 0 && (
          <div className="text-sm">
            <p className="font-medium text-amber-600 flex items-center gap-1 mb-1">
              <AlertTriangle className="h-4 w-4" /> Risk flags
            </p>
            <ul className="text-xs text-muted-foreground space-y-0.5">
              {review.riskFlags.map((f) => <li key={f}>• {f}</li>)}
            </ul>
          </div>
        )}

        {review.contractWarnings.map((w) => (
          <Badge key={w} variant="outline" className="text-amber-600">{w}</Badge>
        ))}

        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          <Button size="sm" variant="outline" onClick={applyAnswers}>Apply Reusable Answers</Button>
          {!approved ? (
            <Button size="sm" onClick={handleApprove} disabled={hasIssues}>
              I Approve — Ready for Manual Submission
            </Button>
          ) : (
            <Badge className="text-emerald-600">User approved</Badge>
          )}
        </div>

        {message && <p className="text-xs text-muted-foreground">{message}</p>}

        <p className="text-xs text-muted-foreground italic">
          LootFinder will never submit this application. Export your packet and submit manually through the official channel.
        </p>
      </CardContent>
    </Card>
  );
}

function IssueList({ title, items, variant }: { title: string; items: string[]; variant?: "error" }) {
  return (
    <div>
      <p className={`font-medium text-xs mb-1 ${variant === "error" ? "text-red-600" : "text-amber-600"}`}>{title}</p>
      <ul className="text-xs text-muted-foreground space-y-0.5">
        {items.map((item) => <li key={item}>• {item}</li>)}
      </ul>
    </div>
  );
}
