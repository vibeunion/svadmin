---
title: Accessibility & Inclusive UI
description: WCAG 2.1 contrast auditing, keyboard navigation, ARIA contracts, RTL logical layout, and reduced-motion preferences
---

SVAdmin treats accessibility as an architectural contract across tokens, primitives, and Pro workflows rather than an afterthought.

## Automated WCAG Contrast Audits

Every derived OKLCH palette in `@svadmin/core` runs through `auditThemeContrast()` and CI check `bun run check:theme-contrast`:

- Body foreground pairs target WCAG AA `>= 4.5:1`.
- Large interactive surfaces and chart accents target `>= 3.0:1`.
- Users can enable `highContrast`, `colorWeak`, `grayMode`, and `motion: 'reduced'` from `ThemeSettingsDrawer` or `uiPreferences`.

## Keyboard & ARIA Contracts

- Overlay primitives (`CommandPalette`, `ContextMenu`, `Modal`, `Drawer`, `Popconfirm`) trap focus, restore opener focus on close, and close reliably on `Escape`.
- Form inputs, `ProDescriptions`, and `AutoTable` propagate associated `id`, `aria-describedby`, `aria-invalid`, and localized `aria-label` attributes.
- Data visualizations wrap `<svg>` inside `ChartContainer` with semantic labels and an accessible data-table toggle for screen readers.

## Full RTL & Logical Layout

Setting an RTL locale such as `ar-EG` or `he-IL` on `AdminApp` or `ConfigProvider` automatically derives `dir="rtl"`, switches first-day-of-week conventions in `Calendar` / `DatePicker`, and mirrors spacing via CSS logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`).
