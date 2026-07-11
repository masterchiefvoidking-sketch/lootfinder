"use client";

import { useTransition } from "react";
import { createWatchlistAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateWatchlistForm() {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-wrap gap-3 items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          await createWatchlistAction({
            name: String(fd.get("name") ?? ""),
            description: String(fd.get("description") ?? ""),
            category: String(fd.get("category") ?? ""),
          });
          e.currentTarget.reset();
        });
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="name" className="text-xs">Name</Label>
        <Input id="name" name="name" placeholder="Business Grants" required className="h-8 text-sm" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="category" className="text-xs">Category</Label>
        <Input id="category" name="category" placeholder="GRANTS" className="h-8 text-sm" />
      </div>
      <div className="space-y-1 flex-1 min-w-[200px]">
        <Label htmlFor="description" className="text-xs">Description</Label>
        <Input id="description" name="description" placeholder="Optional description" className="h-8 text-sm" />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Creating..." : "Add Watchlist"}
      </Button>
    </form>
  );
}
