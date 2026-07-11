const SAFE_RELATIVE = /^\/(?!\/)/;

/** Allow same-origin relative paths only — blocks open redirects. */
export function sanitizeCallbackUrl(raw: string | null | undefined, fallback = "/"): string {
  const value = (raw ?? "").trim();
  if (!value) return fallback;
  if (SAFE_RELATIVE.test(value) && !value.includes("\\")) return value;
  return fallback;
}

const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:"]);

/** Validate user-supplied link URLs for attachments and captures. */
export function assertSafeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("URL is required");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Invalid URL");
  }
  if (!ALLOWED_LINK_PROTOCOLS.has(parsed.protocol)) {
    throw new Error("Only http and https URLs are allowed");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs with credentials are not allowed");
  }
  return parsed.toString();
}
