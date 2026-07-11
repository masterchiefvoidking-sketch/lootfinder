import { describe, it, expect } from "vitest";
import { clampLimit, clampPageSize, PERF_LIMITS } from "./limits";
import { sliceCursorPage } from "./pagination";
import { timeAsync } from "./timing";

describe("performance utilities", () => {
  it("clamps limits to max bounds", () => {
    expect(clampLimit(999, 50, 100)).toBe(100);
    expect(clampLimit(0, 50, 100)).toBe(1);
    expect(clampLimit(undefined, 50, 100)).toBe(50);
  });

  it("clamps page size for opportunities", () => {
    expect(clampPageSize(200)).toBe(PERF_LIMITS.opportunities.max);
    expect(clampPageSize(24)).toBe(24);
  });

  it("slices cursor pages", () => {
    const rows = Array.from({ length: 6 }, (_, i) => ({ id: `e${i}` }));
    const page = sliceCursorPage(rows, 5);
    expect(page.items).toHaveLength(5);
    expect(page.hasMore).toBe(true);
    expect(page.nextCursor).toBe("e4");
  });

  it("times async operations", async () => {
    const { result, durationMs } = await timeAsync(async () => 42);
    expect(result).toBe(42);
    expect(durationMs).toBeGreaterThanOrEqual(0);
  });
});
