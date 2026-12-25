/**
 * @svadmin/mcp — Design-System Development-Time MCP & Static Compliance Engine
 *
 * Provides offline, deterministic component catalog lookup, semantic slot anatomy,
 * CSS-first single-entry Tailwind v4 token specifications, `design.md` / `llms-semantic.md`
 * blueprints, idiomatic Svelte 5 code templates, and static compliance linting for AI IDEs.
 */

import type { MCPPropertySchema, MCPTool } from './index';
import { GENERATED_DESIGN_COMPONENT_CATALOG } from './generated-design-catalog';
import {
  HORIZON_COMPONENT_CATALOG,
  HORIZON_DEMO_TEMPLATES,
  HORIZON_SEMANTIC_GUIDANCE,
} from './design-system-horizon-catalog';

export type DesignComponentCategory =
  | 'shell-layout'
  | 'data-table'
  | 'form-input'
  | 'pro-crud'
  | 'overlay-feedback'
  | 'data-display'
  | 'generative-surface'
  | 'ai-workspace';

export interface DesignComponentSpec {
  readonly name: string;
  readonly packageName: '@svadmin/ui' | '@svadmin/ui-enterprise' | '@svadmin/surface' | '@svadmin/ai-elements' | '@svadmin/charts' | '@svadmin/editor' | '@svadmin/flow' | '@svadmin/dock';
  readonly importPath: string;
  readonly styleEntry: string;
  readonly category: DesignComponentCategory;
  readonly summary: string;
  readonly keyProps: readonly string[];
  readonly bindableProps: readonly string[];
  readonly snippets: readonly string[];
  readonly anatomySlots: readonly string[];
  readonly tokenPrefix: string;
  readonly pitfalls: readonly string[];
}

export interface DesignTokenLayerSpec {
  readonly tier: 'seed' | 'map' | 'alias' | 'component';
  readonly cssVarPattern: string;
  readonly description: string;
  readonly examples: readonly string[];
}

export type DesignLintRuleId =
  | 'SVA001_SVELTE4_LEGACY_SYNTAX'
  | 'SVA002_HARDCODED_ARBITRARY_COLOR'
  | 'SVA003_ICON_BUTTON_MISSING_LABEL'
  | 'SVA004_PER_CELL_OBSERVER_TRAP'
  | 'SVA005_MULTI_ENTRY_LEGACY_CSS';

export interface DesignLintViolation {
  readonly rule: DesignLintRuleId;
  readonly severity: 'error' | 'warning';
  readonly file: string;
  readonly line: number;
  readonly message: string;
  readonly remediation: string;
}

export interface DesignLintReport {
  readonly passed: boolean;
  readonly errorCount: number;
  readonly warningCount: number;
  readonly violations: readonly DesignLintViolation[];
  readonly summary: string;
}

export interface DesignMCPPrompt {
  readonly name: 'svadmin-expert' | 'svadmin-page-generator';
  readonly description: string;
  readonly arguments: readonly { readonly name: string; readonly description: string; readonly required?: boolean }[];
}

