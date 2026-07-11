# Penetration Test Report — Campaign 3

## Methodology

Automated integration tests (`src/lib/security/`), E2E security spec, and static verification scripts.

## Results Summary

| Test | Result |
|------|--------|
| Cross-user opportunity access | **BLOCKED** |
| Cross-user connector access | **BLOCKED** |
| Cross-user notification access | **BLOCKED** |
| Cross-user timeline access | **BLOCKED** |
| Cross-user financial export | **BLOCKED** |
| Cross-user goal delete (IDOR) | **BLOCKED** (Campaign 3) |
| Global resetLearning | **FIXED** — now user-scoped |
| Non-admin source review approve | **BLOCKED** (Campaign 3) |
| Open redirect via callbackUrl | **BLOCKED** (Campaign 3) |
| javascript: link attachment | **BLOCKED** (Campaign 3) |
| Sign-in brute force (>10/15min) | **RATE LIMITED** (Campaign 3) |
| SSRF via URL fetch | **N/A** — no outbound fetch |
| Stored XSS in timeline | **LOW RISK** — React escaping; no raw HTML render |
| CSRF on server actions | **MITIGATED** — Next.js Origin verification |
| SQL injection via Prisma | **LOW RISK** — parameterized queries |
| Session fixation | **LOW RISK** — Auth.js issues new session on login |
| Clickjacking | **MITIGATED** — X-Frame-Options DENY + CSP frame-ancestors |

## IDOR Attempts

All tested cross-user resource IDs return `AuthorizationError` or safe empty responses.

## Privilege Escalation

- USER role cannot call `approveSourceReviewAction` — `requireRole("ADMIN")` returns 403
- JWT role tampering would fail signature verification

## File Upload Abuse

- Oversized import rejected at action layer
- No binary upload path in production vault flow

## Remaining Attack Surface

- JWT revocation not implemented
- In-memory rate limit not shared across instances
- ~70% of server actions use partial Zod validation (documented debt)
