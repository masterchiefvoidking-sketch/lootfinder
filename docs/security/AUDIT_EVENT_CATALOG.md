# Audit Event Catalog — Phase 1.5

Canonical service: `src/lib/auth/audit.ts`

## API

```ts
recordSecurityEvent({
  actorUserId,
  action,
  targetType,
  targetId,
  outcome,      // SUCCESS | DENIED | FAILED
  reasonCode,   // e.g. OWNERSHIP_MISMATCH
  category,     // authentication | authorization | export | delete | ...
  metadata,     // allowlisted keys only
});
```

`recordSecurityEventRequired` — used for high-risk mutations; **mutation fails if audit write fails**.

## Outcomes

| Outcome | Meaning |
|---------|---------|
| `SUCCESS` | Action completed |
| `DENIED` | Authorization rejected |
| `FAILED` | Operation error |

## Categories implemented

| Category | Example actions |
|----------|-----------------|
| `authentication` | `auth.sign_in`, `auth.sign_in_failed` |
| `authorization` | `*.access` denials via `auditDeniedAccess` |
| `export` | `wealth.export`, `funding.project.export`, `learning.export`, `discovery.search_history.export`, vault bundle export |
| `delete` | `profile.delete`, `automation.rule.delete`, `discovery.saved_search.delete` |
| `connector` | `connector.connect` |
| `credential` | `connector.revoke` |
| `financial` | `income.confirm` |
| `approval` | `import_draft.approve` |
| `application` | vault approval mutations (via actions) |
| `document` | vault document access denials |
| `automation` | automation rule delete |

## Denial reason codes

- `AUTH_REQUIRED`
- `OWNERSHIP_MISMATCH`
- `PROFILE_NOT_OWNED`
- `RESOURCE_UNAVAILABLE`
- `ACTION_NOT_ALLOWED`
- `AUDIT_WRITE_FAILED`

## Metadata policy

**Never stored:** passwords, tokens, secrets, raw credentials, document contents, bank details.

**Allowlisted keys:** `reasonCode`, `category`, `format`, `count`, `method`, `status`, `jobName`, `email`, `registryId`, `opportunityId`, `includeHistory`.

## Audit failure policy

| Operation type | Policy |
|----------------|--------|
| High-risk mutation (delete, export, credential, financial confirm) | `recordSecurityEventRequired` — mutation fails if audit fails |
| Authorization denial | Best-effort audit; denial still thrown if audit fails |
| Non-critical reads | No audit required |
