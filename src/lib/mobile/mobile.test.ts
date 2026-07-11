import { describe, it, expect } from "vitest";
import { detectFieldCaptureConflict, resolveFieldCaptureConflict } from "./conflict";
import { extractTextFromCapture } from "./ocr";
import { routeScannedCode } from "./qr";
import { countPendingMutations, shouldRetryMutation } from "./offline-queue";
import { searchOfflineCache } from "./search";
import type { FieldCapturePayload, OfflineCacheBundle, OfflineMutation } from "./types";

const basePayload = (overrides: Partial<FieldCapturePayload> = {}): FieldCapturePayload => ({
  captureType: "RECEIPT",
  title: "Supplier receipt",
  notes: "Paid $120",
  ocrText: "",
  localVersion: 1,
  ...overrides,
});

describe("mobile conflict resolution", () => {
  it("detects title conflicts", () => {
    const result = detectFieldCaptureConflict(
      basePayload({ title: "Local title" }),
      basePayload({ title: "Server title" }),
    );
    expect(result.hasConflict).toBe(true);
    expect(result.fields).toContain("title");
  });

  it("merges notes on MERGE resolution", () => {
    const resolved = resolveFieldCaptureConflict(
      basePayload({ notes: "Local note" }),
      basePayload({ notes: "Server note" }),
      "MERGE",
    );
    expect(resolved.notes).toContain("Local note");
    expect(resolved.notes).toContain("Server note");
  });
});

describe("mobile OCR helpers", () => {
  it("extracts amount and rebate label", () => {
    const result = extractTextFromCapture("20% rebate on insulation up to $500");
    expect(result.fields.documentType).toBe("rebate");
    expect(result.fields.amount).toBe("$500");
  });
});

describe("mobile QR routing", () => {
  it("routes URLs", () => {
    expect(routeScannedCode("https://example.com/bid").kind).toBe("url");
  });

  it("routes equipment codes", () => {
    expect(routeScannedCode("EQP-12345").kind).toBe("equipment");
  });
});

describe("offline queue", () => {
  it("counts pending mutations", () => {
    const mutations: OfflineMutation[] = [
      {
        id: "1",
        clientMutationId: "a",
        type: "field_capture",
        payload: {},
        status: "queued",
        attempts: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "2",
        clientMutationId: "b",
        type: "field_capture",
        payload: {},
        status: "conflict",
        attempts: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    expect(countPendingMutations(mutations)).toEqual({ pending: 1, conflict: 1, failed: 0 });
  });

  it("retries failed mutations under max attempts", () => {
    const m: OfflineMutation = {
      id: "1",
      clientMutationId: "a",
      type: "field_capture",
      payload: {},
      status: "failed",
      attempts: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    expect(shouldRetryMutation(m)).toBe(true);
  });
});

describe("offline search", () => {
  it("searches cached opportunities", () => {
    const cache: OfflineCacheBundle = {
      version: "1",
      opportunities: [{ id: "o1", title: "Roof grant", category: "GRANTS", estimatedValue: 1000, deadline: null, cachedAt: "" }],
      projects: [],
      timeline: [],
      recentCaptures: [],
      cachedAt: "",
    };
    const results = searchOfflineCache("roof", cache);
    expect(results[0]?.type).toBe("opportunity");
  });
});