const CURATED_DESIGN_COMPONENT_CATALOG: readonly DesignComponentSpec[] = [
  {
    name: 'AdminApp',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'shell-layout',
    summary: 'Root enterprise application host wiring DataProvider, AuthProvider, AccessControl, i18n, ThemeProvider, multi-tab keep-alive, and WebMCP discovery.',
    keyProps: ['dataProvider', 'authProvider', 'accessControlProvider', 'resources', 'routes', 'i18nProvider', 'theme'],
    bindableProps: [],
    snippets: ['headerExtra', 'footer'],
    anatomySlots: ['root', 'sider', 'header', 'content', 'tabBar'],
    tokenPrefix: '--svadmin-shell-',
    pitfalls: ['Use static named imports (`import { AdminApp } from "@svadmin/ui"`) so unused heavy editors tree-shake cleanly.'],
  },
  {
    name: 'ConfigProvider',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'shell-layout',
    summary: 'Scoped configuration & theme boundary supporting nested sub-tree OKLCH token derivation (`default`, `dark`, `compact`), locale packs, direction (`ltr`/`rtl`), and density.',
    keyProps: ['locale', 'direction', 'size', 'theme', 'componentSize', 'csp'],
    bindableProps: [],
    snippets: ['children'],
    anatomySlots: ['root'],
    tokenPrefix: '--svadmin-',
    pitfalls: ['Nested ConfigProvider scopes derived CSS variables to its container without mutating documentElement.'],
  },
  {
    name: 'AutoTable',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'data-table',
    summary: 'Unified declarative enterprise table supporting server-side DataProvider queries, 2D virtual windowing, left/right column pinning, tree rows, inline cell editing, summary rows, saved views, and automatic WebMCP query tools.',
    keyProps: ['resource', 'columns', 'virtual', 'editable', 'tree', 'summary', 'columnsState', 'rowSelection', 'filterMode'],
    bindableProps: ['selectedRowKeys', 'pagination'],
    snippets: ['toolbarExtra', 'empty', 'expandedRow'],
    anatomySlots: ['root', 'toolbar', 'header', 'headerCell', 'body', 'row', 'cell', 'summaryRow', 'pagination'],
    tokenPrefix: '--svadmin-table-',
    pitfalls: [
      'Enable `virtual` on AutoTable instead of switching components when row counts grow.',
      'Use table-level delegated overflow tooltips (`use:tableOverflowDelegate`) rather than mounting per-cell ResizeObserver instances.',
    ],
  },
  {
    name: 'SvarDataGrid',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'data-table',
    summary: 'High-frequency 2D spreadsheet-grade grid with TSV range copy/paste, multi-pane pinning, and dense financial/engineering keyboard navigation.',
    keyProps: ['columns', 'data', 'virtualColumns', 'frozenLeft', 'frozenRight', 'editable'],
    bindableProps: ['selection'],
    snippets: ['cell'],
    anatomySlots: ['root', 'viewport', 'header', 'cell'],
    tokenPrefix: '--svadmin-grid-',
    pitfalls: ['Reserve SvarDataGrid for spreadsheet-dense 2D matrices; standard CRUD resource pages should prefer AutoTable.'],
  },
  {
    name: 'AutoForm',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'pro-crud',
    summary: 'Resource- & TypeBox-driven form with 24-column responsive grid, draft persistence, inbound `convertValue` & outbound `transform` serializers, dirty-diff review, and WebMCP `fill`/`submit` split.',
    keyProps: ['resource', 'action', 'id', 'fields', 'layout', 'omitNil', 'fieldCodecs', 'fieldTransforms', 'errorDisplay'],
    bindableProps: ['values'],
    snippets: ['footer', 'extra'],
    anatomySlots: ['root', 'group', 'item', 'actions'],
    tokenPrefix: '--svadmin-form-',
    pitfalls: ['Never call raw `fetch()` inside form submit handlers; route writes through `useForm` / `DataProvider`.'],
  },
  {
    name: 'FormItem',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'form-input',
    summary: 'Field container managing label, required indicator, async/debounced rule validation (`asyncValidator`, `validateDebounceMs`), field dependencies, ARIA `aria-describedby` / `aria-invalid`, and `errorDisplay="inline" | "popover"`.',
    keyProps: ['field', 'name', 'label', 'rules', 'required', 'dependencies', 'validateTrigger', 'errorDisplay', 'asyncValidator', 'validateDebounceMs'],
    bindableProps: [],
    snippets: ['children', 'label', 'help', 'extra'],
    anatomySlots: ['root', 'label', 'control', 'error', 'help'],
    tokenPrefix: '--svadmin-form-item-',
    pitfalls: ['Use `errorDisplay="popover"` inside dense filter bars and inline editable table rows to prevent vertical layout shift.'],
  },
  {
    name: 'ModalForm',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'pro-crud',
    summary: 'Top-layer `<dialog>` modal form with built-in trigger slot, dirty-close guard, async submit loading state, and automatic reset on close.',
    keyProps: ['title', 'width', 'onFinish', 'initialValues', 'destroyOnClose'],
    bindableProps: ['open'],
    snippets: ['trigger', 'children', 'footer'],
    anatomySlots: ['root', 'header', 'body', 'footer'],
    tokenPrefix: '--svadmin-modal-',
    pitfalls: ['Do not combine `popover` attribute with `<dialog>` `showModal()`; ModalForm manages native top-layer modal stacking automatically.'],
  },
  {
    name: 'StepsForm',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'pro-crud',
    summary: 'Multi-step wizard form validating each `StepForm` slice independently while merging cross-step state into a unified final payload.',
    keyProps: ['current', 'onFinish', 'stepsProps'],
    bindableProps: ['current'],
    snippets: ['children', 'submitter'],
    anatomySlots: ['root', 'steps', 'content', 'actions'],
    tokenPrefix: '--svadmin-steps-',
    pitfalls: ['Validate per-step TypeBox schemas before advancing so invalid early steps never reach final submission.'],
  },
  {
    name: 'RichSelect',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'form-input',
    summary: 'Enterprise single/multi select with virtualized 10k+ option windowing, search filtering, tag collapse, CSS Anchor Positioning, and progressive native `<select>` mode.',
    keyProps: ['options', 'multiple', 'searchable', 'virtual', 'maxTagCount', 'preferNativeBaseSelect'],
    bindableProps: ['value', 'open'],
    snippets: ['option', 'tag', 'footer'],
    anatomySlots: ['root', 'trigger', 'listbox', 'option', 'empty'],
    tokenPrefix: '--svadmin-select-',
    pitfalls: ['Enable `virtual` when option counts exceed 200 items.'],
  },
  {
    name: 'NativeCustomizableSelect',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'form-input',
    summary: 'W3C Open UI `appearance: base-select` + `<selectedcontent>` zero-JS-positioning rich select with reactive option mutation synchronization.',
    keyProps: ['options', 'placeholder', 'disabled', 'required'],
    bindableProps: ['value'],
    snippets: [],
    anatomySlots: ['native-customizable-select'],
    tokenPrefix: '--svadmin-select-',
    pitfalls: ['Guard custom picker styles behind `@supports (appearance: base-select)` on both `select` and `::picker(select)`.'],
  },
  {
    name: 'Cascader',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'form-input',
    summary: 'Multi-column hierarchical cascader supporting multi-select check strategies (`parent` / `child`), async lazy loading, search path flattening, and virtualized columns.',
    keyProps: ['options', 'multiple', 'checkStrategy', 'loadData', 'searchable', 'virtual'],
    bindableProps: ['value', 'open'],
    snippets: ['option'],
    anatomySlots: ['root', 'trigger', 'panel', 'column', 'option'],
    tokenPrefix: '--svadmin-cascader-',
    pitfalls: ['When `loadData` lazy-loads children, remote search should query the backend search endpoint rather than only loaded nodes.'],
  },
  {
    name: 'TreeSelect',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'form-input',
    summary: 'Hierarchical tree selector with checkable tri-state nodes, keyboard roving focus, search highlighting, and virtualized `VirtualTreeSelect` mode.',
    keyProps: ['treeData', 'multiple', 'checkable', 'searchable', 'virtual', 'treeDefaultExpandAll'],
    bindableProps: ['value', 'expandedKeys'],
    snippets: ['title'],
    anatomySlots: ['root', 'trigger', 'dropdown', 'node'],
    tokenPrefix: '--svadmin-tree-select-',
    pitfalls: ['Provide stable unique `key` / `value` identifiers across tree nodes.'],
  },
  {
    name: 'Trigger',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'overlay-feedback',
    summary: 'Unified popup/popover/tooltip/dropdown positioning engine prioritizing W3C Top-Layer `[popover]` + CSS Anchor Positioning (`position-try-fallbacks`) with Floating UI fallback.',
    keyProps: ['placement', 'trigger', 'gap', 'flipFallbacks', 'hideOnOverflow', 'popoverType'],
    bindableProps: ['open'],
    snippets: ['children', 'content'],
    anatomySlots: ['trigger', 'popup'],
    tokenPrefix: '--svadmin-popover-',
    pitfalls: ['Reset `margin: 0` on anchored `[popover]` elements and place `transition-behavior: allow-discrete` after `transition` shorthand.'],
  },
  {
    name: 'ProDescriptions',
    packageName: '@svadmin/ui',
    importPath: '@svadmin/ui/pro',
    styleEntry: '@svadmin/ui/tailwind.css',
    category: 'data-display',
    summary: 'Schema-driven multi-column key-value detail grid sharing `valueType` (`money`, `percent`, `dateTime`, `badge`, `code`) and `valueEnum` formatters with AutoTable and AutoForm.',
    keyProps: ['columns', 'data', 'column', 'bordered', 'size'],
    bindableProps: [],
    snippets: ['extra', 'title'],
    anatomySlots: ['root', 'header', 'grid', 'item', 'label', 'content'],
    tokenPrefix: '--svadmin-descriptions-',
    pitfalls: ['Reuse resource field definitions across AutoTable, AutoForm, and ProDescriptions to prevent formatting drift.'],
  },
  {
    name: 'SurfaceRenderer',
    packageName: '@svadmin/surface',
    importPath: '@svadmin/surface/svelte',
    styleEntry: '@svadmin/surface/tailwind.css',
    category: 'generative-surface',
    summary: 'Fail-closed 12-column generative UI renderer consuming validated `surface/v1` specs or streaming compact OpenUI Lang declarations with local `$param` reactive filtering and runtime action-slot union checks.',
    keyProps: ['spec', 'catalog', 'policy', 'dataProvider', 'paramController', 'onAction'],
    bindableProps: [],
    snippets: ['loading', 'error'],
    anatomySlots: ['surface', 'widget'],
    tokenPrefix: '--svadmin-surface-',
    pitfalls: ['Never execute raw model HTML/JS; bind all generated widgets through a whitelisted `SurfaceCatalog` and `SurfacePolicy`.'],
  },
  {
    name: 'CopilotPanel',
    packageName: '@svadmin/ai-elements',
    importPath: '@svadmin/ai-elements',
    styleEntry: '@svadmin/ai-elements/tailwind.css',
    category: 'ai-workspace',
    summary: 'Embedded AI workspace copilot featuring `Conversation`, `ThoughtChain`, `Reasoning`, `Sources`, `ChatActionApprovalCard`, streaming fence skeleton placeholders, and `ChatProvider` session queueing.',
    keyProps: ['provider', 'fallbackProviders', 'session', 'promptSlots', 'approvalPolicy'],
    bindableProps: ['open', 'input'],
    snippets: ['welcome', 'header', 'footer'],
    anatomySlots: ['root', 'thread', 'composer', 'approval'],
    tokenPrefix: '--svadmin-ai-',
    pitfalls: ['Separate read-only suggestions from confirmation-gated write actions via `ChatActionApprovalCard`.'],
  },
];

