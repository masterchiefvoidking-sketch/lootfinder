import Link from "next/link";
import { getFundingProjects, seedFundingProjects } from "@/lib/services/funding";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { PROJECT_TYPE_LABELS, COMPATIBILITY_DISCLAIMER } from "@/lib/funding";
import type { ProjectType } from "@/generated/prisma/client";
import { ProjectWizard } from "@/components/funding/project-wizard";
import { Layers, Plus, Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FundingPage() {
  await seedFundingProjects();
  const projects = await getFundingProjects();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Layers className="h-6 w-6 text-primary" />
          Funding Stack Planner
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          Organize grants, rebates, incentives, and financing into compatible funding stacks.
          {COMPATIBILITY_DISCLAIMER}
        </p>
      </div>

      <ProjectWizard />

      {projects.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No projects yet. Use the wizard above to create your first funding plan.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const budget = project.budgets[0];
            const sourceCount = project.fundingSources.length;
            const totalFunding = project.fundingSources.reduce((s, f) => s + f.amount, 0);
            return (
              <Link key={project.id} href={`/funding/${project.id}`}>
                <Card className="hover:bg-secondary/50 transition-colors h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{project.name}</CardTitle>
                      <Badge variant="outline">{project.priority}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {PROJECT_TYPE_LABELS[project.projectType as ProjectType]}
                      {project.location && ` · ${project.location}`}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Budget</span>
                      <span className="font-medium">{formatCurrency(project.estimatedBudget)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Funding Sources</span>
                      <span>{sourceCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Potential Funding</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(totalFunding)}</span>
                    </div>
                    {budget && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Gap</span>
                        <span>{formatCurrency(budget.remainingGap)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Confidence</span>
                      <span>{Math.round(project.confidenceScore)}%</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
