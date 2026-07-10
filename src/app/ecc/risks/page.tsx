import Link from "next/link";
import { getRiskCenter } from "@/lib/services/ecc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RisksPage() {
  const risks = await getRiskCenter();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Command Center
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          Executive Risk Center
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {risks.length} issue{risks.length !== 1 ? "s" : ""} requiring attention
        </p>
      </div>

      {risks.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No active risks — all systems nominal.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {risks.map((r) => (
            <Card key={r.id} className={r.severity === "CRITICAL" ? "border-red-500/40" : undefined}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Badge variant={r.severity === "CRITICAL" || r.severity === "HIGH" ? "danger" : "secondary"}>
                    {r.severity}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">{r.category}</Badge>
                </div>
                <CardTitle className="text-base">
                  {r.href ? (
                    <Link href={r.href} className="hover:text-primary">{r.title}</Link>
                  ) : (
                    r.title
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">
                  <span className="font-medium">Suggested action:</span> {r.suggestedAction}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