const CURATED_COMPONENT_NAMES = new Set(
  CURATED_DESIGN_COMPONENT_CATALOG.map((spec) => spec.name.toLowerCase()),
);
const HORIZON_COMPONENT_NAMES = new Set(
  HORIZON_COMPONENT_CATALOG.map((spec) => spec.name.toLowerCase()),
);

export const DESIGN_COMPONENT_CATALOG: readonly DesignComponentSpec[] = [
  ...HORIZON_COMPONENT_CATALOG,
  ...CURATED_DESIGN_COMPONENT_CATALOG.filter(
    (spec) => !HORIZON_COMPONENT_NAMES.has(spec.name.toLowerCase()),
  ),
  ...GENERATED_DESIGN_COMPONENT_CATALOG.filter(
    (spec) =>
      !HORIZON_COMPONENT_NAMES.has(spec.name.toLowerCase()) &&
      !CURATED_COMPONENT_NAMES.has(spec.name.toLowerCase()),
  ),
];

export const DESIGN_TOKEN_LAYERS: readonly DesignTokenLayerSpec[] = [
  {
    tier: 'seed',
    cssVarPattern: '--svadmin-seed-* / ThemeSeedInput',
    description: 'Origin brand & density intent (`colorPrimary`, `colorSuccess`, `colorWarning`, `colorDestructive`, `colorInfo`, `borderRadiusPx`, `fontSizePx`).',
    examples: ['colorPrimary: "#2563eb"', 'borderRadiusPx: 8', 'fontSizePx: 14'],
  },
  {
    tier: 'map',
    cssVarPattern: '--svadmin-palette-<role>-<1..10>',
    description: '10-step perceptual OKLCH ramp derived via composable `default`, `dark` (chroma-compensated luminance inversion), and `compact` algorithms.',
    examples: ['--svadmin-palette-primary-6', '--svadmin-palette-primary-hover', '--svadmin-palette-neutral-2'],
  },
  {
    tier: 'alias',
    cssVarPattern: '--background / --foreground / --primary / --muted / --border / --ring',
    description: 'Batch semantic surface, text, border, and status aliases consumed uniformly across all packages and Tailwind v4 `@theme` utilities.',
    examples: ['--primary', '--popover', '--popover-foreground', '--destructive', '--svadmin-control-height'],
  },
  {
    tier: 'component',
    cssVarPattern: '--svadmin-<component>-<slot-or-metric>',
    description: '184 fine-grained component tokens supporting per-component `algorithm: true` seed derivation and W3C DTCG `.tokens.json` round-tripping.',
    examples: ['--svadmin-button-radius', '--svadmin-table-row-height', '--svadmin-card-padding'],
  },
];

