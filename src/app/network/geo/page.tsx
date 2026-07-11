import Link from "next/link";
import { getGeographicOverview, seedOinData } from "@/lib/services/oin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function GeoPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  await seedOinData();
  const { state } = await searchParams;
  const clusters = await getGeographicOverview();
  const filtered = state ? clusters.filter((c) => c.state === state) : clusters;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/network"><ArrowLeft className="h-4 w-4" /> Back</Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MapPin className="h-6 w-6 text-primary" />
          Geographic Intelligence
        </h1>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3 text-xs text-muted-foreground">
          Regional program clusters based on opportunity location data. Map overlays show concentration of programs by state and service area.
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((cluster) => (
          <Card key={cluster.state + cluster.city}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{cluster.location}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2">
              <p className="font-medium">{cluster.opportunityCount} opportunities</p>
              {cluster.programs.length > 0 && (
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {cluster.programs.map((p) => <li key={p}>· {p}</li>)}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
