import { prisma } from "@/lib/prisma";
import type { BusinessOpportunityDomain } from "@/generated/prisma/client";

export const DEFAULT_PLAYBOOKS = [
  {
    slug: "replace-siding",
    name: "Replace Siding",
    description: "Weatherization and siding replacement with rebates and supplier discounts",
    trades: ["siding", "exterior"],
    recommendedDomains: ["CONSTRUCTION_INCENTIVE", "MANUFACTURER_PROGRAM", "SUPPLIER_PROMOTION"],
    stepsJson: [
      "Audit existing siding and insulation needs",
      "Check utility rebate programs",
      "Request manufacturer contractor programs",
      "Compare supplier quotes",
      "Stack rebates with tax credits where eligible",
      "Schedule installation during promotion window",
    ],
    estimatedSavings: 5000,
    estimatedTimelineDays: 45,
  },
  {
    slug: "replace-roof",
    name: "Replace Roof",
    description: "Roof replacement with storm resiliency and energy incentives",
    trades: ["roofing"],
    recommendedDomains: ["CONSTRUCTION_INCENTIVE", "INSURANCE", "MANUFACTURER_PROGRAM"],
    stepsJson: [
      "Document roof condition and insurance requirements",
      "Research storm resiliency rebates",
      "Compare manufacturer warranties",
      "Collect required permits",
      "Apply for eligible grants before work begins",
    ],
    estimatedSavings: 8000,
    estimatedTimelineDays: 30,
  },
  {
    slug: "window-installation",
    name: "Window Installation",
    description: "Energy-efficient window upgrade playbook",
    trades: ["windows", "hvac"],
    recommendedDomains: ["CONSTRUCTION_INCENTIVE", "MANUFACTURER_PROGRAM"],
    stepsJson: [
      "Energy audit",
      "Utility rebate pre-approval",
      "Manufacturer rebate registration",
      "Installer certification check",
      "Document before/after for rebate claims",
    ],
    estimatedSavings: 3000,
    estimatedTimelineDays: 21,
  },
  {
    slug: "fleet-purchase",
    name: "Fleet Purchase",
    description: "Commercial fleet acquisition with financing and incentives",
    trades: ["fleet"],
    recommendedDomains: ["FUEL_FLEET", "EQUIPMENT", "GOVERNMENT_GRANT"],
    stepsJson: [
      "Define fleet requirements",
      "Research EV/fleet replacement grants",
      "Compare dealer fleet programs",
      "Evaluate fuel card programs",
      "Model total cost of ownership",
    ],
    estimatedSavings: 15000,
    estimatedTimelineDays: 60,
  },
  {
    slug: "equipment-replacement",
    name: "Equipment Replacement",
    description: "Heavy equipment upgrade with surplus and financing options",
    trades: ["equipment"],
    recommendedDomains: ["EQUIPMENT", "SURPLUS_LIQUIDATION", "GOVERNMENT_GRANT"],
    stepsJson: [
      "Assess equipment utilization",
      "Search surplus and auction listings",
      "Apply for equipment grants if eligible",
      "Compare rental vs buy",
      "Document ROI for tax purposes",
    ],
    estimatedSavings: 20000,
    estimatedTimelineDays: 45,
  },
] as const;

export async function seedPlaybooksIfEmpty() {
  const count = await prisma.businessPlaybook.count();
  if (count > 0) return;
  for (const pb of DEFAULT_PLAYBOOKS) {
    await prisma.businessPlaybook.create({
      data: {
        slug: pb.slug,
        name: pb.name,
        description: pb.description,
        trades: JSON.stringify(pb.trades),
        recommendedDomains: JSON.stringify(pb.recommendedDomains),
        stepsJson: JSON.stringify(pb.stepsJson),
        estimatedSavings: pb.estimatedSavings,
        estimatedTimelineDays: pb.estimatedTimelineDays,
      },
    });
  }
}

export async function listPlaybooks() {
  await seedPlaybooksIfEmpty();
  return prisma.businessPlaybook.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
}

export async function getPlaybookBySlug(slug: string) {
  await seedPlaybooksIfEmpty();
  return prisma.businessPlaybook.findUnique({ where: { slug } });
}

export function parsePlaybookDomains(json: string): BusinessOpportunityDomain[] {
  try {
    return JSON.parse(json) as BusinessOpportunityDomain[];
  } catch {
    return [];
  }
}

export function parsePlaybookSteps(json: string): string[] {
  try {
    return JSON.parse(json) as string[];
  } catch {
    return [];
  }
}