export const ANATOMY_MODULES: readonly { readonly module: string; readonly scope: string; readonly keySlots: readonly string[] }[] = [
  { module: 'actions-and-badges.css', scope: 'Buttons, ButtonGroup, Tag, Badge, Ribbon, CopyButton, FloatButton', keySlots: ['button', 'badge', 'tag'] },
  { module: 'inputs-and-dialogs.css', scope: 'Input, NumericInput, Form, FormItem, Modal, Drawer, ConfirmDialog, FileUpload', keySlots: ['form-item', 'dialog', 'drawer'] },
  { module: 'selection-and-menus.css', scope: 'RichSelect, NativeCustomizableSelect, Cascader, TreeSelect, ComboboxField, Menu, ContextMenu', keySlots: ['select', 'cascader', 'menu'] },
  { module: 'content-and-metrics.css', scope: 'AutoTable, DataTable, VirtualTable, ProCard, ProDescriptions, KpiCard, Statistic', keySlots: ['table', 'pro-card', 'descriptions'] },
  { module: 'activity-and-auth.css', scope: 'Timeline, Steps, AuditLogViewer, PresenceAvatarGroup, LoginPage, LockScreen', keySlots: ['timeline', 'steps', 'auth-shell'] },
  { module: 'pickers-and-navigation.css', scope: 'DatePicker, DateRangePanel, TimePicker, ColorPicker, Tabs, Breadcrumbs, Pagination', keySlots: ['date-picker', 'tabs', 'pagination'] },
  { module: 'shell-and-panels.css', scope: 'AdminApp, Layout, Sidebar, MultiTabKeepAlive, Splitter, ResizeBox, Tour, Watermark', keySlots: ['shell', 'sidebar', 'splitter'] },
];

