# Bug Triage Template

## Issue

**Title:**  
**Reported:** YYYY-MM-DD  
**Reporter:**  
**Environment:** desktop / mobile / offline  

---

## Classification

| Field | Value |
|-------|-------|
| **Severity** | critical / high / medium / low |
| **Frequency** | always / often / sometimes / once |
| **User impact** | blocks work / degrades trust / cosmetic |
| **Area** | sync / mobile / ai / finance / auth / connectors / ux / other |

---

## Reproduction

1. 
2. 
3. 

**Expected:**  
**Actual:**  

---

## Root cause

_Technical analysis after investigation._

---

## Proposed fix

_Scope must be minimal — bug fix or evidence-backed usability only._

---

## Verification after fix

- [ ] Unit test added/updated
- [ ] Integration test if applicable
- [ ] Manual repro verified fixed
- [ ] `validate:campaign-7` passes
- [ ] No regression in related workflow

---

## Release gate

| Severity | Ship blocker? |
|----------|---------------|
| critical | Yes — data loss, security, hallucinated financial advice |
| high | Yes — core workflow broken |
| medium | No — fix or document workaround |
| low | No — defer to V1.1 |
