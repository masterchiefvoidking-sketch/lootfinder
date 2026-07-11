import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getIntegrationHubDashboard, seedConnectorHub } from "@/lib/services/connectors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConnectIntegrationButton } from "@/components/connectors/connect-integration-button";
import { RunSyncButton } from "@/components/connectors/run-sync-button";
import {
  Plug,
  Shield,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  Link2,
} from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_VARIANT: Record<string, "success" | "danger" | "secondary" | "outline"> = {
  ACTIVE: "success",
  ERROR: "danger",
  REVOKED: "outline",
  PENDING_AUTH: "secondary",
  INACTIVE: "secondary",
  DISABLED: "outline",
};

export default async function IntegrationsPage() {
  const userId = await resolveUserId();
  await seedConnectorHub(userId);
  const hub = await getIntegrationHubDashboard(userId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Plug className="h-6 w-6 text-primary" />
          Connectors & Integration Hub
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
          Securely connect external services to import, organize, and synchronize your loot data.
          {hub.disclaimer}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Link2} label="Connected" value={String(hub.stats.total)} />
        <MetricCard icon={CheckCircle2} label="Active" value={String(hub.stats.active)} accent />
        <MetricCard icon={AlertTriangle} label="Errors" value={String(hub.stats.errors)} />
        <MetricCard icon={Activity} label="Avg Health" value={`${hub.stats.avgHealth}%`} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/integrations/permissions" className="text-primary hover:underline">Permission Center →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/integrations/activity" className="text-primary hover:underline">Activity Log →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/integrations/import" className="text-primary hover:underline">File Import →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/sources/connectors" className="text-primary hover:underline">Source Connectors →</Link>
      </div>

      {hub.connectors.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Your Connections</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {hub.connectors.map((connector) => (
              <Card key={connector.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{connector.name}</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {hub.categoryLabels[connector.category]} · {connector.provider}
                      </p>
                    </div>
                    <Badge variant={STATUS_VARIANT[connector.status] ?? "outline"}>
                      {connector.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="outline">Health: {connector.healthScore}%</Badge>
                    {connector.isReadOnly && <Badge variant="outline">Read-only</Badge>}
                    <Badge variant="outline">{connector.syncFrequency}</Badge>
                  </div>
                  {connector.lastSyncAt && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Last sync: {connector.lastSyncAt.toLocaleString()}
                    </p>
                  )}
                  {connector.lastError && (
                    <p className="text-xs text-red-400">{connector.lastError}</p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Link
                      href={`/integrations/${connector.id}`}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      Manage <ArrowRight className="h-3 w-3" />
                    </Link>
                    <RunSyncButton connectorId={connector.id} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Available Connectors</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {hub.available.map((def) => (
            <Card key={def.registryId} className="hover:border-primary/30 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{def.name}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {hub.categoryLabels[def.category]} · v{def.version}
                </p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-xs text-muted-foreground line-clamp-2">{def.description}</p>
                <div className="flex flex-wrap gap-1">
                  {def.defaultPermissions.slice(0, 2).map((p) => (
                    <Badge key={p} variant="outline" className="text-[10px]">{p.replace(/_/g, " ")}</Badge>
                  ))}
                  {def.isReadOnly && <Badge variant="outline" className="text-[10px]">Read-only</Badge>}
                </div>
                <ConnectIntegrationButton registryId={def.registryId} name={def.name} />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {hub.recentActivity.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Activity</h2>
            <Link href="/integrations/activity" className="text-xs text-primary hover:underline">View all →</Link>
          </div>
          <Card>
            <CardContent className="py-3 space-y-2">
              {hub.recentActivity.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-start gap-2 text-sm border-b border-border/50 pb-2 last:border-0">
                  <Badge variant="outline" className="text-[10px] shrink-0">{a.activityType.replace(/_/g, " ")}</Badge>
                  <div>
                    <p className="font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.description || "—"} · {a.createdAt.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-4">
          <p className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Security Principles
          </p>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            <li>• User-authorized — every connection requires explicit consent</li>
            <li>• Read-only by default — write permissions need separate approval</li>
            <li>• Revocable — disconnect anytime, changes take effect immediately</li>
            <li>• No purchases, submissions, or account modifications without explicit approval</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card className={accent ? "border-primary/30" : undefined}>
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
          <Icon className="h-3.5 w-3.5" />
          {label}
        </div>
        <p className={`text-xl font-bold ${accent ? "text-primary" : ""}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