export function renderCanonicalDesignMd(): string {
  return [
    "# SVAdmin Design System Specification (`design.md`)",
    "",
    "## 1. Visual & Architectural Principles",
    "- **CSS-First Single Entry & 7 Package Tailwind v4 Entries**: Import `@import \"tailwindcss\";` followed by `@import \"@svadmin/ui/tailwind.css\";` in your root `src/app.css`. Optional companion packages export self-contained `./tailwind.css` entries (`@svadmin/ui-enterprise/tailwind.css`, `@svadmin/ai-elements/tailwind.css`, `@svadmin/surface/tailwind.css`, `@svadmin/editor/tailwind.css`, `@svadmin/flow/tailwind.css`, `@svadmin/dock/tailwind.css`) with tarball-verified `@source` directives and `@layer components` rules. Never stack legacy multi-CSS imports.",
    "- **Zero-`<style>` Pure-Tailwind Closure**: Across the 8 Tailwind CSS v4 component packages (`1,498` `.svelte` components), `1,497` (`99.93%`) ship zero `<style>` blocks (only `NativeCustomizableSelect.svelte` retains a W3C `@supports (appearance: base-select)` `::picker(select)` bridge).",
    "- **3-Tier Perceptual OKLCH Tokens**: All colors derive through `Seed -> Map (1..10 OKLCH ramp) -> Semantic Alias -> 47 Groups / 184 Component Tokens`, supporting composable `default`, `dark` (automatic chroma attenuation + luminance inversion), and `compact` algorithms, `clean-flat` default layout preset, Zero-FOUC storage hydration (`@svadmin/ui/zero-fouc-theme`), nested `<ConfigProvider>` scoping, and W3C DTCG `.tokens.json` bidirectional sync. Never hardcode hex/rgb Tailwind arbitrary classes (`bg-[#...]`) in business views.",
    "- **4 Enterprise Density Tiers**: `mini` (24px control height, high-density trading/inspection toolbars), `small` (28px), `default` (32px), `large` (40px), switchable globally or per nested `<ConfigProvider>`.",
    "- **Container-Query Responsive Surfaces**: Prefer `@container` (`cq-content`) over viewport media queries inside workspace panels, split panes, and drawers so layouts adapt cleanly alongside collapsible sidebars and docked AI copilots.",
    "",
    "## 2. Native Web Platform & W3C Open UI Baseline",
    "- **Top-Layer Overlays**: Modals use native `<dialog>` (`showModal()`); popovers, dropdowns, tooltips, and compact form error bubbles use `[popover]` + CSS Anchor Positioning (`anchor-name`, `position-anchor`, `position-try-fallbacks`) with explicit `margin: 0` reset and discrete `@starting-style` transitions.",
    "- **Declarative Invokers & Focusgroups**: Prefer `commandfor` / `command` progressive enhancement (`invoker-commands.ts`) and `use:focusgroup` roving tabindex (`focusgroup.ts`) over ad-hoc keydown boilerplate.",
    "- **Customizable Select**: `NativeCustomizableSelect` enhances `<select>` + `<selectedcontent>` under `@supports (appearance: base-select)` while synchronizing dynamic option state mutations.",
    "",
    "## 3. Semantic Slot Anatomy (`data-slot` & `classNames` / `styles`)",
    "- Every component exposes deterministic `data-svadmin-component` and `data-slot` hooks backed by 7 modular `styles/anatomy/*.css` stylesheets (each capped <= 1,600 lines) and typed `classNames` / `styles` slot resolvers:",
    "  1. `actions-and-badges.css` — Buttons, ButtonGroup, Tag, Badge, Ribbon, CopyButton, FloatButton",
    "  2. `inputs-and-dialogs.css` — Input, NumericInput, Form, FormItem, Modal, Drawer, ConfirmDialog, FileUpload",
    "  3. `selection-and-menus.css` — RichSelect, NativeCustomizableSelect, Cascader, TreeSelect, ComboboxField, Menu, ContextMenu",
    "  4. `content-and-metrics.css` — AutoTable, DataTable, VirtualTable, ProCard, ProDescriptions, KpiCard, Statistic",
    "  5. `activity-and-auth.css` — Timeline, Steps, AuditLogViewer, PresenceAvatarGroup, LoginPage, LockScreen",
    "  6. `pickers-and-navigation.css` — DatePicker, DateRangePanel, TimePicker, ColorPicker, Tabs, Breadcrumbs, Pagination",
    "  7. `shell-and-panels.css` — AdminApp, Layout, Sidebar, MultiTabKeepAlive, Splitter, ResizeBox, Tour, Watermark",
    "",
    "## 4. Bilingual & Global RTL Readiness",
    "- Built-in plug-and-play locale packs (`@svadmin/ui/locales` & `@svadmin/core/locales`) cover 16 enterprise languages including RTL (`ar-EG`, `he-IL`) using CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `inset-inline-*`, `text-start`, `text-end`).",
    "",
  ].join("\n");
}

