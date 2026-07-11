import { prisma } from "@/lib/prisma";
import type {
  GraphNodeType,
  GraphEdgeType,
  RelationshipConfidence,
  EvidenceType,
} from "@/generated/prisma/client";
import {
  traverseGraph,
  getRelatedNodes,
  toVisualization,
  buildDependencyChain,
  detectDependenciesForGoal,
  findAlternatives,
  generateGoalRoadmap,
  getAllGoalRoadmaps,
  INDUSTRY_MAPS,
  enrichIndustryCounts,
  buildGeographicClusters,
  detectPatterns,
  explainRelationship,
  OPPORTUNITY_CHAINS,
  GOAL_TEMPLATES,
  type ExplorerSection,
  type GraphNodeData,
  type GraphEdgeData,
} from "@/lib/oin";

const CACHE_TTL_MS = 120_000;
const graphCache = new Map<string, { data: unknown; expires: number }>();

function getCached<T>(key: string): T | null {
  const entry = graphCache.get(key);
  if (!entry || Date.now() > entry.expires) return null;
  return entry.data as T;
}

function setCache(key: string, data: unknown) {
  graphCache.set(key, { data, expires: Date.now() + CACHE_TTL_MS });
}

export async function buildGraphFromData() {
  const cached = getCached<{ nodeCount: number; edgeCount: number }>("graph-stats");
  if (cached) return cached;

  const [opportunities, sources, projects] = await Promise.all([
    prisma.opportunity.findMany({ include: { source: true, tags: true, requiredDocuments: true } }),
    prisma.source.findMany(),
    prisma.project.findMany({ take: 50 }),
  ]);

  let nodeCount = await prisma.graphNode.count();
  let edgeCount = await prisma.graphEdge.count();

  if (nodeCount === 0) {
    for (const opp of opportunities) {
      const node = await prisma.graphNode.upsert({
        where: { id: `opp-${opp.id}` },
        create: {
          id: `opp-${opp.id}`,
          nodeType: mapCategoryToNodeType(opp.category),
          label: opp.title,
          externalId: opp.id,
          description: opp.summary,
          industry: inferIndustry(opp.category),
          state: extractState(opp.locationLimits),
        },
        update: { label: opp.title, description: opp.summary },
      });

      if (opp.source) {
        const srcNode = await ensureSourceNode(opp.source);
        await ensureEdge(node.id, srcNode.id, "PROVIDED_BY", "LIKELY", true, `Provided by ${opp.source.name}`, opp.source.name);
      }

      for (const doc of opp.requiredDocuments) {
        const docNode = await prisma.graphNode.upsert({
          where: { id: `doc-req-${doc.id}` },
          create: {
            id: `doc-req-${doc.id}`,
            nodeType: "DOCUMENT",
            label: doc.name,
            externalId: doc.id,
            description: `Required for ${opp.title}`,
          },
          update: {},
        });
        await ensureEdge(`opp-${opp.id}`, docNode.id, "REQUIRES", "CONFIRMED", true, `${opp.title} requires ${doc.name}`, "program_rules");
      }
    }

    for (const i of INDUSTRY_MAPS) {
      await prisma.industryMap.upsert({
        where: { slug: i.slug },
        create: {
          slug: i.slug,
          industry: i.industry,
          name: i.name,
          description: i.description,
          opportunityCategories: JSON.stringify(i.topCategories),
          keywords: JSON.stringify(i.topCategories),
        },
        update: { name: i.name, description: i.description },
      });
    }

    for (const chain of OPPORTUNITY_CHAINS) {
      await prisma.opportunityChain.upsert({
        where: { slug: chain.slug },
        create: {
          slug: chain.slug,
          name: chain.name,
          description: chain.description,
          goalType: chain.goalType,
          steps: JSON.stringify(chain.steps),
        },
        update: { steps: JSON.stringify(chain.steps) },
      });
    }

    for (const goal of GOAL_TEMPLATES) {
      await prisma.goalTemplate.upsert({
        where: { slug: goal.slug },
        create: {
          slug: goal.slug,
          name: goal.name,
          description: goal.description,
          goalType: goal.goalType,
          chainSlug: goal.chainSlug,
        },
        update: {},
      });
    }

    for (let i = 0; i < opportunities.length; i++) {
      for (let j = i + 1; j < opportunities.length; j++) {
        const a = opportunities[i];
        const b = opportunities[j];
        if (a.category === b.category && a.id !== b.id) {
          await ensureEdge(
            `opp-${a.id}`,
            `opp-${b.id}`,
            "RELATED_TO",
            "POSSIBLE",
            false,
            `Both are ${a.category.replace(/_/g, " ").toLowerCase()} programs`,
            "category_analysis"
          );
        }
        if (areComplementary(a.category, b.category)) {
          await ensureEdge(
            `opp-${a.id}`,
            `opp-${b.id}`,
            "POTENTIALLY_COMPATIBLE_WITH",
            "LIKELY",
            false,
            `${a.category} may combine with ${b.category} — verify eligibility`,
            "compatibility_rules"
          );
        }
      }
    }

    for (const project of projects) {
      await prisma.graphNode.upsert({
        where: { id: `proj-${project.id}` },
        create: {
          id: `proj-${project.id}`,
          nodeType: "PROJECT",
          label: project.name,
          externalId: project.id,
          description: project.description,
          industry: project.industry,
        },
        update: {},
      });
    }

    nodeCount = await prisma.graphNode.count();
    edgeCount = await prisma.graphEdge.count();

    await prisma.knowledgeSnapshot.create({
      data: {
        nodeCount,
        edgeCount,
        snapshotData: JSON.stringify({ builtAt: new Date().toISOString() }),
      },
    });
  }

  const stats = { nodeCount, edgeCount };
  setCache("graph-stats", stats);
  return stats;
}

