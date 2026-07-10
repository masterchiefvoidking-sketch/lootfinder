import Link from "next/link";
import { notFound } from "next/navigation";
import { getGoalRoadmap } from "@/lib/services/oin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function GoalRoadmapPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const roadmap = await getGoalRoadmap(slug);
  if (!roadmap) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/network"><ArrowLeft className="h-4 w-4" /> Back</Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Target className="h-6 w-6 text-primary" />
            {roadmap.goal}
          </h1>
          <p className="text-sm text-muted-foreground">{roadmap.description}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Opportunity Roadmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-0">
            {roadmap.steps.map((step, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                    {i + 1}
                  </div>
                  {i < roadmap.steps.length - 1 && <div className="w-px flex-1 bg-border my-1 min-h-[24px]" />}
                </div>
                <div className="pb-6">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{step.label}</span>
                    <Badge variant="outline" className="text-[10px]">{step.nodeType.replace(/_/g, " ")}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        This roadmap shows related opportunity types and requirements. Each step may involve multiple specific programs — search Discover to find matches.
      </p>
    </div>
  );
}
