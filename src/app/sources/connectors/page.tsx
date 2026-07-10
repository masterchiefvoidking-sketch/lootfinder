import Link from "next/link";
import { SOURCE_CONNECTORS } from "@/lib/sources/connectors/registry";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, COLLECTION_METHOD_LABELS } from "@/lib/constants";
import { ArrowLeft, ShieldAlert, ShieldCheck } from "lucide-react";

export default function ConnectorsPage() {
  const enabled = SOURCE_CONNECTORS.filter((c) => c.enabled);
  const disabled = SOURCE_CONNECTORS.filter((c) => !c.enabled);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">Connector Registry</h1>
        <p className="text-sm text-muted-foreground">
          Defined source connectors. Automated scraping is disabled unless explicitly legal and enabled.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {SOURCE_CONNECTORS.map((connector) => (
          <Card key={connector.id} className={connector.collectionMethod === "SCRAPING" ? "border-red-500/30" : ""}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{connector.name}</CardTitle>
                  <CardDescription>{CATEGORY_LABELS[connector.category]}</CardDescription>
                </div>
                {connector.enabled ? (
                  <Badge variant="success" className="flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Enabled
                  </Badge>
                ) : (
                  <Badge variant="secondary">Disabled</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{COLLECTION_METHOD_LABELS[connector.collectionMethod]}</Badge>
                <Badge variant="outline">{connector.parserType}</Badge>
                <Badge variant="outline">{connector.allowedFrequency}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{connector.riskNotes}</p>
              <p className="text-xs">
                <span className="text-muted-foreground">Output: </span>
                {connector.outputFields.join(", ") || "—"}
              </p>
              {connector.collectionMethod === "SCRAPING" && (
                <p className="flex items-center gap-1 text-xs text-red-400">
                  <ShieldAlert className="h-3 w-3" /> Blocked — not permitted
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        {enabled.length} enabled · {disabled.length} disabled · Scraping connectors cannot be activated
      </p>
    </div>
  );
}
