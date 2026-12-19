---
title: Component Tokens & Selection Guide
description: ConfigProvider component token catalog, semantic color scale derivation, Figma Variables / W3C DTCG export, and canonical component choices
---

## Component-Level Design Tokens

Pass camelCase token overrides through `ConfigProvider.themeConfig.components`. Every listed token maps directly to a CSS custom property consumed by `@svadmin/ui`:

```svelte
<ConfigProvider
  themeConfig={{
    token: {
      colorPrimary: '#165DFF',
      colorSuccess: '#00B42A',
    },
    algorithm: 'compact',
    components: {
      Button: { radius: '4px', height: '34px' },
      Input: { bg: 'var(--svadmin-fill-2)', activeBg: 'var(--card)' },
      Table: { headerBg: 'var(--muted)', rowHoverBg: 'var(--svadmin-fill-1)', cellFontSize: '14px' },
      Card: { padding: '20px', radius: '4px' },
      Tabs: { inkBarColor: 'var(--primary)' },
    },
  }}
>
  <App />
</ConfigProvider>
```

You can also import `COMPONENT_TOKEN_REGISTRY` (covering **47 component groups and 184 CSS custom property tokens**, synchronized with `design/tokens.dtcg.json` via `bun run tokens:sync`) and `normalizeComponentTokenVar` directly from `@svadmin/ui` to build custom theme editors or static token audits. When you need to customize internal DOM sub-elements (`trigger`, `tag`, `headerCell`, `restriction`) or compute conditional classes and inline styles from live `props`, see [Semantic DOM Slots (`classNames` & `styles`)](/components/semantic-slots/).

### Supported Component Token Groups

- **Button**: `radius`, `height`, `paddingInline`, `fontWeight`, `primaryBg`, `primaryHoverBg`, `primaryActiveBg`
- **Input**: `bg`, `hoverBg`, `activeBg`, `borderColor`, `activeBorderColor`, `radius`, `height`
- **Select**: `bg`, `hoverBg`, `radius`, `optionHeight`, `optionHoverBg`, `optionSelectedBg`
- **Table**: `headerBg`, `headerColor`, `headerHeight`, `rowHeight`, `rowBg`, `rowHoverBg`, `rowSelectedBg`, `borderColor`, `cellFontSize`
- **Card**: `bg`, `borderColor`, `radius`, `padding`, `shadow`
- **Tabs**: `inkBarColor`, `itemColor`, `itemActiveColor`, `barBorderColor`, `itemHeight`
- **Menu**: `bg`, `itemColor`, `itemHoverBg`, `itemActiveBg`, `itemActiveColor`, `itemHeight`, `itemRadius`
- **Modal / Drawer**: `bg`, `radius` (Modal), `shadow`
- **Tag**: `radius`, `height`
- **Pagination**: `itemSize`, `itemRadius`, `itemActiveBg`, `itemActiveColor`
- **Form**: `labelColor`, `labelFontSize`

## Semantic Color Scale Derivation & Compact Algorithm

- Supplying any hex color for `colorPrimary`, `colorSuccess`, `colorWarning`, `colorError`, or `colorInfo` derives complete 1..10 tonal steps and 1..4 light fills for both light and dark modes via `deriveSemanticColorScale`.
- Passing `algorithm: 'compact'` proportionally scales control heights (`28px`), table rows (`32px`), spacing steps, and body font size (`13px`).

## Figma Variables & W3C DTCG Export

Use the [Playground](/guides/playground/) online Theme Studio or call `exportThemeTokens(prefs, 'figma' | 'dtcg')` to export `figma.variables/v1` or W3C DTCG JSON payloads.

## Canonical Component Selection Guide

- **Selectors**: Prefer `Select` (automatically upgrades to rich search/multi/tag mode when `options`, `multiple`, or `showSearch` are passed). `SelectField` and `MultiSelectField` are deprecated.
- **Forms**: Prefer `AutoForm` / `BetaSchemaForm` for schema-first CRUD, or `Form` + `FormItem` + `useForm` + `useWatch` for declarative forms. Keep one form state owner per form.
- **Tables**: Prefer `AutoTable` (`ProTable`) for full toolbar, pinning, tree, virtualization, inline editing, and summary workflows.
- **Wizards & Steppers**: Prefer `StepsForm` / `ModalStepsForm` and `Steps` (`StepForm`, `StepWizard`, `WorkflowStepper` are deprecated).
- **Metrics & Headers**: Prefer `MetricBlock` / `KpiCard` (`StatsCard` is deprecated) and `ContentPageHeader` / `PageContainer`.
