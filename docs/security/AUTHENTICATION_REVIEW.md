# Authentication Review — Campaign 3

## Configuration

| Setting | Value | Assessment |
|---------|-------|------------|
| Strategy | JWT | Documented — no server revocation |
| maxAge | 7 days | Acceptable for V1 RC |
| Provider | Credentials only | No OAuth attack surface |
| Password hash | bcrypt | ✓ |
| Seed user | Dev only via `SEED_USER_PASSWORD` | Must override in shared envs |

## Campaign 3 Improvements

1. **Sign-in rate limiting** — 10 attempts / 15 min per email
2. **Open redirect fix** — `sanitizeCallbackUrl()` on sign-in
3. **Failed login audit** — existing + rate-limit event

## Development Bypasses

- `setTestAuthPrincipal()` — test-only, never in production paths
- E2E uses `AUTH_SECRET=test-secret-for-e2e` — CI only

## Remaining Debt

- No MFA
- No password reset flow
- No password complexity policy beyond non-empty
- JWT revocation not implemented
- `trustHost: true` — configure allowed hosts at ingress
