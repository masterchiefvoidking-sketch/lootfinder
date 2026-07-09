import type { EffortLevel } from "@/generated/prisma/client";

export interface EaseEstimate {
  score: number;
  description: string;
  factors: string[];
}

const EFFORT_MAP: Record<EffortLevel, EaseEstimate> = {
  MINIMAL: { score: 10, description: "~1 click or 5 minutes", factors: ["1 click", "5 minutes"] },
  LOW: { score: 8, description: "~15 minutes", factors: ["15 minutes"] },
  MEDIUM: { score: 5, description: "~1 hour, some paperwork", factors: ["1 hour", "paperwork required"] },
  HIGH: { score: 3, description: "Documents and phone calls likely", factors: ["paperwork required", "documents required", "phone call required"] },
  EXTREME: { score: 1, description: "Heavy paperwork, meetings, or inspections", factors: ["documents required", "inspection/meeting required", "paperwork required"] },
};

export function estimateEase(
  effortLevel: EffortLevel,
  paperworkBurden: number,
  category: string
): EaseEstimate {
  const base = EFFORT_MAP[effortLevel];
  const factors = [...base.factors];
  let score = base.score;

  if (paperworkBurden >= 8) {
    score = Math.max(1, score - 2);
    if (!factors.includes("paperwork required")) factors.push("paperwork required");
  }

  if (category === "AUCTIONS" || category === "MARKETPLACE_DEALS") {
    factors.push("inspection/meeting required");
    score = Math.max(1, score - 1);
  }

  const description =
    factors.length <= 2
      ? base.description
      : factors.slice(0, 3).join(", ");

  return { score: Math.max(1, Math.min(10, score)), description, factors };
}
