export function normalizeSourceUrl(url: string): string {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return url.toLowerCase().trim();
  }
}

export function normalizeSourceName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function findDuplicateSource(
  candidates: { id: string; name: string; url: string | null }[],
  input: { name: string; url?: string | null }
): { id: string; reason: string } | null {
  const normName = normalizeSourceName(input.name);

  for (const c of candidates) {
    if (normalizeSourceName(c.name) === normName) {
      return { id: c.id, reason: "Exact name match" };
    }
  }

  if (input.url) {
    const normUrl = normalizeSourceUrl(input.url);
    for (const c of candidates) {
      if (c.url && normalizeSourceUrl(c.url) === normUrl) {
        return { id: c.id, reason: "URL match" };
      }
    }
  }

  for (const c of candidates) {
    const cName = normalizeSourceName(c.name);
    if (cName.includes(normName) || normName.includes(cName)) {
      if (Math.abs(cName.length - normName.length) < 5) {
        return { id: c.id, reason: "Similar name" };
      }
    }
  }

  return null;
}
