## Summary

- Keep `KpiCard` cards at equal height when they are placed in a dashboard grid.
- Add `subtitleLines` support for long supporting copy while retaining the full
  text in the native `title` tooltip.
- Normalize invalid and fractional line counts, and reuse the existing
  CSS-variable line-clamp contract so any positive line count works in the
  published CSS.
- Document the prop in the English and Simplified Chinese enterprise guides.

## PM Gate

### JTBD

Dashboard users need to scan KPI cards side by side without long supporting
copy changing the value and trend baseline from one card to another.

### Anti-Goals

This change does not alter metric formatting, data loading, persistence,
permissions, or dashboard query behavior.

### Gherkin Acceptance

```gherkin
Given a grid of KpiCard components with different subtitle lengths
When subtitleLines is set to a positive integer
Then each subtitle is clamped to that number of rows
And the full subtitle remains available through the native title tooltip
And all cards in the grid keep the same height

Given subtitleLines is zero, fractional, NaN, or infinite
When the KpiCard renders
Then it does not apply a line clamp or a fixed subtitle height
```

## Verification

- `bunx vitest run src/components/kpi-card.test.svelte.ts` (8/8 passed)
- Chromium fixture at `1440x900` and `1920x1080`: zero console errors,
  zero horizontal overflow, and four equal-height cards (`240px` each)
- `git diff --check`

## State matrix

| State | Expected result | Evidence |
| --- | --- | --- |
| Long subtitle, 2 lines | Supporting copy clamps without moving the metric baseline | `1440x900` screenshot |
| Long subtitle, 4 lines | Shared CSS-variable clamp handles arbitrary positive line counts | `1920x1080` screenshot |
| Mixed card content | Cards in the same grid remain equal height | Both screenshots |
| Invalid line count | No clamp or fixed height is applied | KpiCard unit test |

### 1440x900 evidence

![KpiCard subtitle alignment at 1440x900](https://raw.githubusercontent.com/vibeunion/svadmin/feat/kpicard-subtitle-lines-and-equal-height/docs/pr-evidence/pr955/1440x900.png)

### 1920x1080 evidence

![KpiCard subtitle alignment at 1920x1080](https://raw.githubusercontent.com/vibeunion/svadmin/feat/kpicard-subtitle-lines-and-equal-height/docs/pr-evidence/pr955/1920x1080.png)

- [x] `git diff --check`
