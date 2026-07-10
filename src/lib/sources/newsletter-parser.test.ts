import { describe, it, expect } from "vitest";
import { extractFromNewsletter } from "@/lib/sources/newsletter-parser";

describe("extractFromNewsletter", () => {
  it("extracts opportunities from newsletter blocks", () => {
    const text = `
Weekly Deals Digest

SBA Microloan Program
Low-interest loans up to $50,000 for small businesses.
Apply at https://www.sba.gov/microloans
Deadline: December 31, 2026

Free Energy Audit
Local utility offers free home energy audits worth $200.
https://utility.example.com/audit
`;
    const results = extractFromNewsletter(text);
    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.some((r) => r.title.toLowerCase().includes("sba"))).toBe(true);
    expect(results.some((r) => r.category === "LOANS" || r.category === "BUSINESS_FUNDING")).toBe(true);
  });

  it("extracts URLs and values", () => {
    const text = `
HOT DEAL: Tool Rebate
Get $75 back on qualifying DeWalt purchases.
https://dewalt.com/rebate
`;
    const results = extractFromNewsletter(text);
    expect(results.length).toBeGreaterThanOrEqual(1);
    const deal = results.find((r) => r.title.toLowerCase().includes("tool"));
    expect(deal?.sourceUrl).toContain("dewalt.com");
    expect(deal?.estimatedValue).toBeGreaterThanOrEqual(75);
  });

  it("detects grant category", () => {
    const text = `
New Grant Opportunity
Federal grant for veteran-owned businesses up to $25,000.
`;
    const results = extractFromNewsletter(text);
    expect(results[0]?.category).toBe("GRANTS");
  });

  it("returns empty for blank input", () => {
    expect(extractFromNewsletter("")).toEqual([]);
    expect(extractFromNewsletter("   ")).toEqual([]);
  });
});
