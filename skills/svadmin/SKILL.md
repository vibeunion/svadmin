---
name: svadmin
description: Enterprise Svelte 5 Runes + Tailwind v4 CSS-first admin, data-grid, form, W3C Open UI, WebMCP, and OpenUI Lang generative Surface engineering skill for SVAdmin (@svadmin/core, @svadmin/ui, @svadmin/ui-enterprise, @svadmin/surface, @svadmin/ai-elements, @svadmin/mcp).
---

# SVAdmin Official AI Engineering Skill

Use this skill whenever building, refactoring, theming, or auditing applications powered by `@svadmin/*`.

## 1. Core Architectural Invariants

1. **Svelte 5 Runes Exclusively**:
   - Props: `let { open = $bindable(false), children }: Props = $props();`
   - State & Derivations: `$state(...)`, `$derived(...)`, `$derived.by(() => ...)`, `$effect(() => ...)`
   - Composition & Events: `Snippet<[Payload]>` + `{@render children?.(payload)}` and standard DOM/callback props (`onclick`, `oninput`, `onchange`).
   - Prohibited: `export let`, `$:`, `<slot>`, `createEventDispatcher`, `on:click`.
2. **Tailwind v4 CSS-First Single Entry**:
   - Import `@import "@svadmin/ui/tailwind.css";` (or `@import "@svadmin/ui-enterprise/tailwind.css";` when enterprise BI/workflow/collaboration suites are used) once in the root stylesheet.
   - Never hardcode arbitrary hex classes (`bg-[#123456]`); use semantic tokens (`bg-background`, `text-foreground`, `bg-card`, `border-border`, `bg-primary`, `text-destructive`) or `--svadmin-*` CSS variables.
   - Use static named imports (`import { AdminApp, AutoTable, AutoForm } from '@svadmin/ui'`) so heavy optional editors and charts tree-shake cleanly.
3. **DataProvider & TypeBox Isolation**:
   - Define resources and commands with closed TypeBox schemas (`defineResource`, `defineCommand`, `defineDraftContract`).
   - Never call raw `fetch()` or `axios` directly inside `.svelte` views; route all CRUD and custom queries through `DataProvider` hooks (`useList`, `useOne`, `useForm`, `useCreate`, `useUpdate`, `useDelete`).
   - If a low-level escape hatch is unavoidable, document it explicitly with `// @vibe-escape: <reason>`.

## 2. Component Selection & High-Density Ergonomics

| Need | Canonical Component / API | Key Pitfalls & Best Practices |
| :--- | :--- | :--- |
| Standard & heavy B2B CRUD table | `AutoTable` (`@svadmin/ui`) | Toggle `virtual`, `editable`, `tree`, `summary`, and `columnsState` props on `AutoTable` rather than swapping components. Attach `use:tableOverflowDelegate` at the table container level instead of per-cell `ResizeObserver`. |
| 2D financial / engineering matrix | `SvarDataGrid` (`@svadmin/ui`) | Supports 2D column + row virtualization and TSV range copy/paste. |
| Schema / resource CRUD form | `AutoForm`, `ModalForm`, `DrawerForm`, `StepsForm` | Use `fieldTransforms` (`convertValue` inbound, `transform` outbound tuple unpacking) and `omitNil`. |
| Dense filter bars & inline cells | `FormItem` (`errorDisplay="popover"`), `QueryFilter`, `LightFilter` | Set `errorDisplay="popover"` so validation errors render in a top-layer popover without shifting row height. |
| Large hierarchical / option pickers | `RichSelect`, `Cascader`, `TreeSelect`, `NativeCustomizableSelect` | Enable `virtual` when option lists exceed 200 items; `NativeCustomizableSelect` uses W3C `appearance: base-select` + synced `<selectedcontent>`. |
| Sub-tree dark/compact theming & DTCG | `ConfigProvider` + `deriveThemeTokens` (`@svadmin/ui/theme-algorithm`) | Supports composable `['dark', 'compact']` OKLCH derivation, per-component `algorithm: true`, and Figma/Tokens Studio W3C DTCG `.tokens.json` import/export. |
| Global localization & RTL | `@svadmin/ui/locales` (16 built-in locale packs) | Pass `locale="ja-JP"` or `locale="ar-EG"` (`direction="rtl"`) to `ConfigProvider`; always author CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`). |
| Roving keyboard navigation & overlays | `use:focusgroup` (`@svadmin/ui/focusgroup`), `Trigger` | Native Top-Layer `<dialog>` + `[popover]` + CSS Anchor Positioning (`margin: 0` reset, `transition-behavior: allow-discrete` after `transition`). |
| Streaming Generative UI dashboards | `SurfaceRenderer`, `parseReactiveOpenUISurface` (`@svadmin/surface/openui`) | Use compact positional OpenUI Lang signatures (`buildCompactSurfaceOpenUIMessages`) and `$param` bindings bridged to `reactive-params.ts` with fail-closed action-slot validation. |
| Streaming AI chat & copilot | `CopilotPanel`, `extractStreamingFenceSkeletons`, `ChatProvider` (`@svadmin/ai-elements`) | Map incomplete streaming `mermaid`/`surface`/`chart`/`table` fences to semantic skeletons to eliminate streaming layout shift; gate mutations behind `ChatActionApprovalCard`. |

## 3. Built-In Design MCP & Verification Workflow

- **Inspect components, tokens & anatomy via MCP**: Start `bunx @svadmin/create vibe mcp` (exposes `svadmin_design_list`, `svadmin_design_info`, `svadmin_design_tokens`, `svadmin_design_anatomy`, `svadmin_design_md`, `svadmin_design_semantic`, `svadmin_design_demo`, `svadmin_design_lint` alongside blueprint tools).
- **Static Compliance Gate**: Run `bunx @svadmin/create design-lint <dir>` (or call `svadmin_design_lint`) to catch Svelte 4 syntax regressions, arbitrary hex colors, missing icon-button ARIA labels, per-cell observer traps, and legacy CSS imports before committing.
- **Module Ceiling**: Keep every `.ts` and `.svelte` source file under 800 lines (target < 650 lines).