async function ensureSourceNode(source: { id: string; name: string; type: string }) {
  const nodeType = mapSourceTypeToNodeType(source.type);
  return prisma.graphNode.upsert({
    where: { id: `src-${source.id}` },
    create: {
      id: `src-${source.id}`,
      nodeType,
      label: source.name,
      externalId: source.id,
      description: `${source.type} source`,
    },
    update: { label: source.name },
  });
}

async function ensureEdge(
  sourceId: string,
  targetId: string,
  edgeType: GraphEdgeType,
  confidence: RelationshipConfidence,
  isObserved: boolean,
  reason: string,
  source: string
) {
  const existing = await prisma.graphEdge.findFirst({
    where: { sourceNodeId: sourceId, targetNodeId: targetId, edgeType },
  });
  if (existing) return existing;

  const edge = await prisma.graphEdge.create({
    data: {
      sourceNodeId: sourceId,
      targetNodeId: targetId,
      edgeType,
      confidence,
      isObserved,
      reason,
      source,
      lastVerifiedAt: isObserved ? new Date() : null,
    },
  });

  await prisma.relationshipEvidence.create({
    data: {
      edgeId: edge.id,
      evidenceType: isObserved ? "OBSERVED" : "INFERRED",
      description: reason,
    },
  });

  return edge;
}

function mapCategoryToNodeType(category: string): GraphNodeType {
  const map: Record<string, GraphNodeType> = {
    GRANTS: "GRANT",
    LOANS: "LOAN",
    REBATES: "REBATE",
    TAX_CREDITS: "TAX_CREDIT",
    DISCOUNTS: "COUPON",
    AUCTIONS: "AUCTION",
    MARKETPLACE_DEALS: "MARKETPLACE_LISTING",
  };
  return map[category] ?? "OPPORTUNITY";
}

