# Authorization Review — Campaign 3

## Enforcement Layers

1. **Middleware** — authentication gate
2. **Server actions** — `requireAuthContext()` on 95+ actions
3. **Ownership helpers** — `assert*Owned()` before mutations
4. **Service layer** — `userId` / profile scoping on queries

## Campaign 3 Fixes

| Issue | Fix |
|-------|-----|
| `resetLearning()` global delete | Scoped to user's opportunity IDs |
| `IntelligenceGoal` no userId | Added FK + ownership asserts |
| `getIntelligenceContext()` global | Scoped outcomes/feedback/interactions |
| `approveSourceReview` any user | `requireRole("ADMIN")` |
| `deleteGoal` IDOR | `assertGoalOwned` + `deleteMany` with userId |

## Admin Operations

| Action | Role Required |
|--------|---------------|
| approveSourceReviewAction | ADMIN |
| rejectSourceReviewAction | ADMIN |

## Least Privilege

- USER role cannot access admin source review actions
- `requireRole` available but only enforced on admin paths (expand as admin features grow)

## Organization Boundary

- Profile-scoped resources ready for future org model via `profile.userId` chain