export function renderCanonicalLlmsSemanticMd(): string {
  return [
    "# SVAdmin Semantic Coding Blueprint (`llms-semantic.md`)",
    "",
    "## Mandatory Invariants for AI Coding & Generative UI Agents",
    "1. **Svelte 5 Runes Only**: Always write `let { value = $bindable(''), children }: Props = $props();`, `$state()`, `$derived()` / `$derived.by()`, `$effect()`, and `{@render children?.()}` Snippets. Legacy Svelte 4 `export let`, `$:`, `<slot>`, `createEventDispatcher`, and `on:click` directives are prohibited.",
    "2. **Tailwind v4 CSS-First Single Entry & Zero-`<style>`**: Root `src/app.css` imports `@import \"tailwindcss\";` and `@import \"@svadmin/ui/tailwind.css\";` (adding `@svadmin/{ui-enterprise,ai-elements,surface,editor,flow,dock}/tailwind.css` only when those optional packages are mounted). Author components with zero `<style>` blocks using semantic tokens (`bg-background`, `text-foreground`, `bg-popover`, `border-border`, `bg-primary`, `text-muted-foreground`) and static named ESM imports.",
    "3. **Closed TypeBox 1.x Contracts & DataProvider Isolation**: Import `Type` and `Static` from `typebox` (`Value` from `typebox/value`) and model resources, commands, and drafts via `defineResource`, `defineCommand`, and `defineDraftContract`. Never call unmanaged `fetch()` or `axios` inside `.svelte` views; route all reads and writes through `DataProvider` hooks (`useList`, `useOne`, `useForm`, `useCreate`, `useUpdate`, `useDelete`).",
    "4. **Unified Table & High-Density ProForm Ergonomics**: Use `AutoTable` with declarative `virtual`, `editable`, `tree`, `summary`, `columnsState`, and `TableDropdown` row actions (reserve `SvarDataGrid` for 2D spreadsheet matrices), and attach `use:tableOverflowDelegate` at the container level. Prefer declarative `ProForm*` fields (including `ProFormOtp`, `ProFormTags`, `ProFormTransfer`) and `FormItem` `errorDisplay=\"popover\"` in compact filter bars.",
    "5. **Agent-Ready Web, WebMCP & OpenUI Generative Surface (119 Rich / 131 Total Widgets · 181 Zero-Eval Stdlib)**: `AutoTable` and `AutoForm` auto-register W3C WebMCP (`document.modelContext`) tools separating safe draft prefill (`fill`) from confirmation-gated commits (`submit`). For streaming AI dashboards (`@svadmin/surface/openui`), emit compact positional OpenUI Lang declarations (`buildCompactSurfaceOpenUIMessages`), bind `$param` filters via `parseReactiveOpenUISurface`, use the 181 prototype-safe zero-eval `@*` stdlib functions, and compile static blocks via zero-`<style>` `compileSurfaceToSvelte`. For streaming chat (`@svadmin/ai-elements`), use `extractStreamingFenceSkeletons` and structured governance/telemetry/handoff cards (`CopilotPanel`, `ToolCallCard`, `ToolApprovalBatchCard`, `CitationVerificationCard`, `KnowledgeIngestionCard`, `AgentHandoffCard`).",
    "6. **Module Ceiling & Governance Gates**: Keep every `.ts` and `.svelte` module focused and under 800 lines (target < 650 lines). Verify edits with `svadmin_design_lint` (`bunx @svadmin/create design-lint`), `bun run check:vibe-governance`, `bun run check:styles`, `bun run typecheck`, and `bun run test`.",
    ...HORIZON_SEMANTIC_GUIDANCE,
    "",
  ].join("\n");
}

const DEMO_TEMPLATES: Readonly<Record<string, string>> = {
  ...HORIZON_DEMO_TEMPLATES,
  'crud-table': `<script lang="ts">
  import { AutoTable } from '@svadmin/ui';
  const columns = [
    { key: 'code', title: 'Code', pinned: 'left', width: 140 },
    { key: 'name', title: 'Name', ellipsis: true },
    { key: 'status', title: 'Status', valueType: 'badge' },
    { key: 'updatedAt', title: 'Updated', valueType: 'dateTime' },
  ];
</script>

<AutoTable resource="orders" {columns} virtual summary columnsState={{ persistenceKey: 'orders-v1' }} />`,
  'modal-form': `<script lang="ts">
  import { ModalForm, FormItem } from '@svadmin/ui';
  let open = $state(false);
</script>

<ModalForm bind:open title="Create Project" onFinish={async (values) => { console.info(values); return true; }}>
  {#snippet trigger()}
    <button type="button" class="rounded bg-primary px-3 py-1.5 text-sm text-primary-foreground" onclick={() => { open = true; }}>
      New Project
    </button>
  {/snippet}
  <FormItem field="name" label="Project Name" required errorDisplay="popover">
    {#snippet children({ value, setValue, inputId, describedBy })}
      <input id={inputId} aria-describedby={describedBy} class="w-full rounded border border-border bg-background px-3 py-1.5" value={String(value ?? '')} oninput={(e) => setValue(e.currentTarget.value)} />
    {/snippet}
  </FormItem>
</ModalForm>`,
  'scoped-theme': `<script lang="ts">
  import { ConfigProvider } from '@svadmin/ui';
  import { deriveThemeTokens, buildScopedThemeStyle } from '@svadmin/ui/theme-algorithm';
  const darkCompact = deriveThemeTokens({ colorPrimary: '#0ea5e9' }, { algorithms: ['dark', 'compact'] });
</script>

<div style={buildScopedThemeStyle(darkCompact)} class="rounded-lg bg-background p-4 text-foreground">
  <ConfigProvider size="small" locale="zh-CN">
    <p class="text-sm">Scoped dark + compact sub-tree panel</p>
  </ConfigProvider>
</div>`,
  'reactive-surface': `import { parseReactiveOpenUISurface } from '@svadmin/surface/openui';

const dsl = [
  '$status = Param("enum", "active", "Status", ["active", "archived"])',
  'orders = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":20})',
  'bindOrders = BindFilter("orders", "status", "eq", "$status")',
  'kpi = KpiCard("total", "Active Orders", "128", "+12%", "orders", 4)',
  'root = Surface("ops-overview", "Operations Overview", [orders], [kpi], "md")',
].join('\\n');`,
};

