"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { submitSourceDiscoveryAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DISCOVERY_METHOD_LABELS, CATEGORY_LABELS } from "@/lib/source-intelligence";
import { ArrowLeft } from "lucide-react";

export default function DiscoverSourcesPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [discoveryMethod, setDiscoveryMethod] = useState("USER_SUBMITTED");
  const [primaryCategory, setPrimaryCategory] = useState("");
  const [country, setCountry] = useState("United States");
  const [stateProvince, setStateProvince] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setLoading(true);
    const result = await submitSourceDiscoveryAction({
      name,
      url,
      description,
      discoveryMethod,
      primaryCategory: primaryCategory || undefined,
      country,
      stateProvince,
    });
    setMessage(
      result?.isDuplicate
        ? `Submitted for review (possible duplicate: ${result.duplicateReason})`
        : "Source submitted for review. It will be activated after approval."
    );
    setName("");
    setUrl("");
    setDescription("");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources/intelligence"><ArrowLeft className="h-4 w-4" /> Source Intelligence</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">Discover Sources</h1>
        <p className="text-sm text-muted-foreground">
          Submit new sources for review. All discovered sources enter a review queue before activation.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Submit a Source</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <input className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Source name *" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="URL" value={url} onChange={(e) => setUrl(e.target.value)} />
          <textarea className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm min-h-[80px]" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={discoveryMethod} onChange={(e) => setDiscoveryMethod(e.target.value)}>
            {Object.entries(DISCOVERY_METHOD_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={primaryCategory} onChange={(e) => setPrimaryCategory(e.target.value)}>
            <option value="">Category (optional)</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input className="rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
            <input className="rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="State/Province" value={stateProvince} onChange={(e) => setStateProvince(e.target.value)} />
          </div>
          <Button onClick={submit} disabled={loading || !name.trim()}>
            {loading ? "Submitting…" : "Submit for Review"}
          </Button>
          {message && <p className="text-sm text-muted-foreground border-l-2 border-primary pl-3">{message}</p>}
        </CardContent>
      </Card>

      <Card className="bg-muted/30">
        <CardContent className="pt-4 text-xs text-muted-foreground space-y-1">
          <p>Discovery methods: official directories, government listings, public APIs, RSS feeds, user submissions, and manual additions.</p>
          <p>Scraping is not permitted. All sources must comply with terms of use.</p>
        </CardContent>
      </Card>
    </div>
  );
}
