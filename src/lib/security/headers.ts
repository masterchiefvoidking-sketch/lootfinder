/** Security headers applied to all HTML responses. */
export const SECURITY_HEADERS: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
};

/** HSTS — enable only behind HTTPS in production. */
export function hstsHeader(maxAgeSeconds = 31536000): Record<string, string> {
  return {
    "Strict-Transport-Security": `max-age=${maxAgeSeconds}; includeSubDomains`,
  };
}

export function applySecurityHeaders(response: Response, isProduction: boolean): Response {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  if (isProduction) {
    for (const [key, value] of Object.entries(hstsHeader())) {
      response.headers.set(key, value);
    }
  }
  return response;
}
