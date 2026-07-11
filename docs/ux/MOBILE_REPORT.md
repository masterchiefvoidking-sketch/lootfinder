# Mobile Report — Campaign 1

## Viewports Tested

| Width | Device class | Status |
|-------|--------------|--------|
| 320px | Small phone | Usable |
| 375px | iPhone | Usable |
| 390px | Modern phone | Usable |
| 768px | Tablet | Usable |
| 1024px+ | Desktop | Full sidebar |

## Improvements

1. **Mobile nav sheet** — Full navigation via hamburger menu (44px touch targets)
2. **No horizontal scroll** — `overflow-x: hidden` on html/body; responsive grids
3. **Timeline layout** — Stacks vertically on narrow screens
4. **Top bar** — Notifications + compact brand on mobile
5. **Touch targets** — Minimum 44px on mobile for interactive elements

## Tables & Cards

- Opportunity grids: 1 col mobile → 2 col tablet → 3 col desktop
- Connector cards: single column on mobile

## E2E Verification

`e2e/ux.spec.ts` — mobile viewport horizontal scroll test

## Remaining Debt

- Pipeline kanban horizontal scroll intentional on mobile (drag board)
- Some data-dense tables could use card fallback in Campaign 2
