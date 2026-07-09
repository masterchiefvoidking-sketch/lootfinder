import { describe, it, expect } from "vitest";
import { validateSourceInput, validateImportMethodAllowed } from "@/lib/sources/validation";
import { isCollectionMethodAllowed } from "@/lib/sources/connectors/registry";

describe("validateSourceInput", () => {
  it("accepts valid manual source", () => {
    const result = validateSourceInput({
      name: "My Local Grants Portal",
      collectionMethod: "MANUAL_IMPORT",
      url: "https://grants.example.gov",
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects scraping collection method", () => {
    const result = validateSourceInput({
      name: "Scraper",
      collectionMethod: "SCRAPING",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Scraping"))).toBe(true);
  });

  it("rejects invalid URL", () => {
    const result = validateSourceInput({
      name: "Bad URL Source",
      collectionMethod: "MANUAL_IMPORT",
      url: "not-a-url",
    });
    expect(result.valid).toBe(false);
  });

  it("warns when URL missing for API method", () => {
    const result = validateSourceInput({
      name: "API Source",
      collectionMethod: "OFFICIAL_API",
    });
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});

describe("blocked unsafe source methods", () => {
  it("blocks SCRAPING via registry", () => {
    expect(isCollectionMethodAllowed("SCRAPING")).toBe(false);
  });

  it("allows legal methods", () => {
    expect(isCollectionMethodAllowed("MANUAL_IMPORT")).toBe(true);
    expect(isCollectionMethodAllowed("CSV_DOWNLOAD")).toBe(true);
    expect(isCollectionMethodAllowed("EMAIL_NEWSLETTER")).toBe(true);
    expect(isCollectionMethodAllowed("SAVED_SEARCH_URL")).toBe(true);
  });

  it("validateImportMethodAllowed blocks scraping", () => {
    expect(validateImportMethodAllowed("SCRAPING")).toBe(false);
    expect(validateImportMethodAllowed("BROWSER_PASTE")).toBe(true);
  });
});
