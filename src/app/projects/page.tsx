import Link from "next/link";
import { getPlannerDashboard, seedPlannerProjects } from "@/lib/services/planner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { PROJECT_TYPE_LABELS, PROJECT_STATUS_LABELS, PLANNER_DISCLAIMER } from "@/lib/planner";
import type { ProjectType, ProjectStatus } from "@/generated/prisma/client";
import { ProjectPlannerWizard } from "@/components/planner/project-planner-wizard";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { FolderKanban, Target, CheckSquare, Link2, Activity } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  await seedPlannerProjects();
  const dashboard = await getPlannerDashboard();

  return (
    <div className="page-container page-section">
      <PageHeader
        title="Project Planner"
        description={`Organize opportunities, funding, purchases, documents, and tasks around real-world goals. ${PLANNER_DISCLAIMER}`}
        icon={FolderKanban}
        breadcrumbs={[{ label: "Command Center", href: "/" }, { label: "Projects" }]}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={FolderKanban} title="Total Projects" value={String(dashboard.totalProjects)} />
        <MetricCard icon={Target} title="Active Projects" value={String(dashboard.activeProjects)} />
        <MetricCard icon={CheckSquare} title="Total Tasks" value={String(dashboard.totalTasks)} />
        <MetricCard icon={Link2} title="Linked Opportunities" value={String(dashboard.linkedOpportunities)} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/funding" className="text-primary hover:underline">Funding Stack →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/discover" className="text-primary hover:underline">Find Opportunities →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/vault" className="text-primary hover:underline">Document Vault →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/marketplace" className="text-primary hover:underline">Marketplace →</Link>
      </div>

      <div id="create-project">
        <ProjectPlannerWizard />
      </div>

      {dashboard.projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to organize tasks, link opportunities, and track progress toward a goal."
          primaryAction={{ label: "Create project below", href: "#create-project" }}
          secondaryAction={{ label: "Find opportunities", href: "/discover" }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {dashboard.projects.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="hover:border-primary/40 transition-colors h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{project.name}</CardTitle>
                    <Badge variant={project.health >= 70 ? "success" : project.health >= 40 ? "secondary" : "danger"}>
                      {project.healthLabel}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {PROJECT_TYPE_LABELS[project.projectType as ProjectType]}
                    · {PROJECT_STATUS_LABELS[project.status as ProjectStatus]}
                  </p>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Budget</span>
                    <span className="font-medium">{formatCurrency(project.estimatedBudget)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Health Score</span>
                    <span>{project.health}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Opportunities</span>
                    <span>{project.projectOpportunities.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tasks</span>
                    <span>{project.tasks.length}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4 flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary shrink-0" />
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
