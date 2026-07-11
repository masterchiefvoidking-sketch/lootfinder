"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createWishlistAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function WishlistForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState("");
  const [targetPrice, setTargetPrice] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await createWishlistAction({
      name: name.trim(),
      keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean),
      targetPrice: targetPrice ? parseFloat(targetPrice) : undefined,
    });
    setName("");
    setKeywords("");
    setTargetPrice("");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Create Wishlist</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
          <Input placeholder="Name (e.g. Table Saw)" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 min-w-[150px]" />
          <Input placeholder="Keywords (comma-separated)" value={keywords} onChange={(e) => setKeywords(e.target.value)} className="flex-1 min-w-[200px]" />
          <Input placeholder="Target price" type="number" value={targetPrice} onChange={(e) => setTargetPrice(e.target.value)} className="w-32" />
          <Button type="submit" size="sm">Add</Button>
        </form>
      </CardContent>
    </Card>
  );
}
