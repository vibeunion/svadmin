---
title: Semantic DOM Slots (classNames & styles)
description: Customize internal component DOM anatomy with static or functional ({ props }) classNames and styles across nested ConfigProviders and individual components
---

Instead of writing fragile `:global(...)` CSS overrides tied to internal DOM structure, `@svadmin/ui` exposes a unified **Semantic DOM Slot Anatomy** contract (`classNames` and `styles`) across 28 component families, backed by the zero-Svelte `@svadmin/ui/semantic-anatomy` module.

Use [Component Design Tokens](/components/component-tokens/) (`themeConfig.components` / `design/tokens.dtcg.json`) when adjusting scalar theme variables such as radii, colors, or heights; use **Semantic DOM Slots** (`classNames` / `styles`) when targeting specific internal sub-elements (triggers, tags, header cells, restriction notices, or form error rows) or computing conditional styles from live component `props`.

## 3-Tier Deterministic Merge Precedence

Semantic slot overrides merge deterministically from outermost scope to local element:

1. **Ancestor `<ConfigProvider semanticClassNames semanticStyles>`**: Global application or workspace defaults.
2. **Nested `<ConfigProvider semanticClassNames semanticStyles>`**: Subtree overrides (for example, a dense terminal blotter panel or a pill-styled filter bar).
3. **Component-level `classNames` & `styles` props**: Instance-specific overrides on `<Button>`, `<RichSelect>`, `<VirtualTable>`, `<Form>`, etc.

Both `classNames` (merged via `cn(...)`) and `styles` (normalized and concatenated via `joinInlineStyles(...)`) accept either:
- A **static slot map**: `{ root: 'my-btn', icon: 'my-icon' }`
- A **functional `({ props })` resolver**: `({ props }) => (props.variant === 'destructive' ? { root: 'ring-2 ring-destructive' } : {})`

## Nested `<ConfigProvider>` & Functional Resolver Example

```svelte
<script lang="ts">
  import {
    Button,
    ConfigProvider,
    RichSelect,
    VirtualTable,
    type VirtualTableColumn,
  } from '@svadmin/ui';
  import type {
    SemanticClassNamesConfig,
    SemanticStylesConfig,
  } from '@svadmin/ui/semantic-anatomy';

  // Outer workspace defaults
  const workspaceClassNames: SemanticClassNamesConfig = {
    Button: { root: 'slot-outline-btn' },
    Select: { trigger: 'slot-outline-trigger', tag: 'slot-outline-tag' },
    Table: { root: 'slot-outline-table', headerCell: 'slot-uppercase-header' },
  };

  const workspaceStyles: SemanticStylesConfig = {
    Select: {
      trigger: 'border-width: 1.5px; border-color: color-mix(in oklch, var(--primary) 40%, var(--border))',
      tag: 'border-radius: 999px; padding-inline: 0.625rem',
    },
    Table: {
      headerCell: 'font-family: var(--font-mono, monospace); letter-spacing: 0.04em',
      cell: 'font-family: var(--font-mono, monospace); font-variant-numeric: tabular-nums',
    },
  };

  // Inner subtree dynamic functional overrides based on live component props
  const panelStyles: SemanticStylesConfig = {
    Button: ({ props }) => {
      if (props['variant'] === 'destructive') {
        return { root: 'outline: 1px dashed var(--destructive); outline-offset: 2px' };
      }
      if (props['disabled']) {
        return { restriction: 'border-inline-start: 2px solid var(--warning); padding-inline-start: 0.5rem' };
      }
      return {};
    },
  };

  const columns: VirtualTableColumn[] = [
    { key: 'id', label: 'Node', width: '120px' },
    { key: 'latency', label: 'P95 Latency', width: '140px', align: 'right' },
  ];
  const items = [
    { id: 'NODE-01', latency: '14 ms' },
    { id: 'NODE-02', latency: '29 ms' },
  ];
</script>

<ConfigProvider
  semanticClassNames={workspaceClassNames}
  semanticStyles={workspaceStyles}
>
  <ConfigProvider semanticStyles={panelStyles}>
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem;">
      <Button
        classNames={({ props }) => (props['disabled'] ? {} : { root: 'slot-local-highlight' })}
      >
        Sync Inventory
      </Button>

      <Button status="danger">
        Purge Stale Cache
      </Button>

      <Button
        status="warning"
        disabledReason="Requires dual approval before production release"
        disabledReasonDisplay="inline"
      >
        Guarded Release
      </Button>
    </div>

    <RichSelect
      multiple
      options={[
        { value: 'ap-northeast-1', label: 'Tokyo (ap-northeast-1)' },
        { value: 'us-east-1', label: 'N. Virginia (us-east-1)' },
      ]}
      value={['ap-northeast-1']}
      ariaLabel="Target regions"
    />

    <VirtualTable {items} {columns} height={160} ariaLabel="Node latency preview" />
  </ConfigProvider>
</ConfigProvider>
```

