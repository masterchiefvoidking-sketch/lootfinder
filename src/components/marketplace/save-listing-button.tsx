"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveListingAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";

export function SaveListingButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    await saveListingAction(listingId);
    setSaved(true);
    router.refresh();
  }

  return (
    <Button size="sm" variant={saved ? "default" : "outline"} onClick={handleSave}>
      <Heart className={`h-4 w-4 mr-1.5 ${saved ? "fill-current" : ""}`} />
      {saved ? "Saved" : "Save Listing"}
    </Button>
  );
}
