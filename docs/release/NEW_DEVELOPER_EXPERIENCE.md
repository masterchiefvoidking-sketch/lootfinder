# New Developer Experience — RC0

**Evaluated:** July 11, 2026

## Can a new engineer…?

| Task | Status | Notes |
|------|--------|-------|
| Clone | ✅ | Standard git |
| Install | ✅ | `npm install` + `postinstall` prisma generate |
| Configure | ✅ | `cp .env.example .env` — 3 vars documented |
| Migrate | ✅ | `npx prisma migrate dev` |
| Seed | ✅ | `npm run db:seed` |
| Build | ✅ | `npm run build` |
| Run dev | ✅ | `npm run dev` |
| Run tests | ✅ | `npm test`, `test:integration`, `test:e2e` |
| Understand architecture | ✅ | `docs/release/`, campaign docs, `SINGLE_SOURCE_OF_TRUTH_AUDIT.md` |
| Find documentation | ⚠️ | 150+ docs; start at README → `docs/release/` |
| Run validation | ✅ | `npm run validate:rc0` |
| Fix a bug | ✅ | Clear module ownership |
| Create a feature | ❌ | **Frozen** — V1.1+ only |

## Pain Points (documented)

1. **README was understating V1 scope** — fixed in RC0
2. **No CI visible locally** — `.github/workflows/ci.yml` added in RC0
3. **Many verify scripts** — use `npm run verify:all`
4. **E2E requires port 3000 free** — Playwright starts `npm run start`
5. **Campaign doc sprawl** — use `docs/release/V1_FEATURE_MANIFEST.md` as map

## Recommended Onboarding Path

```bash
git clone <repo>
cd lootfinder
npm install
cp .env.example .env
npx prisma migrate dev
npm run db:seed
npm run dev
# Sign in: dev@lootfinder.local / devpassword
npm run validate:rc0
```

## Score: **8/10**

A new engineer can be productive within one session. Architecture learning curve is moderate due to campaign history.
