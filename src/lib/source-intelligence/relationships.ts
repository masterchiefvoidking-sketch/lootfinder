import type { SourceRelationshipNode } from "./types";
import type { SourceRelationshipType } from "@/generated/prisma/client";

export const RELATIONSHIP_LABELS: Record<SourceRelationshipType, string> = {
  FEDERAL_TO_STATE: "Federal → State Program",
  STATE_TO_COUNTY: "State → County Program",
  COUNTY_TO_CITY: "County → City Program",
  PROGRAM_TO_UTILITY: "Program → Utility Rebate",
  UTILITY_TO_MANUFACTURER: "Utility → Manufacturer Promotion",
  PARENT_TO_CHILD: "Parent → Child",
  RELATED: "Related Source",
};

export function buildRelationshipTree(
  sourceId: string,
  sourceName: string,
  relationships: {
    parentId: string;
    childId: string;
    parentName: string;
    childName: string;
    relationType: SourceRelationshipType;
  }[]
): SourceRelationshipNode {
  const children = relationships
    .filter((r) => r.parentId === sourceId)
    .map((r) => ({
      id: r.childId,
      name: r.childName,
      relationType: RELATIONSHIP_LABELS[r.relationType],
      children: buildRelationshipTree(r.childId, r.childName, relationships).children,
    }));

  return { id: sourceId, name: sourceName, relationType: "root", children };
}

export function findLayeredOpportunities(
  sourceId: string,
  relationships: { parentId: string; childId: string; relationType: SourceRelationshipType }[]
): string[] {
  const related = new Set<string>();
  const queue = [sourceId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const r of relationships) {
      if (r.parentId === current && !related.has(r.childId)) {
        related.add(r.childId);
        queue.push(r.childId);
      }
      if (r.childId === current && !related.has(r.parentId)) {
        related.add(r.parentId);
        queue.push(r.parentId);
      }
    }
  }

  related.delete(sourceId);
  return [...related];
}

export function inferRelationshipType(
  parentCategory: string | null,
  childCategory: string | null
): SourceRelationshipType {
  if (parentCategory === "FEDERAL" && childCategory === "STATE") return "FEDERAL_TO_STATE";
  if (parentCategory === "STATE" && childCategory === "COUNTY") return "STATE_TO_COUNTY";
  if (parentCategory === "COUNTY" && childCategory === "CITY") return "COUNTY_TO_CITY";
  if (parentCategory === "GOVERNMENT" && childCategory === "UTILITY") return "PROGRAM_TO_UTILITY";
  if (parentCategory === "UTILITY" && childCategory === "MANUFACTURER") return "UTILITY_TO_MANUFACTURER";
  return "RELATED";
}
