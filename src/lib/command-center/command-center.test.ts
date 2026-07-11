import { describe, it, expect } from "vitest";
import { buildWhereClause } from "@/lib/services/command-center";
import { parseFiltersFromSearchParams, filtersToQueryString, PRESET_FILTERS } from "@/lib/command-center/filters";
import { generateDefaultChecklist, checklistProgress } from "@/lib/command-center/checklist";
import { offsetDueDate } from "@/lib/services/reminders";
import { PIPELINE_STAGES, PIPELINE_LABELS } from "@/lib/command-center/constants";

describe("pipeline stages", () => {
  it("defines full pipeline flow", () => {
    expect(PIPELINE_STAGES).toEqual([
      "NEW",
      "REVIEWED",
      "INTERESTED",
      "RESEARCHING",
      "APPLYING",
      "WAITING",
      "WON",
      "LOST",
      "ARCHIVED",
    ]);
    expect(PIPELINE_LABELS.WON).toBe("Won");
  });
});

const TEST_USER_ID = "test-user";

describe("buildWhereClause", () => {
  it("filters by keyword", () => {
    const where = buildWhereClause({ q: "grant" }, TEST_USER_ID);
    expect(where.AND).toBeDefined();
  });

  it("filters legendary loot", () => {
    const where = buildWhereClause({ legendaryOnly: true }, TEST_USER_ID);
    expect(JSON.stringify(where)).toContain("90");
  });

  it("filters by status list", () => {
    const where = buildWhereClause({ statuses: ["APPLYING", "WAITING"] }, TEST_USER_ID);
    expect(JSON.stringify(where)).toContain("APPLYING");
  });

  it("filters new today", () => {
    const where = buildWhereClause({ newToday: true }, TEST_USER_ID);
    expect(where.AND).toBeDefined();
  });

  it("filters min value", () => {
    const where = buildWhereClause({ minValue: 1000 }, TEST_USER_ID);
    expect(JSON.stringify(where)).toContain("1000");
  });
});

describe("search filters", () => {
  it("parses search params", () => {
    const filters = parseFiltersFromSearchParams({ q: "sba", legendaryOnly: "true" });
    expect(filters.q).toBe("sba");
    expect(filters.legendaryOnly).toBe(true);
  });

  it("serializes filters to query string", () => {
    const qs = filtersToQueryString({ q: "test", minValue: 500 });
    expect(qs).toContain("q=test");
    expect(qs).toContain("minValue=500");
  });

  it("has preset filters", () => {
    expect(PRESET_FILTERS.length).toBeGreaterThanOrEqual(10);
    expect(PRESET_FILTERS.find((p) => p.id === "legendary")).toBeDefined();
  });
});

describe("checklist", () => {
  it("generates default mission checklist", () => {
    const items = generateDefaultChecklist();
    expect(items).toHaveLength(8);
    expect(items[0]?.title).toBe("Read requirements");
    expect(items[7]?.title).toBe("Schedule follow-up");
  });

  it("calculates progress", () => {
    const progress = checklistProgress([
      { isCompleted: true },
      { isCompleted: false },
      { isCompleted: true },
    ]);
    expect(progress.completed).toBe(2);
    expect(progress.total).toBe(3);
    expect(progress.percent).toBe(67);
  });
});

describe("reminders", () => {
  it("offsets due date correctly", () => {
    const due = offsetDueDate(7);
    const diff = due.getTime() - Date.now();
    expect(diff).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
    expect(due.getHours()).toBe(9);
  });
});