export function scanDesignSystemCompliance(
  sources: readonly { readonly path: string; readonly content: string }[],
): DesignLintReport {
  const violations: DesignLintViolation[] = [];
  for (const src of sources) {
    const lines = src.content.split(/\r?\n/u);
    const isSvelte = src.path.endsWith('.svelte');
    const isCss = src.path.endsWith('.css');
    const seenCssPackages = new Set<string>();

    lines.forEach((line, idx) => {
      const lineNo = idx + 1;
      if (isSvelte) {
        if (/\bexport\s+let\s+[A-Za-z_$]/u.test(line) || /^\s*\$:\s+/u.test(line) || /\bon:(?:click|input|change|submit|keydown)=/u.test(line)) {
          violations.push({
            rule: 'SVA001_SVELTE4_LEGACY_SYNTAX',
            severity: 'error',
            file: src.path,
            line: lineNo,
            message: 'Legacy Svelte 4 reactive/prop/event syntax detected in Svelte 5 component.',
            remediation: 'Migrate to `$props()`, `$state()`, `$derived()`, `$effect()`, and standard `onclick` / `oninput` attributes.',
          });
        }
        const iconBtnMatch = line.match(/<button\b((?:[^>"'{]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*)>\s*<[A-Z][A-Za-z0-9]*\b[^<]*\/>\s*<\/button>/u);
        if (iconBtnMatch && !/\baria-(?:label|labelledby)=/u.test(iconBtnMatch[1] ?? '')) {
          violations.push({
            rule: 'SVA003_ICON_BUTTON_MISSING_LABEL',
            severity: 'warning',
            file: src.path,
            line: lineNo,
            message: 'Icon-only `<button>` is missing `aria-label` or `aria-labelledby`.',
            remediation: 'Add a localized `aria-label` describing the button action for screen readers.',
          });
        }
        if (/new\s+ResizeObserver\s*\(/u.test(line) && /Cell|Row/u.test(src.path)) {
          violations.push({
            rule: 'SVA004_PER_CELL_OBSERVER_TRAP',
            severity: 'warning',
            file: src.path,
            line: lineNo,
            message: 'Per-cell or per-row `ResizeObserver` instantiation degrades large table rendering.',
            remediation: 'Hoist measurement to a single table-level `use:tableOverflowDelegate` or shared container observer.',
          });
        }
      }

      if ((isSvelte || src.path.endsWith('.ts')) && /\b(?:bg|text|border|ring)-\[#[0-9a-fA-F]{3,8}\]/u.test(line)) {
        violations.push({
          rule: 'SVA002_HARDCODED_ARBITRARY_COLOR',
          severity: 'warning',
          file: src.path,
          line: lineNo,
          message: 'Arbitrary hex color utility bypasses semantic OKLCH theme tokens and dark-mode adaptation.',
          remediation: 'Replace with semantic utilities (`bg-primary`, `bg-muted`, `text-foreground`, `border-border`) or `--svadmin-*` CSS tokens.',
        });
      }

      const cssEntryMatch = isCss ? line.match(/@import\s+['"]@svadmin\/([^/'"]+)\/([^'"]+\.css)['"]/u) : null;
      if (cssEntryMatch) {
        const pkg = cssEntryMatch[1] ?? '';
        const subfile = cssEntryMatch[2] ?? '';
        const isCanonicalEntry = subfile === 'tailwind.css' || subfile === 'ai.css';
        if (!isCanonicalEntry || seenCssPackages.has(pkg)) {
          violations.push({
            rule: 'SVA005_MULTI_ENTRY_LEGACY_CSS',
            severity: 'error',
            file: src.path,
            line: lineNo,
            message: 'Duplicate per-package or legacy internal `@svadmin/*` CSS import detected.',
            remediation: 'Use at most one canonical CSS-first entry (`tailwind.css`) per `@svadmin/*` package.',
          });
        } else {
          seenCssPackages.add(pkg);
        }
      }
    });
  }

  const errorCount = violations.filter((v) => v.severity === 'error').length;
  const warningCount = violations.length - errorCount;
  return {
    passed: errorCount === 0,
    errorCount,
    warningCount,
    violations,
    summary: errorCount === 0
      ? `Design-system compliance passed (${sources.length} file(s), ${warningCount} warning(s)).`
      : `Design-system compliance failed with ${errorCount} error(s) and ${warningCount} warning(s).`,
  };
}

export function createDesignSystemMCPTools(): MCPTool[] {
  const emptyProps: Record<string, MCPPropertySchema> = {};
  return [
    {
      name: 'svadmin_design_list',
      description: 'List or filter SVAdmin UI, Enterprise, Surface, and AI-Elements components by category or keyword.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Optional keyword matching component name, summary, or props' },
          category: {
            type: 'string',
            description: 'Optional component category filter',
            enum: ['shell-layout', 'data-table', 'form-input', 'pro-crud', 'overlay-feedback', 'data-display', 'generative-surface', 'ai-workspace'],
          },
        },
      },
    },
    {
      name: 'svadmin_design_info',
      description: 'Inspect full Svelte 5 props, bindables, snippets, `data-slot` anatomy, CSS-first import, and pitfalls for a component.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          component: { type: 'string', description: 'Component name, e.g. AutoTable, ModalForm, RichSelect, SurfaceRenderer' },
        },
        required: ['component'],
      },
    },
    {
      name: 'svadmin_design_tokens',
      description: 'Query SVAdmin 3-tier OKLCH token derivation tiers (Seed -> Map -> Alias -> Component) and Tailwind v4 CSS variables.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          tier: { type: 'string', description: 'Optional token tier filter', enum: ['seed', 'map', 'alias', 'component'] },
        },
      },
    },
    {
      name: 'svadmin_design_anatomy',
      description: 'Inspect the 7 modular `styles/anatomy/*.css` layers, `data-slot` selectors, and W3C Open UI top-layer overlay rules.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: { type: 'object', properties: emptyProps },
    },
    {
      name: 'svadmin_design_md',
      description: 'Return the canonical `design.md` visual, typography, density, OKLCH palette, and container-query specification.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: { type: 'object', properties: emptyProps },
    },
    {
      name: 'svadmin_design_semantic',
      description: 'Return the compact `llms-semantic.md` architectural invariants for Svelte 5 Runes, TypeBox, DataProvider, WebMCP, and OpenUI Surface.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: { type: 'object', properties: emptyProps },
    },
    {
      name: 'svadmin_design_demo',
      description: 'Return idiomatic Svelte 5 Runes + single-entry Tailwind v4 starter snippets (`crud-table`, `modal-form`, `scoped-theme`, `reactive-surface`).',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          scenario: { type: 'string', description: 'Scenario template ID', enum: Object.keys(DEMO_TEMPLATES) },
        },
        required: ['scenario'],
      },
    },
    {
      name: 'svadmin_design_lint',
      description: 'Run static design-system & Svelte 5 compliance checks on `.svelte`, `.ts`, or `.css` files before finishing code generation.',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Virtual or relative file path (e.g. src/features/orders/OrdersPage.svelte)' },
          content: { type: 'string', description: 'Source file content to lint' },
        },
        required: ['path', 'content'],
      },
    },
  ];
}

