import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveUserId } from "@/lib/auth/scoping";
import { getConnectorDetail, getConnectorHealth } from "@/lib/services/connectors";
import { PERMISSION_LABELS, CATEGORY_LABELS } from "@/lib/connectors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RunSyncButton } from "@/components/connectors/run-sync-button";
import { RevokeConnectorButton } from "@/components/connectors/revoke-connector-button";
import { ArrowLeft, Activity, Shield, RefreshCw } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ConnectorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await resolveUserId();

  let connector;
  let health;
  try {
    [connector, health] = await Promise.all([
      getConnectorDetail(id, userId),
      getConnectorHealth(id, userId),
    ]);
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/integrations" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Integration Hub
        </Link>
        <h1 className="text-2xl font-bold">{connector.name}</h1>
        <p className="text-sm text-muted-foreground">
          {CATEGORY_LABELS[connector.category]} · {connector.provider} · v{connector.version}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="py-3 text-center">
            <p className="text-xs text-muted-foreground">Status</p>
            <Badge className="mt-1">{connector.status}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 text-center">
            <p className="text-xs text-muted-foreground">Health Score</p>
            <p className="text-xl font-bold text-primary">{health.healthScore}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 text-center">
            <p className="text-xs text-muted-foreground">Sync Frequency</p>
            <p className="text-sm font-medium">{connector.syncFrequency}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-2">
        <RunSyncButton connectorId={connector.id} />
        {connector.status !== "REVOKED" && (
          <RevokeConnectorButton connectorId={connector.id} name={connector.name} />
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4" /> Permissions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {connector.connectorPermissions.map((p) => (
            <div key={p.id} className="flex justify-between text-sm">
              <span>{PERMISSION_LABELS[p.scope]}</span>
              <Badge variant={p.granted ? "success" : "outline"}>
                {p.granted ? "Granted" : "Revoked"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <RefreshCw className="h-4 w-4" /> Sync History
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {connector.syncs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No syncs yet.</p>
          ) : (
            connector.syncs.map((s) => (
              <div key={s.id} className="flex justify-between text-sm border-b border-border/50 pb-2">
                <div>
                  <Badge variant="outline" className="text-[10px]">{s.status}</Badge>
                  <span className="ml-2 text-muted-foreground">{s.syncType}</span>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>{s.recordsImported}/{s.recordsFound} imported</p>
                  <p>{s.createdAt.toLocaleString()}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" /> Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {connector.activities.slice(0, 10).map((a) => (
            <div key={a.id} className="text-sm border-b border-border/50 pb-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">{a.activityType.replace(/_/g, " ")}</Badge>
                <span className="font-medium">{a.title}</span>
              </div>
              <p className="text-xs text-muted-foreground">{a.createdAt.toLocaleString()}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