## Semantic Slot Anatomy Reference (28 Component Groups)

Every key in `SemanticSlotMapRegistry` (`@svadmin/ui/semantic-anatomy`) provides strict TypeScript autocomplete for valid slot names:

| Component Group | Semantic Slots |
| --- | --- |
| `Button` | `root`, `icon`, `restriction` |
| `Badge` | `root`, `dot` |
| `Input` | `wrapper`, `input`, `prefix`, `suffix`, `addonBefore`, `addonAfter`, `count` |
| `Textarea` | `root`, `textarea`, `count` |
| `Select` (`Select`, `RichSelect`) | `root`, `trigger`, `dropdown`, `listbox`, `option`, `tag`, `header`, `footer` |
| `Table` (`VirtualTable`, `AutoTable`) | `root`, `header`, `headerCell`, `viewport`, `body`, `row`, `cell`, `footer` |
| `Form` | `root`, `body`, `footer` |
| `FormItem` | `root`, `label`, `control`, `help`, `error` |
| `Card` | `root`, `cover`, `header`, `title`, `action`, `body`, `loading` |
| `Tabs` | `root`, `bar`, `list`, `trigger`, `content` |
| `Menu` | `root`, `list`, `item`, `icon`, `label`, `submenu` |
| `Modal` | `overlay`, `content`, `header`, `body`, `footer`, `loading`, `fullscreen`, `close` |
| `Drawer` | `overlay`, `panel`, `header`, `content`, `footer`, `resizeHandle`, `loading`, `close` |
| `Alert` | `root`, `icon`, `title`, `description`, `action` |
| `Tag` | `root`, `icon`, `close` |
| `Pagination` | `root`, `item`, `prev`, `next`, `jumper`, `summary` |
| `DatePicker` | `root`, `trigger`, `panel`, `cell`, `footer` |
| `Cascader` | `root`, `trigger`, `display`, `tag`, `panel`, `option` |
| `Tree` | `root`, `row`, `indent`, `switcher`, `item`, `label`, `empty` |
| `Transfer` | `root`, `panel`, `header`, `search`, `list`, `item`, `operations` |
| `Steps` | `root`, `item`, `action`, `indicator`, `title`, `description`, `connector` |
| `Collapse` | `root`, `item`, `header`, `trigger`, `icon`, `content`, `body` |
| `Timeline` | `root`, `item`, `dot`, `content`, `time`, `title`, `description` |
| `Tooltip` | `trigger`, `content`, `arrow` |
| `Popover` | `trigger`, `content`, `header`, `body`, `arrow` |
| `Dropdown` | `trigger`, `content`, `item`, `separator` |
| `Upload` | `root`, `dropzone`, `list`, `item`, `preview` |
| `Descriptions` | `root`, `header`, `title`, `extra`, `table`, `row`, `label`, `content` |

## Authoring Custom Slot-Aware Components

When building application-specific components that participate in `<ConfigProvider>` semantic theming, combine `useComponentConfig()` from `@svadmin/ui` with `resolveSemanticAnatomy` from `@svadmin/ui/semantic-anatomy`:

```svelte
<script lang="ts">
  import { useComponentConfig } from '@svadmin/ui';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '@svadmin/ui/semantic-anatomy';

  interface Props {
    title: string;
    loading?: boolean;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Card'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Card'>>;
  }

  let { title, loading = false, classNames, styles }: Props = $props();
  const config = useComponentConfig();

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Card',
      props: { title, loading },
      baseClasses: {
        root: 'rounded-md border border-border bg-card',
        header: 'px-4 py-3 border-b border-border',
        body: 'p-4',
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<section class={anatomy.classes.root} style={anatomy.styles.root}>
  <header class={anatomy.classes.header} style={anatomy.styles.header}>{title}</header>
  <div class={anatomy.classes.body} style={anatomy.styles.body}>
    <slot />
  </div>
</section>
```

## Scoped Dark/Light Container Isolation & Live TokenAnatomyInspector

All 28 component groups in `SemanticSlotMapRegistry` (`Button`, `Badge`, `Input`, `Textarea`, `Select`, `Table`, `Form`, `FormItem`, `Card`, `Tabs`, `Menu`, `Modal`, `Drawer`, `Alert`, `Tag`, `Pagination`, `DatePicker`, `Cascader`, `Tree`, `Transfer`, `Steps`, `Collapse`, `Timeline`, `Tooltip`, `Popover`, `Dropdown`, `Upload`, and `Descriptions`) wire `classNames` and `styles` directly into their DOM templates.

