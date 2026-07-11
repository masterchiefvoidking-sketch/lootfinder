import { describe, it, expect } from "vitest";
import { sanitizeCallbackUrl, assertSafeHttpUrl } from "./safe-url";
import { isBlockedOutboundUrl } from "./ssrf";
import { checkRateLimit, resetRateLimit } from "./rate-limit";

describe("safe-url", () => {
  it("allows relative paths", () => {
    expect(sanitizeCallbackUrl("/dashboard")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/opportunities/abc")).toBe("/opportunities/abc");
  });

  it("blocks open redirects", () => {
    expect(sanitizeCallbackUrl("https://evil.com")).toBe("/");
    expect(sanitizeCallbackUrl("//evil.com")).toBe("/");
    expect(sanitizeCallbackUrl("javascript:alert(1)")).toBe("/");
  });

  it("allows http(s) link attachments", () => {
    expect(assertSafeHttpUrl("https://example.com/doc.pdf")).toContain("example.com");
  });

  it("rejects dangerous link protocols", () => {
    expect(() => assertSafeHttpUrl("javascript:alert(1)")).toThrow();
    expect(() => assertSafeHttpUrl("file:///etc/passwd")).toThrow();
  });
});

describe("ssrf", () => {
  it("blocks localhost and private ranges", () => {
    expect(isBlockedOutboundUrl("http://localhost/admin")).toBe(true);
    expect(isBlockedOutboundUrl("http://127.0.0.1/")).toBe(true);
    expect(isBlockedOutboundUrl("http://192.168.1.1/")).toBe(true);
    expect(isBlockedOutboundUrl("http://169.254.169.254/")).toBe(true);
  });

  it("allows public https", () => {
    expect(isBlockedOutboundUrl("https://example.com/")).toBe(false);
  });
});

describe("rate-limit", () => {
  it("blocks after max attempts", () => {
    const key = `test-${Date.now()}`;
    resetRateLimit(key);
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(key, 10, 60_000).allowed).toBe(true);
    }
    expect(checkRateLimit(key, 10, 60_000).allowed).toBe(false);
  });
});
