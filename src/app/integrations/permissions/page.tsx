import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getIntegrationHubDashboard } from "@/lib/services/connectors";
import { PERMISSION_LABELS } from "@/lib/connectors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RevokeConnectorButton } from "@/components/connectors/revoke-connector-button";
import { Shield, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PermissionsPage() {
  const userId = await resolveUserId();
  const hub = await getIntegrationHubDashboard(userId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/integrations" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Integration Hub
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          Permission Center
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage granted permissions, view access history, and revoke connections.
          Changes take effect immediately.
        </p>
      </div>

      {hub.connectors.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No connections yet. <Link href="/integrations" className="text-primary hover:underline">Connect a service →</Link>
          </CardContent>
        </Card>
      ) : (
        hub.connectors.map((connector) => (
          <Card key={connector.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{connector.name}</CardTitle>
                <Badge variant={connector.status === "ACTIVE" ? "success" : "secondary"}>
                  {connector.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                {connector.connectorPermissions.map((perm) => (
                  <div key={perm.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium">{PERMISSION_LABELS[perm.scope]}</p>
                      <p className="text-xs text-muted-foreground">{perm.explanation}</p>
                    </div>
                    <Badge variant={perm.granted ? "success" : "outline"}>
                      {perm.granted ? "Granted" : "Revoked"}
                    </Badge>
                  </div>
                ))}
              </div>
              {connector.lastSyncAt && (
                <p className="text-xs text-muted-foreground">
                  Last sync: {connector.lastSyncAt.toLocaleString()}
                </p>
              )}
              <div className="flex gap-2 pt-1">
                <Link href={`/integrations/${connector.id}`} className="text-xs text-primary hover:underline">
                  View details →
                </Link>
                {connector.status !== "REVOKED" && (
                  <RevokeConnectorButton connectorId={connector.id} name={connector.name} />
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
