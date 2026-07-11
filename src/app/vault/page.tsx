import Link from "next/link";
import { getVaultDashboard, seedVaultData } from "@/lib/services/vault";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DOCUMENT_TYPE_LABELS, APPLICATION_STATUS_LABELS, CORE_RULE } from "@/lib/vault";
import type { VaultApplicationStatus } from "@/generated/prisma/client";
import { DocumentUploadForm } from "@/components/vault/document-upload-form";
import { FolderLock, FileText, AlertTriangle, ClipboardList, Shield } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VaultPage() {
  await seedVaultData();
  const dashboard = await getVaultDashboard();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FolderLock className="h-6 w-6 text-primary" />
          Application & Document Vault
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          {CORE_RULE}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={FileText} title="Documents" value={String(dashboard.documentCount)} />
        <MetricCard icon={ClipboardList} title="Applications" value={String(dashboard.applicationCount)} />
        <MetricCard icon={Shield} title="Sensitive Docs" value={String(dashboard.sensitiveCount)} accent />
        <MetricCard icon={AlertTriangle} title="Expiring Soon" value={String(dashboard.expirationAlerts.length)} />
      </div>

      <DocumentUploadForm />

      {dashboard.expirationAlerts.length > 0 && (
        <Card className="border-amber-500/30">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
              Expiration Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {dashboard.expirationAlerts.map((alert) => (
              <div key={alert.documentId} className="flex justify-between">
                <span>{alert.title}</span>
                <Badge variant="outline" className={
                  alert.severity === "expired" ? "text-red-600" : alert.severity === "critical" ? "text-amber-600" : ""
                }>
                  {alert.severity === "expired" ? "Expired" : `${alert.daysUntilExpiry}d left`}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Documents</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.recentDocuments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
            ) : (
              <ul className="space-y-2">
                {dashboard.recentDocuments.map((doc) => (
                  <li key={doc.id} className="flex justify-between text-sm border-b border-border/50 pb-2">
                    <div>
                      <span className="font-medium">{doc.title}</span>
                      <p className="text-xs text-muted-foreground">
                        {DOCUMENT_TYPE_LABELS[doc.docType]} · v{doc.currentVersion}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">{doc.sensitivityLevel}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Applications</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.applications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No application workspaces yet.</p>
            ) : (
              <ul className="space-y-2">
                {dashboard.applications.map((app) => (
                  <li key={app.id}>
                    <Link href={`/vault/${app.id}`} className="flex justify-between text-sm hover:text-primary">
                      <span>{app.title}</span>
                      <Badge variant="outline">
                        {APPLICATION_STATUS_LABELS[app.status as VaultApplicationStatus]}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${accent ? "text-primary" : ""}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className={`text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}
