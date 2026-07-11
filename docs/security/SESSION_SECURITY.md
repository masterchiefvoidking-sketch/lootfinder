# Session Security — Campaign 3

## Cookie Flags (Auth.js defaults)

| Flag | Expected | Notes |
|------|----------|-------|
| HttpOnly | ✓ | Session cookie not accessible to JS |
| Secure | ✓ in production | Requires HTTPS |
| SameSite | Lax (default) | CSRF mitigation |

## JWT Contents

- `id`, `role`, `email`, `name`
- Signed with `AUTH_SECRET`

## Expiration

- 7-day max age (`auth.config.ts`)
- No sliding refresh — full period from issuance

## Rotation

- New JWT on each sign-in
- No automatic rotation during session

## Revocation

**Not implemented.** Compromised tokens valid until expiry. Mitigation: shorten TTL, add denylist, or adopt database sessions.

## Replay Resistance

- HTTPS required in production (HSTS)
- SameSite cookie attribute

## Truthful Limitations

Documented for production operators:
1. No server-side session invalidation on password change
2. No device/session management UI
3. No concurrent session limits
