import { mapCategoryInput } from "@/lib/sources/validation";
import type { OpportunityCategory } from "@/generated/prisma/client";

export interface ExtractedOpportunity {
  title: string;
  category: OpportunityCategory;
  summary: string;
  sourceUrl: string | null;
  estimatedValue: number;
  deadline: string | null;
  eligibility: string;
  confidence: "high" | "medium" | "low";
}

const URL_REGEX = /https?:\/\/[^\s<>"')\]]+/gi;
const MONEY_REGEX = /\$[\d,]+(?:\.\d{2})?|\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s*dollars?/gi;
const DATE_REGEX = /\b(?:deadline|due|expires?|by|before)\s*:?\s*(\w+\s+\d{1,2},?\s*\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/gi;

const CATEGORY_KEYWORDS: [RegExp, OpportunityCategory][] = [
  [/\bgrant\b/i, "GRANTS"],
  [/\bloan\b/i, "LOANS"],
  [/\brebate\b/i, "REBATES"],
  [/\bfree\b|\bgiveaway\b/i, "FREEBIES"],
  [/\bauction\b/i, "AUCTIONS"],
  [/\bliquidat/i, "LIQUIDATION"],
  [/\btax\s*credit\b/i, "TAX_CREDITS"],
  [/\bdiscount\b|\b\d+%\s*off\b/i, "DISCOUNTS"],
  [/\butility\b.*\bincentive\b/i, "REBATES"],
  [/\bsurplus\b/i, "AUCTIONS"],
  [/\bSBA\b/i, "BUSINESS_FUNDING"],
];

function detectCategory(text: string): OpportunityCategory {
  for (const [pattern, category] of CATEGORY_KEYWORDS) {
    if (pattern.test(text)) return category;
  }
  return "FREEBIES";
}

function extractValue(text: string): number {
  const matches = text.match(MONEY_REGEX);
  if (!matches) return 0;
  const values = matches.map((m) => parseFloat(m.replace(/[$,a-z\s]/gi, "")));
  return Math.max(...values.filter((v) => !isNaN(v)), 0);
}

function extractDeadline(text: string): string | null {
  const match = DATE_REGEX.exec(text);
  DATE_REGEX.lastIndex = 0;
  return match?.[1]?.trim() ?? null;
}

function isLikelyHeading(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 5 || trimmed.length > 120) return false;
  if (trimmed.startsWith("http")) return false;
  if (/^(hi|hello|dear|unsubscribe|view in browser)/i.test(trimmed)) return false;
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 8) return true;
  if (/^[•\-\*✓✔▸]/.test(trimmed)) return true;
  if (/^(grant|rebate|deal|offer|program|auction|freebie|discount)/i.test(trimmed)) return true;
  return /^[A-Z]/.test(trimmed) && !trimmed.endsWith(".");
}

export function extractFromNewsletter(text: string): ExtractedOpportunity[] {
  if (!text.trim()) return [];

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const blocks: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (isLikelyHeading(line) && current.length > 0) {
      blocks.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) blocks.push(current);

  const opportunities: ExtractedOpportunity[] = [];

  for (const block of blocks) {
    const blockText = block.join("\n");
    const titleLine = block.find((l) => isLikelyHeading(l)) ?? block[0];
    if (!titleLine || titleLine.length < 5) continue;

    const urls = blockText.match(URL_REGEX) ?? [];
    const category = detectCategory(blockText);
    const value = extractValue(blockText);
    const deadline = extractDeadline(blockText);

    const summary = block
      .filter((l) => l !== titleLine)
      .join(" ")
      .slice(0, 300) || titleLine;

    opportunities.push({
      title: titleLine.replace(/^[•\-\*✓✔▸]\s*/, "").slice(0, 200),
      category,
      summary,
      sourceUrl: urls[0] ?? null,
      estimatedValue: value,
      deadline,
      eligibility: "",
      confidence: urls.length > 0 ? "medium" : "low",
    });
  }

  if (opportunities.length === 0 && text.trim().length > 20) {
    const urls = text.match(URL_REGEX) ?? [];
    opportunities.push({
      title: lines[0]?.slice(0, 100) ?? "Newsletter opportunity",
      category: detectCategory(text),
      summary: text.slice(0, 300),
      sourceUrl: urls[0] ?? null,
      estimatedValue: extractValue(text),
      deadline: extractDeadline(text),
      eligibility: "",
      confidence: "low",
    });
  }

  return opportunities;
}

export function parseCategoryFromNewsletter(value: string): OpportunityCategory {
  return mapCategoryInput(value) ?? detectCategory(value);
}