function mapSourceTypeToNodeType(type: string): GraphNodeType {
  const map: Record<string, GraphNodeType> = {
    GOVERNMENT: "GOVERNMENT_AGENCY",
    SBA: "GOVERNMENT_AGENCY",
    BANK: "BANK",
    REBATE_PORTAL: "UTILITY",
    MANUFACTURER: "MANUFACTURER",
  };
  return map[type] ?? "ORGANIZATION";
}

function inferIndustry(category: string): string {
  const map: Record<string, string> = {
    TOOLS_EQUIPMENT: "construction",
    CONTRACTOR_SUPPLIES: "construction",
    VEHICLES_TRAILERS: "transportation",
    HOUSING_PROPERTY: "real_estate",
    BUSINESS_FUNDING: "professional_services",
  };
  return map[category] ?? "";
}

function extractState(location: string): string {
  const m = location.match(/\b([A-Z]{2})\b/);
  return m?.[1] ?? "";
}

function areComplementary(a: string, b: string): boolean {
  const pairs = [
    ["GRANTS", "LOANS"],
    ["REBATES", "TAX_CREDITS"],
    ["GRANTS", "REBATES"],
    ["LOANS", "REBATES"],
  ];
  return pairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

export async function getNetworkDashboard() {
  const stats = await buildGraphFromData();
  const [nodes, edges, chains, goals, industries, patterns, geo] = await Promise.all([
    prisma.graphNode.count(),
    prisma.graphEdge.count(),
    prisma.opportunityChain.findMany({ where: { isActive: true } }),
    prisma.goalTemplate.findMany(),
    prisma.industryMap.findMany(),
    getPatternInsights(),
    getGeographicOverview(),
  ]);

  return { stats: { nodeCount: nodes, edgeCount: edges }, chains, goals, industries, patterns, geo };
}

export async function exploreOpportunity(opportunityId: string) {
  await buildGraphFromData();
  const nodeId = `opp-${opportunityId}`;
  const opp = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: { source: true, requiredDocuments: true, projectOpportunities: { include: { project: true } } },
  });
  if (!opp) return null;

  const allNodes = await prisma.graphNode.findMany();
  const allEdges = await prisma.graphEdge.findMany({ include: { evidence: true } });

  const nodeData: GraphNodeData[] = allNodes.map((n) => ({
    id: n.id,
    nodeType: n.nodeType,
    label: n.label,
    externalId: n.externalId,
    description: n.description,
    industry: n.industry,
    state: n.state,
  }));

  const edgeData: GraphEdgeData[] = allEdges.map((e) => ({
    id: e.id,
    sourceNodeId: e.sourceNodeId,
    targetNodeId: e.targetNodeId,
    edgeType: e.edgeType,
    confidence: e.confidence,
    isObserved: e.isObserved,
    reason: e.reason,
    source: e.source,
    lastVerifiedAt: e.lastVerifiedAt,
  }));

  const { nodeIds, path } = traverseGraph(nodeId, edgeData, 2);
  const subgraphNodes = nodeData.filter((n) => nodeIds.has(n.id));
  const subgraphEdges = path;
  const visualization = toVisualization(subgraphNodes, subgraphEdges, nodeId);

  const related = getRelatedNodes(nodeId, nodeData, edgeData);
  const sections: ExplorerSection[] = [
    {
      title: "Related Programs",
      items: related
        .filter((r) => ["GRANT", "LOAN", "REBATE", "TAX_CREDIT", "OPPORTUNITY", "PROGRAM"].includes(r.node.nodeType))
        .slice(0, 6)
        .map((r) => ({
          id: r.node.id,
          label: r.node.label,
          nodeType: r.node.nodeType,
          confidence: r.edge.confidence,
          reason: r.edge.reason,
          href: r.node.externalId ? `/opportunities/${r.node.externalId}` : undefined,
        })),
    },
    {
      title: "Required Documents",
      items: related
        .filter((r) => r.edge.edgeType === "REQUIRES")
        .map((r) => ({
          id: r.node.id,
          label: r.node.label,
          confidence: r.edge.confidence,
          reason: r.edge.reason,
        })),
    },
    {
      title: "Provided By",
      items: related
        .filter((r) => r.edge.edgeType === "PROVIDED_BY")
        .map((r) => ({
          id: r.node.id,
          label: r.node.label,
          nodeType: r.node.nodeType,
          confidence: r.edge.confidence,
          reason: r.edge.reason,
        })),
    },
    {
      title: "Potentially Compatible",
      items: related
        .filter((r) => r.edge.edgeType === "POTENTIALLY_COMPATIBLE_WITH" || r.edge.edgeType === "COMPLEMENTS")
        .slice(0, 5)
        .map((r) => ({
          id: r.node.id,
          label: r.node.label,
          confidence: r.edge.confidence,
          reason: r.edge.reason,
          href: r.node.externalId && r.node.nodeType !== "DOCUMENT" ? `/opportunities/${r.node.externalId}` : undefined,
        })),
    },
    {
      title: "Compatible Projects",
      items: opp.projectOpportunities.map((po) => ({
        id: po.projectId,
        label: po.project.name,
        confidence: "CONFIRMED" as RelationshipConfidence,
        reason: `Linked to project (${po.status})`,
        href: `/projects/${po.projectId}`,
      })),
    },
  ];

  const allOpps = await prisma.opportunity.findMany();
  const alternatives = findAlternatives(
    { id: opp.id, title: opp.title, category: opp.category, estimatedValue: opp.estimatedValue, deadline: opp.deadline, summary: opp.summary, locationLimits: opp.locationLimits },
    allOpps.map((o) => ({ id: o.id, title: o.title, category: o.category, estimatedValue: o.estimatedValue, deadline: o.deadline, summary: o.summary, locationLimits: o.locationLimits }))
  );

  const deps = buildDependencyChain(detectDependenciesForGoal(opp.title + " " + opp.category));

  const explanations = related.slice(0, 5).map((r) =>
    explainRelationship(r.edge, [])
  );

  return {
    opportunity: opp,
    sections,
    alternatives,
    dependencies: deps,
    visualization,
    explanations,
    stats: { connectedNodes: nodeIds.size, connectedEdges: path.length },
  };
}

