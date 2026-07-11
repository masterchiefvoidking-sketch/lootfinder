import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import {
  listConnectorInstallations,
  listConnectorDefinitions,
  getConnectorHealth,
} from "@/lib/connectors/service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plug, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ConnectorsPage() {
  const ctx = await requireAuthContext();
  const [installations, definitions] = await Promise.all([
    listConnectorInstallations(ctx.userId),
    Promise.resolve(listConnectorDefinitions()),
  ]);

  const healthRows = await Promise.all(
    installations.slice(0, 12).map(async (inst) => ({
      id: inst.id,
      health: await getConnectorHealth(ctx.userId, inst.id).catch(() => null),
    })),
  );
  const healthMap = new Map(healthRows.map((h) => [h.id, h.health]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/integrations">
            <ArrowLeft className="h-4 w-4" />
            Hub
          </Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Plug className="h-6 w-6 text-primary" />
          Connectors
        </h1>
      </div>

      <p className="text-sm text-muted-foreground max-w-3xl">
        Canonical connector registry — manual, mock, and disabled integrations are labeled truthfully.
        No connector performs prohibited scraping.
      </p>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your Installations</h2>
        {installations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No connectors installed. Connect from Integration Hub.</p>
        ) : (
          installations.map((inst) => {
            const def = definitions.find((d) => d.key === inst.connectorKey || d.legacyRegistryId === inst.registryId);
            const health = healthMap.get(inst.id);
            return (
              <Card key={inst.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between gap-2">
                    <CardTitle className="text-base">{inst.name}</CardTitle>
                    <div className="flex gap-1 flex-wrap justify-end">
                      {def && <Badge variant="outline">{def.status}</Badge>}
                      <Badge variant={inst.enabled ? "default" : "secondary"}>
                        {inst.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                      {health && <Badge variant="outline">{health.status}</Badge>}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p className="text-xs text-muted-foreground font-mono">{inst.connectorKey || inst.registryId}</p>
                  {def && (
                    <p className="text-xs">Compliance: {def.compliance.status} · Credential: {inst.credentialState}</p>
                  )}
                  {health?.reasons?.[0] && (
                    <p className="text-xs text-amber-600">{health.reasons[0]}</p>
                  )}
                  <Link href={`/integrations/${inst.id}`} className="text-primary text-xs hover:underline">
                    Manage →
                  </Link>
                </CardContent>
              </Card>
            );
          })
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Catalog ({definitions.length})</h2>
        <div className="grid gap-2 md:grid-cols-2">
          {definitions.slice(0, 8).map((d) => (
            <Card key={d.key} className="text-sm">
              <CardContent className="pt-4 space-y-1">
                <p className="font-medium">{d.name}</p>
                <p className="text-xs text-muted-foreground font-mono">{d.key}</p>
                <div className="flex gap-1 flex-wrap">
                  <Badge variant="outline">{d.status}</Badge>
                  <Badge variant="outline">{d.compliance.status}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Link href="/sources/connectors" className="text-primary text-sm hover:underline">
          View full source connector catalog →
        </Link>
      </section>
    </div>
  );
}
