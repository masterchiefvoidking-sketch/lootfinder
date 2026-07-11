import Link from "next/link";
import { getWatchtowerDashboard, generateRadarDigest } from "@/lib/services/radar";
import { RadarSettingsForm } from "@/components/radar/radar-settings-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RadarSettingsPage() {
  const tower = await getWatchtowerDashboard();
  const digest = await generateRadarDigest();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/radar" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Watchtower
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" />
          Quiet Hours & Digests
        </h1>
      </div>

      <RadarSettingsForm settings={tower.settings} />

      {digest && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Latest Digest: {digest.title}</CardTitle>
            <p className="text-sm text-muted-foreground">{digest.summary}</p>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {digest.eventCount} events · Generated {digest.createdAt.toLocaleString()}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
