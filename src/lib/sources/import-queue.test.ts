import { describe, it, expect } from "vitest";

const VALID_TRANSITIONS: Record<string, string[]> = {
  IMPORTED: ["NEEDS_REVIEW", "REJECTED", "SCAM_BAD_SOURCE"],
  NEEDS_REVIEW: ["APPROVED", "REJECTED", "DUPLICATE", "SCAM_BAD_SOURCE"],
  APPROVED: [],
  REJECTED: [],
  DUPLICATE: ["NEEDS_REVIEW", "REJECTED"],
  SCAM_BAD_SOURCE: [],
};

function canTransition(from: string, to: string): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

describe("import queue status transitions", () => {
  it("allows imported to needs review", () => {
    expect(canTransition("IMPORTED", "NEEDS_REVIEW")).toBe(true);
  });

  it("allows needs review to approved", () => {
    expect(canTransition("NEEDS_REVIEW", "APPROVED")).toBe(true);
  });

  it("allows needs review to rejected", () => {
    expect(canTransition("NEEDS_REVIEW", "REJECTED")).toBe(true);
  });

  it("allows marking as duplicate", () => {
    expect(canTransition("NEEDS_REVIEW", "DUPLICATE")).toBe(true);
  });

  it("allows marking as scam", () => {
    expect(canTransition("NEEDS_REVIEW", "SCAM_BAD_SOURCE")).toBe(true);
  });

  it("does not allow approved to rejected", () => {
    expect(canTransition("APPROVED", "REJECTED")).toBe(false);
  });

  it("allows duplicate back to review for override", () => {
    expect(canTransition("DUPLICATE", "NEEDS_REVIEW")).toBe(true);
  });
});
