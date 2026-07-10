import { describe, it, expect } from "vitest";
import {
  CONNECTOR_REGISTRY,
  getConnectorDefinition,
  getConnectorsByCategory,
  SUPPORTED_FILE_TYPES,
} from "./registry";
import {
  validatePermissionGrant,
  grantPermissions,
  revokePermission,
  activePermissions,
  permissionDiff,
} from "./permissions";
import {
  detectDuplicate,
  detectDuplicates,
  detectConflicts,
  buildSyncResult,
  shouldRetry,
  nextRetryDelay,
} from "./sync";
import {
  applyMapping,
  DEFAULT_MAPPING_RULES,
  getRulesForTargetType,
} from "./mapping";
import {
  computeHealthScore,
  healthStatusFromScore,
  buildHealthMetrics,
  isTokenExpired,
  tokenExpiresWithin,
} from "./health";
import {
  detectFileType,
  isSupportedFileType,
  parseCsvContent,
  parseJsonContent,
  processFileImport,
} from "./imports";
import {
  encryptCredential,
  requiresExplicitApproval,
  isWritePermission,
  SECURITY_PRINCIPLES,
} from "./security";

describe("Connector Registry", () => {
  it("defines connectors across all integration categories", () => {
    const categories = new Set(CONNECTOR_REGISTRY.map((c) => c.category));
    expect(categories.has("PRODUCTIVITY")).toBe(true);
    expect(categories.has("EMAIL")).toBe(true);
    expect(categories.has("CLOUD_STORAGE")).toBe(true);
    expect(categories.has("ACCOUNTING")).toBe(true);
    expect(categories.has("BANKING")).toBe(true);
    expect(categories.has("MARKETPLACE")).toBe(true);
    expect(categories.has("GOVERNMENT")).toBe(true);
    expect(categories.has("FILE_IMPORT")).toBe(true);
    expect(CONNECTOR_REGISTRY.length).toBeGreaterThanOrEqual(15);
  });

  it("marks connectors read-only by default for sensitive categories", () => {
    const gmail = getConnectorDefinition("gmail");
    expect(gmail?.isReadOnly).toBe(true);
    const quickbooks = getConnectorDefinition("quickbooks");
    expect(quickbooks?.isReadOnly).toBe(true);
  });

  it("requires explicit approval for write-capable connectors", () => {
    const gcal = getConnectorDefinition("google-calendar");
    expect(gcal?.requiresExplicitApproval).toBe(true);
  });

  it("filters connectors by category", () => {
    const email = getConnectorsByCategory("EMAIL");
    expect(email.length).toBe(2);
    expect(email.every((c) => c.category === "EMAIL")).toBe(true);
  });

  it("supports required file types", () => {
    expect(SUPPORTED_FILE_TYPES).toContain("csv");
    expect(SUPPORTED_FILE_TYPES).toContain("pdf");
    expect(SUPPORTED_FILE_TYPES).toContain("json");
    expect(SUPPORTED_FILE_TYPES).toContain("zip");
  });
});

describe("Permission handling", () => {
  it("blocks write permissions on read-only default", () => {
    const result = validatePermissionGrant("WRITE_FILES", ["WRITE_FILES"], true);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("read-only");
  });

  it("allows read permissions", () => {
    const result = validatePermissionGrant("READ_EMAIL", ["READ_EMAIL"], true);
    expect(result.allowed).toBe(true);
  });

  it("grants and revokes permissions", () => {
    const granted = grantPermissions([], ["READ_EMAIL", "READ_CALENDAR"]);
    expect(activePermissions(granted)).toHaveLength(2);

    const revoked = revokePermission(granted, "READ_EMAIL");
    expect(activePermissions(revoked)).toEqual(["READ_CALENDAR"]);
  });

  it("detects permission diffs", () => {
    const before = grantPermissions([], ["READ_EMAIL"]);
    const after = grantPermissions(before, ["READ_EMAIL", "READ_CALENDAR"]);
    const diff = permissionDiff(before, after);
    expect(diff.granted).toContain("READ_CALENDAR");
    expect(diff.revoked).toHaveLength(0);
  });
});

