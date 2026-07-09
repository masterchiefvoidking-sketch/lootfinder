import { describe, it, expect } from "vitest";
import { normalizeTitle, normalizeUrl, findDuplicate } from "@/lib/sources/dedup";

describe("normalizeTitle", () => {
  it("lowercases and strips punctuation", () => {
    expect(normalizeTitle("SBA Microloan — Up to $50K!")).toBe("sba microloan up to 50k");
  });
});

describe("normalizeUrl", () => {
  it("normalizes URLs consistently", () => {
    expect(normalizeUrl("https://Example.COM/path/")).toBe("https://example.com/path");
    expect(normalizeUrl("https://example.com/path#section")).toBe("https://example.com/path");
  });

  it("handles empty URLs", () => {
    expect(normalizeUrl(null)).toBe("");
    expect(normalizeUrl("")).toBe("");
  });
});

describe("findDuplicate", () => {
  const existing = [
    { id: "1", title: "SBA Microloan Program", sourceUrl: "https://sba.gov/loan", estimatedValue: 50000, deadline: new Date("2026-12-31"), sourceId: "src1" },
    { id: "2", title: "EV Tax Credit", sourceUrl: "https://irs.gov/ev", estimatedValue: 1000, deadline: null, sourceId: null },
  ];

  it("detects exact URL match", () => {
    const match = findDuplicate(
      { title: "Different Title", sourceUrl: "https://sba.gov/loan/" },
      existing
    );
    expect(match?.confidence).toBe("high");
    expect(match?.reason).toContain("URL");
  });

  it("detects normalized title match", () => {
    const match = findDuplicate(
      { title: "SBA Microloan Program!", sourceUrl: null },
      existing
    );
    expect(match?.confidence).toBe("medium");
  });

  it("returns null when no duplicate", () => {
    const match = findDuplicate(
      { title: "Completely Unique Opportunity", sourceUrl: "https://unique.com" },
      existing
    );
    expect(match).toBeNull();
  });

  it("detects same title and source", () => {
    const match = findDuplicate(
      { title: "SBA Microloan Program", sourceUrl: null, sourceId: "src1" },
      existing
    );
    expect(match?.confidence).toBe("high");
  });
});
