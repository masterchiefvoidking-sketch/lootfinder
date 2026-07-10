"use client";

import { useRouter } from "next/navigation";
import { markSavedSearchCheckedAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function MarkCheckedButton({ searchId }: { searchId: string }) {
  const router = useRouter();

  async function handleClick() {
    await markSavedSearchCheckedAction(searchId);
    router.refresh();
  }

  return (
    <Button size="sm" variant="secondary" onClick={handleClick}>
      Mark checked today
    </Button>
  );
}