describe("Sync and duplicate detection", () => {
  const existing = [
    { externalId: "ext-1", recordType: "opportunity", title: "Existing Grant" },
  ];

  it("detects duplicate by external ID", () => {
    expect(
      detectDuplicate(
        { externalId: "ext-1", recordType: "opportunity", title: "Different Title" },
        existing,
      ),
    ).toBe(true);
  });

  it("detects duplicate by title", () => {
    expect(
      detectDuplicate(
        { externalId: "new", recordType: "opportunity", title: "Existing Grant" },
        existing,
      ),
    ).toBe(true);
  });

  it("separates unique and duplicate records", () => {
    const records = [
      { externalId: "ext-1", recordType: "opportunity", title: "Dup", rawData: {} },
      { externalId: "ext-2", recordType: "opportunity", title: "New", rawData: {} },
    ];
    const { unique, duplicates } = detectDuplicates(records, existing);
    expect(unique).toHaveLength(1);
    expect(duplicates).toHaveLength(1);
  });

  it("detects sync conflicts", () => {
    const local = [{ externalId: "1", recordType: "opportunity", title: "A", rawData: { value: 100 } }];
    const remote = [{ externalId: "1", recordType: "opportunity", title: "A", rawData: { value: 200 } }];
    const conflicts = detectConflicts(local, remote);
    expect(conflicts).toHaveLength(1);
  });

  it("builds sync result with latency", () => {
    const result = buildSyncResult(10, 8, 1, 1, 1, 0, Date.now() - 500);
    expect(result.recordsFound).toBe(10);
    expect(result.recordsImported).toBe(8);
    expect(result.latencyMs).toBeGreaterThanOrEqual(500);
  });

  it("retries on transient errors", () => {
    expect(shouldRetry("Request timeout", 1)).toBe(true);
    expect(shouldRetry("Invalid API key", 1)).toBe(false);
    expect(shouldRetry("timeout", 3)).toBe(false);
  });

  it("calculates exponential retry delay", () => {
    expect(nextRetryDelay(0)).toBe(1000);
    expect(nextRetryDelay(2)).toBe(4000);
  });
});

describe("Data mapping", () => {
  it("has default mapping rules for key chains", () => {
    expect(DEFAULT_MAPPING_RULES.length).toBeGreaterThan(5);
    expect(getRulesForTargetType(DEFAULT_MAPPING_RULES, "financial_event").length).toBeGreaterThan(0);
  });

  it("applies field mapping", () => {
    const mapped = applyMapping(
      { email: { subject: "Grant Approved", body: "Congratulations" } },
      [{ sourceField: "email.subject", targetType: "application_confirmation", targetField: "title" }],
    );
    expect(mapped.title).toBe("Grant Approved");
  });

  it("applies transforms", () => {
    const mapped = applyMapping(
      { grant: { title: "SBA LOAN" } },
      [{ sourceField: "grant.title", targetType: "opportunity", targetField: "title", transform: "lowercase" }],
    );
    expect(mapped.title).toBe("sba loan");
  });
});

