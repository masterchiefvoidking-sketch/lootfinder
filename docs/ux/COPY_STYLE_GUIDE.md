# Copy Style Guide

## Voice

- Plain language for ordinary users
- Active voice, short sentences
- No developer jargon in UI

## Prefer

| Instead of | Use |
|------------|-----|
| Execute search | Run search |
| Null results | No results found |
| Authentication failed | Email or password incorrect |
| Canonical activity platform | Activity timeline |
| Pipeline stage mutation | Status updated |

## Status Language

Use standardized labels from `src/lib/ux/status.ts`:

Success · Error · Warning · Pending · Verified · Expired · Blocked · Loading · Disabled · Archived

## Empty States

Format: **[What's missing]** + **[Why it matters]** + **[What to do]**

Example: "No saved searches yet" → "Save filters from Discover to re-run them anytime."

## Errors

1. What happened (plain)
2. Why it might have happened
3. What to try next

Never show stack traces, Prisma errors, or SQL in UI.
