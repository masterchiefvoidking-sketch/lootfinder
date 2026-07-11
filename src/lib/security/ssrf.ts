const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "metadata.google.internal",
]);

/** Returns true when a URL must be rejected for outbound fetch (future connectors). */
export function isBlockedOutboundUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (!["http:", "https:"].includes(url.protocol)) return true;
    if (url.protocol === "file:") return true;
    const host = url.hostname.toLowerCase();
    if (BLOCKED_HOSTNAMES.has(host)) return true;
    if (host.endsWith(".local") || host.endsWith(".internal")) return true;
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
      return true;
    }
    if (host === "169.254.169.254") return true;
    return false;
  } catch {
    return true;
  }
}

export function assertSafeOutboundUrl(raw: string): void {
  if (isBlockedOutboundUrl(raw)) {
    throw new Error("URL target is not allowed");
  }
}
