import Link from "next/link";
import { notFound } from "next/navigation";
import { getChainExplorer } from "@/lib/services/oin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, GitBranch } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ChainPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chain = await getChainExplorer(slug);
  if (!chain) notFound();

  const steps = chain.steps as { order: number; label: string; nodeType: string; description: string }[];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/network"><ArrowLeft className="h-4 w-4" /> Back</Link>
      </Button>
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <GitBranch className="h-6 w-6 text-primary" />
        {chain.name}
      </h1>
      <p className="text-sm text-muted-foreground">{chain.description}</p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Opportunity Chain</CardTitle>
        </CardHeader>
        <CardContent>
          {steps.map((step, i) => (
            <div key={i} className="flex items-start gap-3 py-3 border-b border-border/50 last:border-0">
              <span className="text-muted-foreground">{i > 0 ? "↓" : " "}</span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{step.label}</span>
                  <Badge variant="outline" className="text-[10px]">{step.nodeType.replace(/_/g, " ")}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