export function getDesignSystemMCPPrompts(): readonly DesignMCPPrompt[] {
  return [
    {
      name: 'svadmin-expert',
      description: 'Load SVAdmin Svelte 5 Runes, Tailwind v4 single-entry CSS, DataProvider, and W3C Open UI guardrails.',
      arguments: [{ name: 'task', description: 'Feature or component problem to solve', required: true }],
    },
    {
      name: 'svadmin-page-generator',
      description: 'Generate a compliant enterprise CRUD or generative Surface workspace page with WebMCP and compact form ergonomics.',
      arguments: [
        { name: 'resource', description: 'Target DataProvider resource name', required: true },
        { name: 'pattern', description: 'Page pattern (crud-table, modal-form, steps-form, reactive-surface)', required: false },
      ],
    },
  ];
}

export function executeDesignSystemMCPTool(
  name: string,
  args: Readonly<Record<string, unknown>> = {},
): { readonly isError?: boolean; readonly content: readonly { readonly type: 'text'; readonly text: string }[] } {
  switch (name) {
    case 'svadmin_design_list': {
      const q = typeof args['query'] === 'string' ? args['query'].trim().toLowerCase() : '';
      const cat = typeof args['category'] === 'string' ? args['category'] : undefined;
      const items = DESIGN_COMPONENT_CATALOG.filter((item) => {
        if (cat && item.category !== cat) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.keyProps.some((p) => p.toLowerCase().includes(q))
        );
      });
      return { content: [{ type: 'text', text: JSON.stringify({ count: items.length, components: items }, null, 2) }] };
    }
    case 'svadmin_design_info': {
      const target = typeof args['component'] === 'string' ? args['component'].trim().toLowerCase() : '';
      const match = DESIGN_COMPONENT_CATALOG.find((c) => c.name.toLowerCase() === target);
      if (!match) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Unknown component "${String(args['component'] ?? '')}". Call svadmin_design_list first.` }],
        };
      }
      return { content: [{ type: 'text', text: JSON.stringify(match, null, 2) }] };
    }
    case 'svadmin_design_tokens': {
      const tier = typeof args['tier'] === 'string' ? args['tier'] : undefined;
      const layers = tier ? DESIGN_TOKEN_LAYERS.filter((l) => l.tier === tier) : DESIGN_TOKEN_LAYERS;
      return { content: [{ type: 'text', text: JSON.stringify({ layers }, null, 2) }] };
    }
    case 'svadmin_design_anatomy':
      return { content: [{ type: 'text', text: JSON.stringify({ modules: ANATOMY_MODULES }, null, 2) }] };
    case 'svadmin_design_md':
      return { content: [{ type: 'text', text: renderCanonicalDesignMd() }] };
    case 'svadmin_design_semantic':
      return { content: [{ type: 'text', text: renderCanonicalLlmsSemanticMd() }] };
    case 'svadmin_design_demo': {
      const scenario = typeof args['scenario'] === 'string' ? args['scenario'] : '';
      const code = DEMO_TEMPLATES[scenario];
      if (!code) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Unknown demo scenario "${scenario}". Available: ${Object.keys(DEMO_TEMPLATES).join(', ')}` }],
        };
      }
      return { content: [{ type: 'text', text: code }] };
    }
    case 'svadmin_design_lint': {
      const path = typeof args['path'] === 'string' ? args['path'] : 'inline.svelte';
      const content = typeof args['content'] === 'string' ? args['content'] : '';
      const report = scanDesignSystemCompliance([{ path, content }]);
      return { content: [{ type: 'text', text: JSON.stringify(report, null, 2) }] };
    }
    default:
      return { isError: true, content: [{ type: 'text', text: `Unknown design-system MCP tool: ${name}` }] };
  }
}
