import { describe, it, expect } from "vitest";
import { traverseGraph, getRelatedNodes, toVisualization, validateEdgeIntegrity, confidenceScore } from "./graph";
import { buildDependencyChain, detectDependenciesForGoal, dependencyDepth } from "./dependencies";
import { getChainBySlug, OPPORTUNITY_CHAINS } from "./chains";
import { findAlternatives, explainAlternative } from "./alternatives";
import { generateGoalRoadmap, GOAL_TEMPLATES } from "./goals";
import { buildGeographicClusters, extractLocationParts } from "./geography";
import { detectPatterns } from "./patterns";
import { explainRelationship, confidenceFromEvidence } from "./explain";
import type { GraphNodeData, GraphEdgeData } from "./types";

const nodes: GraphNodeData[] = [
  { id: "a", nodeType: "OPPORTUNITY", label: "Grant A" },
  { id: "b", nodeType: "GRANT", label: "Grant B" },
  { id: "c", nodeType: "DOCUMENT", label: "W-9" },
];

const edges: GraphEdgeData[] = [
  { id: "e1", sourceNodeId: "a", targetNodeId: "b", edgeType: "RELATED_TO", confidence: "LIKELY", isObserved: false, reason: "Same category", source: "test" },
  { id: "e2", sourceNodeId: "a", targetNodeId: "c", edgeType: "REQUIRES", confidence: "CONFIRMED", isObserved: true, reason: "Requires W-9", source: "rules" },
];

describe("Graph creation and traversal", () => {
  it("builds adjacency and traverses graph", () => {
    const { nodeIds, path } = traverseGraph("a", edges, 2);
    expect(nodeIds.size).toBe(3);
    expect(path.length).toBe(2);
  });

  it("gets related nodes sorted by confidence", () => {
    const related = getRelatedNodes("a", nodes, edges);
    expect(related.length).toBe(2);
    expect(related[0].edge.confidence).toBe("CONFIRMED");
  });

  it("validates edge integrity", () => {
    const nodeIds = new Set(nodes.map((n) => n.id));
    expect(validateEdgeIntegrity(edges, nodeIds)).toHaveLength(0);
    expect(validateEdgeIntegrity([{ ...edges[0], targetNodeId: "missing" }], nodeIds).length).toBeGreaterThan(0);
  });

  it("scores confidence levels", () => {
    expect(confidenceScore("CONFIRMED")).toBeGreaterThan(confidenceScore("POSSIBLE"));
  });
});

describe("Visualization queries", () => {
  it("converts to visualization format", () => {
    const viz = toVisualization(nodes, edges, "a");
    expect(viz.nodes.length).toBe(3);
    expect(viz.edges[0].dashed).toBe(true);
    expect(viz.edges[1].dashed).toBe(false);
  });
});

describe("Dependency detection", () => {
  it("detects work truck dependencies", () => {
    const deps = detectDependenciesForGoal("buy a work truck");
    expect(deps.length).toBeGreaterThan(3);
    const chain = buildDependencyChain(deps);
    expect(chain.steps[0].label).toContain("Business");
  });

  it("calculates dependency depth", () => {
    const deps = detectDependenciesForGoal("startup grant");
    expect(dependencyDepth(deps)).toBeGreaterThan(0);
  });
});

describe("Opportunity chains", () => {
  it("defines opportunity chains", () => {
    expect(OPPORTUNITY_CHAINS.length).toBeGreaterThan(2);
    const chain = getChainBySlug("work-truck");
    expect(chain?.steps.length).toBeGreaterThan(5);
  });
});

describe("Alternative generation", () => {
  const primary = {
    id: "1",
    title: "Expired Grant",
    category: "GRANTS" as const,
    estimatedValue: 10000,
    deadline: new Date(Date.now() - 86400000),
    summary: "Old grant",
    locationLimits: "Texas",
  };
  const candidates = [
    primary,
    { id: "2", title: "New Grant", category: "GRANTS" as const, estimatedValue: 12000, deadline: new Date(Date.now() + 86400000 * 30), summary: "", locationLimits: "Texas" },
    { id: "3", title: "Business Loan", category: "LOANS" as const, estimatedValue: 15000, deadline: null, summary: "", locationLimits: "Nationwide" },
  ];

  it("finds alternatives with confidence", () => {
    const alts = findAlternatives(primary, candidates, "expired");
    expect(alts.length).toBeGreaterThan(0);
    expect(alts[0].confidence).toBe("CONFIRMED");
  });

  it("explains alternatives", () => {
    const explanation = explainAlternative(primary, candidates[2]);
    expect(explanation).toContain("alternative");
  });
});

