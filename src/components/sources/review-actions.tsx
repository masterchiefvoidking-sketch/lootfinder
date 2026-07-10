"use client";

import { useRouter } from "next/navigation";
import { updateImportStatusAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

interface ReviewActionsProps {
  draftId: string;
  status: string;
}

export function ReviewActions({ draftId, status }: ReviewActionsProps) {
  const router = useRouter();

  async function handleAction(newStatus: string) {
    const result = await updateImportStatusAction(draftId, newStatus);
    if (result?.error) {
      alert(result.error);
      return;
    }
    router.refresh();
  }

  if (status === "APPROVED") {
    return <p className="text-sm text-emerald-400">Approved and published to dashboard.</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "APPROVED" && (
        <Button size="sm" onClick={() => handleAction("APPROVED")}>
          Approve & Publish
        </Button>
      )}
      {["NEEDS_REVIEW", "IMPORTED", "DUPLICATE"].includes(status) && (
        <>
          <Button size="sm" variant="outline" onClick={() => handleAction("NEEDS_REVIEW")}>
            Mark Needs Review
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleAction("REJECTED")}>
            Reject
          </Button>
          <Button size="sm" variant="destructive" onClick={() => handleAction("SCAM_BAD_SOURCE")}>
            Flag Scam
          </Button>
        </>
      )}
      {status === "DUPLICATE" && (
        <Button size="sm" variant="secondary" onClick={() => handleAction("NEEDS_REVIEW")}>
          Not a Duplicate — Review
        </Button>
      )}
    </div>
  );
}