To isolate a dark or light subtree without mutating global `<html>`, enable `scopedContainer` on `<ConfigProvider>`, and mount `<TokenAnatomyInspector>` from `@svadmin/ui/token-inspector` for live editing across all 47 groups / 184 component tokens with WCAG 2.1 contrast diagnostics:

```svelte
<script lang="ts">
  import { ConfigProvider } from '@svadmin/ui';
  import TokenAnatomyInspector from '@svadmin/ui/token-inspector';
</script>

<ConfigProvider theme="dark" scopedContainer>
  <TokenAnatomyInspector locale="en" />
</ConfigProvider>
```

## Dual-Mode Contrast Audit, W3C Top-Layer Primitives & Design Engineering Sandboxes

- **Dual-mode WCAG 2.1 batch contrast audit (`auditDualModeTokenContrast`)**: `<TokenAnatomyInspector>` derives 10-step light and dark tonal ramps from your brand seed and simultaneously audits foreground/background pairs across light and dark modes.
- **Progressive W3C Open UI primitives**: `<Trigger topLayer cssAnchor>` opts into native `popover="manual"` Top-Layer promotion and CSS Anchor Positioning, while `startThemeViewTransition` (`@svadmin/ui/view-transition`) animates theme switches while respecting `prefers-reduced-motion`.
- **Zero-startup-overhead Playground & Block Gallery**: Mount `<ComponentPlayground>` from `@svadmin/ui/playground` and `<BlockGalleryShowcase>` from `@svadmin/ui/block-gallery` for live prop dials, Svelte 5 source generation, and responsive page block previews.

## Bridging `@svadmin/create` Static Block Registries & Live `--diff` Previews

`@svadmin/core/block-registry`, `@svadmin/create/block-registry`, and `@svadmin/ui/block-gallery/registry` share a single isomorphic `svadmin-block-registry/v1` TypeBox JSON Schema, pure-TS FIPS 180-4 SHA-256 verification, `requires` topological DAG resolution, and a 5-state (`added` / `unchanged` / `registry-updated` / `locally-modified` / `diverged`) Unified LCS Diff engine.

Export your official or internal block registry as static JSON artifacts via `@svadmin/create`, then point `<BlockGalleryShowcase>` directly at the manifest URL or static JSON payload:

```bash
# Export Draft 2020-12 JSON Schema and static block manifest
bunx @svadmin/create add --export-registry-schema public/registry/block-registry.schema.json
bunx @svadmin/create add --export-registry public/registry/blocks.v1.json --schema-url ./block-registry.schema.json
```

```svelte
<script lang="ts">
  import BlockGalleryShowcase from '@svadmin/ui/block-gallery';
  import type { MaterialStateSnapshot } from '@svadmin/ui/block-gallery/registry';

  // Optional: pass live workspace files and svadmin.materials.json snapshot for 3-way conflict-safe diffing
  const localFiles: Record<string, string> = {};
  const materialState: MaterialStateSnapshot = { version: 1, blocks: {} };
</script>

<BlockGalleryShowcase
  registryUrl="/registry/blocks.v1.json"
  {localFiles}
  {materialState}
  defaultStageTab="diff"
  locale="en"
/>
```

## Lossless `BigDecimal` `NumericInput`, Tree + Sticky Summary `VirtualTable`, Scoped `useAppFeedback` & Open UI Advances

- **Arbitrary-precision `BigDecimal` `NumericInput` (`stringMode`)**: Backed by `@svadmin/core/big-decimal`, supporting >64-bit Snowflake IDs and up to 64 fractional digits with lossless `stepString`, `minString`, and `maxString` arithmetic.
- **`VirtualTable` tree hierarchy & sticky summary footer**: Supports `childrenColumnName`, `expandedRowKeys`, `defaultExpandAllRows`, `indentSize`, and a horizontally synchronized sticky `summary` row aligned with left/right pinned columns.
- **Subtree-scoped `useAppFeedback` & non-modal `<Tour mask={false}>`**: Calling `useAppFeedback()` inside a nested `<ConfigProvider>` exposes live `feedback.scope` metadata and automatically propagates subtree theme, RTL direction, and locale into imperative `feedback.confirm` / `feedback.prompt` dialogs; `<Tour mask={false}>` skips body scroll-locking and sets `aria-modal="false"` so underlying inputs remain interactive.
- **W3C Open UI `popoverMode`, `interestInvoker` & `closedBy`**: `<Trigger popoverMode="hint" interestInvoker>` enables hover-dwell and `Alt+ArrowUp` / `Escape` non-focus-stealing previews with `@starting-style` discrete top-layer transitions, while `<Modal>` and `<Drawer>` support `closedBy="any" | "closerequest" | "none"`.
