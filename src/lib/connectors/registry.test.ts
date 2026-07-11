import { describe, it, expect } from "vitest";
import {
  listConnectorDefinitions,
  getConnectorDefinition,
  assertConnectorExecutionAllowed,
  ConnectorComplianceError,
  validateAllDefinitions,
} from "./catalog";
import { legacyCollectionMethodToCanonical } from "./catalog/collection-methods";
import { listParsers, getParser } from "./parsers/registry";

describe("canonical connector registry", () => {
  it("has unique keys", () => {
    const keys = listConnectorDefinitions().map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("validates all definitions", () => {
    expect(validateAllDefinitions().length).toBe(0);
  });

  it("resolves legacy registry ids", () => {
    expect(getConnectorDefinition("file-import-csv")?.key).toBe("manual.opportunity.csv");
    expect(getConnectorDefinition("grants-gov")?.key).toBe("grants-gov.opportunities.api");
  });

  it("blocks prohibited scraper", () => {
    const def = getConnectorDefinition("blocked.web.scraper");
    expect(def?.status).toBe("BLOCKED");
    expect(() =>
      assertConnectorExecutionAllowed({
        connectorDefinition: def!,
        executionType: "MANUAL_SYNC",
        collectionMethod: "PROHIBITED",
        actor: { userId: "u1" },
      }),
    ).toThrow(ConnectorComplianceError);
  });

  it("blocks scheduled sync on manual-only", () => {
    const def = getConnectorDefinition("manual.opportunity.form");
    expect(() =>
      assertConnectorExecutionAllowed({
        connectorDefinition: def!,
        executionType: "SCHEDULED_SYNC",
        collectionMethod: "MANUAL_FORM",
        actor: { userId: "u1" },
      }),
    ).toThrow(ConnectorComplianceError);
  });

  it("maps legacy collection methods", () => {
    expect(legacyCollectionMethodToCanonical("SCRAPING")).toBe("PROHIBITED");
    expect(legacyCollectionMethodToCanonical("CSV_DOWNLOAD")).toBe("USER_UPLOAD");
  });

  it("registers parsers for active connectors", () => {
    const csv = getConnectorDefinition("manual.opportunity.csv");
    expect(getParser(csv?.parserKey ?? "")).toBeDefined();
    expect(listParsers().length).toBeGreaterThan(5);
  });

  it("labels mock connectors", () => {
    const mock = getConnectorDefinition("google.calendar.events");
    expect(mock?.status).toBe("MOCK");
  });
});

describe("connector registry performance", () => {
  it("loads registry quickly", () => {
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      getConnectorDefinition("manual.opportunity.csv");
    }
    expect(performance.now() - start).toBeLessThan(500);
  });
});