export async function getGoalRoadmap(slug: string) {
  return generateGoalRoadmap(slug);
}

export async function getAllGoals() {
  return getAllGoalRoadmaps();
}

export async function getIndustryExplorer(slug: string) {
  const map = await prisma.industryMap.findUnique({ where: { slug } });
  if (!map) return null;

  const categories = JSON.parse(map.opportunityCategories || "[]") as string[];
  const opportunities = await prisma.opportunity.findMany({
    where: categories.length ? { category: { in: categories as never[] } } : {},
    include: { score: true, source: true },
    take: 24,
  });

  return { map, opportunities, categories };
}

export async function getGeographicOverview() {
  const opportunities = await prisma.opportunity.findMany({
    select: { id: true, title: true, locationLimits: true, category: true },
  });
  return buildGeographicClusters(opportunities);
}

export async function getPatternInsights() {
  const opportunities = await prisma.opportunity.findMany({
    select: { id: true, category: true, sourceId: true, deadline: true },
  });
  const history = await prisma.searchHistory.findMany({
    take: 200,
    orderBy: { createdAt: "desc" },
  });
  const interactions = history
    .filter((h) => h.opportunityId)
    .map((h) => ({
      opportunityId: h.opportunityId!,
      category: "",
      action: h.action,
      timestamp: h.createdAt,
    }));

  return detectPatterns(interactions, opportunities);
}

export async function getChainExplorer(slug: string) {
  const chain = await prisma.opportunityChain.findUnique({ where: { slug } });
  if (!chain) return null;
  const steps = JSON.parse(chain.steps || "[]");
  return { ...chain, steps };
}

export async function seedOinData() {
  return buildGraphFromData();
}
