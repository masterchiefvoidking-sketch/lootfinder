import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import {
  listConnectorInstallations,
  getConnectorHealth,
} from "@/lib/connectors/service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { Plug } from "lucide-react";
import { getCachedConnectorCatalog } from "@/lib/performance/cache";

export const dynamic = "force-dynamic";

export default async function ConnectorsPage() {
  const ctx = await requireAuthContext();
  const [installations, definitions] = await Promise.all([
    listConnectorInstallations(ctx.userId),
    Promise.resolve(getCachedConnectorCatalog()),
  ]);

  const healthRows = await Promise.all(
    installations.slice(0, 12).map(async (inst) => ({
      id: inst.id,
      health: await getConnectorHealth(ctx.userId, inst.id).catch(() => null),
    })),
  );
  const healthMap = new Map(healthRows.map((h) => [h.id, h.health]));

  return (
    <div className="page-container page-section max-w-5xl">
      <PageHeader
        title="Connectors"
        description="Connect data sources safely. Every connector is labeled with its real capabilities — no hidden scraping."
        icon={Plug}
        breadcrumbs={[
          { label: "Integrations", href: "/integrations" },
          { label: "Connectors" },
        ]}
        actions={
          <Button size="sm" asChild>
            <Link href="/integrations">Integration Hub</Link>
          </Button>
        }
      />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your Installations</h2>
        {installations.length === 0 ? (
          <EmptyState
            icon={Plug}
            title="No connectors installed"
            description="Install a connector from the Integration Hub to import opportunities from CSV, JSON, or approved sources."
            primaryAction={{ label: "Open Integration Hub", href: "/integrations" }}
            secondaryAction={{ label: "Browse catalog", href: "/sources/connectors" }}
          />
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
                    <p className="text-xs text-muted-foreground">
                      Compliance: {def.compliance.status} · Credential: {inst.credentialState}
                    </p>
                  )}
                  {health?.reasons?.[0] && (
                    <p className="text-xs text-amber-400">{health.reasons[0]}</p>
                  )}
                  <Link href={`/integrations/${inst.id}`} className="text-primary text-xs hover:underline min-h-[32px] inline-flex items-center">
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
        <Link href="/sources/connectors" className="text-primary text-sm hover:underline min-h-[32px] inline-flex items-center">
          View full source connector catalog →
        </Link>
      </section>
    </div>
  );
}
