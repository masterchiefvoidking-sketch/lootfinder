# Header Audit — Campaign 3

## Implementation

- `src/lib/security/headers.ts` — canonical header definitions
- `next.config.ts` — `headers()` for all routes
- `src/middleware.ts` — `applySecurityHeaders()` on every response

## Headers Applied

| Header | Value | Status |
|--------|-------|--------|
| Content-Security-Policy | default-src 'self'; script-src includes unsafe-inline/eval for Next.js dev | ✓ |
| X-Frame-Options | DENY | ✓ |
| X-Content-Type-Options | nosniff | ✓ |
| Referrer-Policy | strict-origin-when-cross-origin | ✓ |
| Permissions-Policy | camera/mic/geo disabled | ✓ |
| Strict-Transport-Security | max-age=31536000 | ✓ production only |

## Gaps

- CSP allows `unsafe-inline` / `unsafe-eval` for Next.js compatibility — tighten with nonces in Campaign 4
- No `Cross-Origin-Opener-Policy` / `Cross-Origin-Resource-Policy` yet

## Verification

```bash
npm run verify:headers
```
