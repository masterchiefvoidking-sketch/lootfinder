import { describe, it, expect } from "vitest";
import { FOCUS_RING } from "./a11y";

describe("accessibility helpers", () => {
  it("defines focus ring utility class", () => {
    expect(FOCUS_RING).toContain("focus-visible:ring-2");
  });
});
