"use client";

import { useRouter } from "next/navigation";
import { approveSourceReviewAction, rejectSourceReviewAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function SourceReviewActions({ reviewId }: { reviewId: string }) {
  const router = useRouter();

  return (
    <div className="flex gap-2 pt-1">
      <Button
        size="sm"
        onClick={async () => {
          await approveSourceReviewAction(reviewId);
          router.refresh();
        }}
      >
        Approve & Activate
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          await rejectSourceReviewAction(reviewId);
          router.refresh();
        }}
      >
        Reject
      </Button>
    </div>
  );
}
