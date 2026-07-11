import Link from "next/link";
import { getFundingProjects, seedFundingProjects } from "@/lib/services/funding";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { PROJECT_TYPE_LABELS, COMPATIBILITY_DISCLAIMER } from "@/lib/funding";
import type { ProjectType } from "@/generated/prisma/client";
import { ProjectWizard } from "@/components/funding/project-wizard";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { Layers, Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FundingPage() {
  await seedFundingProjects();
  const projects = await getFundingProjects();

  return (
    <div className="page-container page-section">
      <PageHeader
        title="Funding Stack Planner"
        description={`Organize grants, rebates, incentives, and financing into compatible funding stacks. ${COMPATIBILITY_DISCLAIMER}`}
        icon={Layers}
        breadcrumbs={[{ label: "Command Center", href: "/" }, { label: "Funding" }]}
      />

      <ProjectWizard />

      {projects.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No funding plans yet"
          description="Use the wizard above to create your first project and stack compatible funding sources."
          primaryAction={{ label: "View projects", href: "/projects" }}
          secondaryAction={{ label: "Discover grants", href: "/discover" }}
        />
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
