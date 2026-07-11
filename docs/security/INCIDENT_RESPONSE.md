# Incident Response — Campaign 3

## Severity Levels

| Level | Example | Response |
|-------|---------|----------|
| P0 | Cross-tenant data leak | Disable deploy, rotate AUTH_SECRET, force re-auth |
| P1 | Credential stuffing success | Enable WAF rate limits, review audit logs |
| P2 | Dependency CVE critical | Patch and redeploy within SLA |
| P3 | Missing security header | Schedule fix in next release |

## Detection

- `SecurityAuditEvent` table — sign-in failures, denials, sensitive mutations
- Application logs (ensure no PII/secrets)

## Containment

1. Revoke compromised user password (manual DB update until reset flow exists)
2. Rotate `AUTH_SECRET` (invalidates all sessions)
3. Block attacker IP at ingress/WAF

## Eradication

- Patch vulnerability
- Add regression test
- Run full validation suite

## Recovery

- Restore from backup if data corrupted
- Verify ownership isolation tests pass

## Post-Incident

- Update threat model
- Document in security campaign report
- Notify affected users per policy (future GDPR/CCPA process)

## Contacts

- Engineering lead: operator-defined
- No 24/7 on-call in V1 RC — document escalation path before production launch
