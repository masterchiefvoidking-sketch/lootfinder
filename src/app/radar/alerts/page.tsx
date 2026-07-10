import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { seedRadarData } from "@/lib/services/radar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  await seedRadarData();
  const alerts = await prisma.radarEvent.findMany({
    include: { opportunity: true, diffs: true },
    orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }],
    take: 50,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/radar" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Watchtower
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bell className="h-6 w-6 text-primary" />
          Radar Alerts
        </h1>
      </div>

      <div className="space-y-2">
        {alerts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No alerts yet. Run a scan from the Watchtower.
            </CardContent>
          </Card>
        ) : (
          alerts.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="py-3">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={alert.severity === "CRITICAL" || alert.severity === "IMPORTANT" ? "danger" : "secondary"} className="text-[10px]">
                    {alert.severity}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">{alert.changeType.replace(/_/g, " ")}</Badge>
                  <span className="text-xs text-muted-foreground">{alert.createdAt.toLocaleString()}</span>
                </div>
                <Link href={`/radar/diff/${alert.id}`} className="font-medium hover:text-primary">
                  {alert.title}
                </Link>
                <p className="text-sm text-muted-foreground">{alert.recommendation}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