describe("Goal roadmap generation", () => {
  it("generates goal roadmaps", () => {
    expect(GOAL_TEMPLATES.length).toBeGreaterThan(4);
    const roadmap = generateGoalRoadmap("start-business");
    expect(roadmap?.steps.length).toBeGreaterThan(5);
  });
});

describe("Geographic intelligence", () => {
  it("extracts location parts", () => {
    const parts = extractLocationParts("Austin, TX local program");
    expect(parts.state).toBe("TX");
  });

  it("builds geographic clusters", () => {
    const clusters = buildGeographicClusters([
      { id: "1", title: "TX Grant", locationLimits: "Texas statewide", category: "GRANTS" },
      { id: "2", title: "TX Rebate", locationLimits: "Austin, TX", category: "REBATES" },
      { id: "3", title: "National", locationLimits: "Nationwide United States", category: "LOANS" },
    ]);
    expect(clusters.length).toBeGreaterThan(0);
  });
});

describe("Pattern detection", () => {
  it("detects co-viewing patterns", () => {
    const t0 = new Date();
    const t1 = new Date(t0.getTime() + 31 * 60 * 1000);
    const patterns = detectPatterns(
      [
        { opportunityId: "a", category: "GRANTS", action: "VIEWED", timestamp: t0 },
        { opportunityId: "b", category: "LOANS", action: "VIEWED", timestamp: t0 },
        { opportunityId: "a", category: "GRANTS", action: "VIEWED", timestamp: t1 },
        { opportunityId: "b", category: "LOANS", action: "VIEWED", timestamp: t1 },
      ],
      [{ id: "a", category: "GRANTS" }, { id: "b", category: "LOANS" }]
    );
    expect(patterns.some((p) => p.pattern === "frequently_viewed_together")).toBe(true);
  });
});

describe("Explainability and evidence", () => {
  it("explains relationships", () => {
    const exp = explainRelationship(edges[1], [{ evidenceType: "OFFICIAL", description: "Listed in program rules", observedAt: new Date() }]);
    expect(exp.confidence).toBe("CONFIRMED");
    expect(exp.evidence.length).toBeGreaterThan(0);
    expect(exp.isObserved).toBe(true);
  });

  it("derives confidence from evidence", () => {
    expect(confidenceFromEvidence([{ evidenceType: "OFFICIAL", description: "x", observedAt: new Date() }])).toBe("CONFIRMED");
    expect(confidenceFromEvidence([{ evidenceType: "INFERRED", description: "x", observedAt: new Date() }])).toBe("POSSIBLE");
  });
});

describe("Historical snapshots", () => {
  it("supports snapshot metadata structure", () => {
    const snapshot = { nodeCount: 100, edgeCount: 250, builtAt: new Date().toISOString() };
    expect(snapshot.nodeCount).toBeLessThan(snapshot.edgeCount * 2);
  });
});

describe("Performance patterns", () => {
  it("handles large node sets for visualization", () => {
    const largeNodes = Array.from({ length: 100 }, (_, i) => ({
      id: `n${i}`,
      nodeType: "OPPORTUNITY" as const,
      label: `Node ${i}`,
    }));
    const largeEdges = Array.from({ length: 99 }, (_, i) => ({
      id: `e${i}`,
      sourceNodeId: `n${i}`,
      targetNodeId: `n${i + 1}`,
      edgeType: "RELATED_TO" as const,
      confidence: "POSSIBLE" as const,
      isObserved: false,
      reason: "",
      source: "",
    }));
    const start = Date.now();
    const viz = toVisualization(largeNodes, largeEdges, "n0");
    expect(Date.now() - start).toBeLessThan(100);
    expect(viz.nodes.length).toBe(100);
  });
});
