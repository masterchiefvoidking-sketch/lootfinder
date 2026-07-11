import Link from "next/link";
import { getRadarRules } from "@/lib/services/radar";
import { DEFAULT_RADAR_RULES } from "@/lib/radar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Filter, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RulesPage() {
  const rules = await getRadarRules();
  const displayRules = rules.length
    ? rules
    : DEFAULT_RADAR_RULES.map((r, i) => ({
        id: `default-${i}`,
        name: r.name,
        explanation: r.explanation,
        condition: JSON.stringify(r.condition),
        isActive: true,
      }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/radar" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Watchtower
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Filter className="h-6 w-6 text-primary" />
          Radar Rules
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Editable, explainable rules that filter what triggers notifications.
        </p>
      </div>

      <div className="space-y-3">
        {displayRules.map((rule) => (
          <Card key={rule.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{rule.name}</CardTitle>
                <Badge variant={"isActive" in rule && rule.isActive ? "success" : "secondary"}>
                  {"isActive" in rule && rule.isActive ? "Active" : "Active"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="text-sm">
              <p className="text-muted-foreground">{rule.explanation}</p>
              <pre className="text-xs mt-2 p-2 bg-secondary rounded overflow-x-auto">
                {typeof rule.condition === "string" ? rule.condition : JSON.stringify(rule.condition, null, 2)}
              </pre>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