describe("Health monitoring", () => {
  it("computes health score from metrics", () => {
    const score = computeHealthScore({
      status: "healthy",
      uptimePercent: 100,
      authFailures: 0,
      expiredTokens: 0,
      apiErrors: 0,
      importFailures: 0,
      syncLatencyMs: 200,
      dataFreshnessHours: 1,
    });
    expect(score).toBe(100);
  });

  it("degrades score on failures", () => {
    const score = computeHealthScore({
      status: "healthy",
      uptimePercent: 95,
      authFailures: 2,
      expiredTokens: 1,
      apiErrors: 3,
      importFailures: 2,
      syncLatencyMs: 8000,
      dataFreshnessHours: 48,
    });
    expect(score).toBeLessThan(70);
  });

  it("maps score to status label", () => {
    expect(healthStatusFromScore(95)).toBe("healthy");
    expect(healthStatusFromScore(50)).toBe("unhealthy");
  });

  it("detects expired tokens", () => {
    const past = new Date(Date.now() - 1000);
    const future = new Date(Date.now() + 86400000);
    expect(isTokenExpired(past)).toBe(true);
    expect(isTokenExpired(future)).toBe(false);
    expect(tokenExpiresWithin(future, 48)).toBe(true);
  });

  it("builds complete health metrics", () => {
    const health = buildHealthMetrics({ authFailures: 1, importFailures: 1 });
    expect(health.healthScore).toBeLessThan(100);
    expect(health.status).toBeDefined();
  });
});

describe("File import processing", () => {
  it("detects file types", () => {
    expect(detectFileType("data.csv")).toBe("csv");
    expect(detectFileType("report.xlsx")).toBe("excel");
    expect(detectFileType("data.json")).toBe("json");
  });

  it("validates supported file types", () => {
    expect(isSupportedFileType("csv")).toBe(true);
    expect(isSupportedFileType("exe")).toBe(false);
  });

  it("parses CSV content", () => {
    const rows = parseCsvContent("title,value\nGrant A,1000\nGrant B,2000");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.title).toBe("Grant A");
  });

  it("parses JSON content", () => {
    const rows = parseJsonContent('[{"title":"Grant","id":"g1"}]');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.externalId).toBe("g1");
  });

  it("processes CSV file import end-to-end", () => {
    const rows = processFileImport({
      fileName: "opportunities.csv",
      fileType: "csv",
      content: "title,value\nTest Grant,500",
    });
    expect(rows.length).toBeGreaterThan(0);
  });

  it("rejects unsupported file types", () => {
    expect(() =>
      processFileImport({ fileName: "virus.exe", fileType: "exe", content: "" }),
    ).toThrow("Unsupported file type");
  });
});

describe("Security", () => {
  it("encrypts credentials with fingerprint", () => {
    const { encrypted, fingerprint } = encryptCredential("secret-api-key");
    expect(encrypted).toContain(":");
    expect(fingerprint).toHaveLength(16);
  });

  it("identifies write permissions", () => {
    expect(isWritePermission("WRITE_FILES")).toBe(true);
    expect(isWritePermission("READ_EMAIL")).toBe(false);
  });

  it("requires explicit approval for dangerous actions", () => {
    expect(requiresExplicitApproval("submit_application")).toBe(true);
    expect(requiresExplicitApproval("make_purchase")).toBe(true);
    expect(requiresExplicitApproval("import_data")).toBe(false);
  });

  it("documents security principles", () => {
    expect(SECURITY_PRINCIPLES.length).toBeGreaterThanOrEqual(5);
    expect(SECURITY_PRINCIPLES.some((p) => p.includes("Read-only"))).toBe(true);
    expect(SECURITY_PRINCIPLES.some((p) => p.includes("Revocable"))).toBe(true);
  });
});

describe("Performance — large datasets", () => {
  it("deduplicates 10000 records quickly", () => {
    const existing = Array.from({ length: 5000 }, (_, i) => ({
      externalId: `ext-${i}`,
      recordType: "opportunity",
      title: `Opp ${i}`,
    }));
    const incoming = Array.from({ length: 5000 }, (_, i) => ({
      externalId: `new-${i}`,
      recordType: "opportunity",
      title: `New ${i}`,
      rawData: {},
    }));
    const start = performance.now();
    const { unique } = detectDuplicates(incoming, existing);
    const elapsed = performance.now() - start;
    expect(unique).toHaveLength(5000);
    expect(elapsed).toBeLessThan(1000);
  });
});
