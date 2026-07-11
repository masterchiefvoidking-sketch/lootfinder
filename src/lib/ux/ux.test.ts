import { describe, it, expect } from "vitest";
import { DESIGN_TOKENS } from "./tokens";
import { STATUS_LABELS, formatStatusLabel } from "./status";
import { SHORTCUTS, matchesShortcut, isTypingTarget } from "./keyboard";
import { searchPages, APP_PAGES } from "./pages";
import { slugifyLabel } from "./a11y";

describe("UX utilities", () => {
  it("exposes design token version", () => {
    expect(DESIGN_TOKENS.version).toBe("ux-v1");
    expect(DESIGN_TOKENS.radius.md).toBeTruthy();
  });

  it("standardizes status labels", () => {
    expect(STATUS_LABELS.success).toBe("Success");
    expect(formatStatusLabel("pending")).toBe("Pending");
    expect(formatStatusLabel("CUSTOM_STATUS")).toBe("CUSTOM STATUS");
  });

  it("matches keyboard shortcuts", () => {
    const event = {
      key: "k",
      metaKey: true,
      ctrlKey: false,
      shiftKey: false,
    } as KeyboardEvent;
    expect(matchesShortcut(event, SHORTCUTS.commandPalette)).toBe(true);
  });

  it("detects typing targets", () => {
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "DIV" } as unknown as EventTarget)).toBe(false);
    expect(
      isTypingTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget),
    ).toBe(true);
  });

  it("searches app pages", () => {
    expect(APP_PAGES.length).toBeGreaterThan(10);
    const results = searchPages("discover");
    expect(results.some((p) => p.href === "/discover")).toBe(true);
  });

  it("slugifies labels for ids", () => {
    expect(slugifyLabel("Saved Searches")).toBe("saved-searches");
  });
});
