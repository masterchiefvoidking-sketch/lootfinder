"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitVerificationFeedbackAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquareWarning } from "lucide-react";

const FEEDBACK_TYPES = [
  { value: "BROKEN_LINK", label: "Broken link" },
  { value: "OUTDATED_INFO", label: "Outdated information" },
  { value: "INCORRECT_SUMMARY", label: "Incorrect summary" },
  { value: "EXPIRED_OPPORTUNITY", label: "Expired opportunity" },
  { value: "NEW_OFFICIAL_INFO", label: "New official information" },
] as const;

export function VerificationFeedbackForm({ opportunityId }: { opportunityId: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit(feedbackType: string) {
    setLoading(true);
    setSelected(feedbackType);
    await submitVerificationFeedbackAction({
      opportunityId,
      feedbackType,
      description,
    });
    setSubmitted(true);
    router.refresh();
    setLoading(false);
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <MessageSquareWarning className="h-4 w-4 text-primary" />
          Report an Issue
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Reports enter a moderation queue before affecting verification status.
        </p>
        <textarea
          className="w-full rounded-md border bg-background px-3 py-2 text-sm min-h-[60px]"
          placeholder="Optional details or URL..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {FEEDBACK_TYPES.map(({ value, label }) => (
            <Button
              key={value}
              size="sm"
              variant={selected === value ? "default" : "outline"}
              disabled={loading || submitted}
              onClick={() => submit(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        {submitted && (
          <p className="text-sm text-primary border-l-2 border-primary pl-3">
            Thank you — your report has been submitted for review.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
