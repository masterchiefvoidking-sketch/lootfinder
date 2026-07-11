import type { GoalRoadmap } from "./types";
import { OPPORTUNITY_CHAINS, getChainBySlug } from "./chains";

export const GOAL_TEMPLATES = [
  { slug: "start-business", name: "Start a Business", goalType: "start_business", chainSlug: "business-formation", description: "Formation, registration, funding, and launch" },
  { slug: "buy-equipment", name: "Buy Equipment", goalType: "buy_equipment", chainSlug: "work-truck", description: "Purchase vehicles, tools, or machinery with incentives" },
  { slug: "reduce-energy", name: "Reduce Energy Costs", goalType: "reduce_energy", chainSlug: "energy-efficiency", description: "Rebates, credits, and programs for energy upgrades" },
  { slug: "hire-employees", name: "Hire Employees", goalType: "hire_employees", chainSlug: "business-formation", description: "Workforce grants, training programs, and tax credits" },
  { slug: "purchase-property", name: "Purchase Property", goalType: "purchase_property", chainSlug: "business-formation", description: "Property grants, loans, and local programs" },
  { slug: "expand-operations", name: "Expand Operations", goalType: "expand_operations", chainSlug: "business-formation", description: "Growth capital, expansion grants, and incentives" },
];

export function generateGoalRoadmap(goalSlug: string): GoalRoadmap | null {
  const template = GOAL_TEMPLATES.find((g) => g.slug === goalSlug);
  if (!template) return null;

  const chain = getChainBySlug(template.chainSlug);
  return {
    goal: template.name,
    slug: template.slug,
    description: template.description,
    steps: chain?.steps ?? [],
  };
}

export function getAllGoalRoadmaps(): GoalRoadmap[] {
  return GOAL_TEMPLATES.map((t) => generateGoalRoadmap(t.slug)!).filter(Boolean);
}
