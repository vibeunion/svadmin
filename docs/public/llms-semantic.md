# SVAdmin Semantic Coding Blueprint (`llms-semantic.md`)

## Mandatory Rules for AI Coding & Generative UI Agents

1. **Svelte 5 Runes Only**:
   - Declare props via `let { value = $bindable(''), children }: Props = $props();`.
   - Manage reactive state via `$state()`, derived values via `$derived()` / `$derived.by()`, side effects via `$effect()`, and composition via `Snippet` + `{@render children?.()}`.
   - Never emit legacy Svelte 4 `export let`, `$:`, `<slot>`, `createEventDispatcher`, or `on:click` / `on:input` directives.
2. **Tailwind v4 CSS-First Single Entry**:
   - Application root CSS imports exactly one entry: `@import "@svadmin/ui/tailwind.css";` (or `@import "@svadmin/ui-enterprise/tailwind.css";`).
   - Consume semantic tokens (`bg-background`, `text-foreground`, `bg-popover`, `border-border`, `bg-primary`, `text-muted-foreground`) rather than hardcoded hex arbitrary classes (`bg-[#...]`).
   - Use static named imports (`import { AdminApp, AutoTable, AutoForm } from '@svadmin/ui';`) to preserve ESM tree-shaking.
3. **Closed TypeBox Contracts & DataProvider Isolation**:
   - Model resources, commands, and drafts with closed TypeBox schemas (`defineResource`, `defineCommand`, `defineDraftContract`).
   - Business views never invoke raw `fetch()` or `axios` directly; route all reads and writes through `DataProvider` hooks (`useList`, `useOne`, `useForm`, `useCreate`, `useUpdate`, `useDelete`).
4. **Unified Table & High-Density Form Ergonomics**:
   - Use `AutoTable` as the single primary CRUD table entrypoint, enabling `virtual`, `editable`, `tree`, `summary`, and `columnsState` flags declaratively; reserve `SvarDataGrid` for 2D spreadsheet-dense matrices.
   - Use `use:tableOverflowDelegate` at the table container level rather than per-cell `ResizeObserver` instances.
   - Use `FormItem` `errorDisplay="popover"` inside compact filter bars and inline editable rows to avoid vertical layout shift, and `fieldTransforms` (`convertValue` / `transform`) for inbound/outbound field serialization.
5. **Agent-Ready Web, WebMCP & Compact OpenUI Surface**:
   - `AutoTable` and `AutoForm` expose live W3C WebMCP (`document.modelContext`) tools separating safe draft prefill (`fill`) from confirmation-gated writes (`submit`).
   - For streaming generative dashboards (`@svadmin/surface/openui`), prefer compact positional OpenUI Lang declarations (`buildCompactSurfaceOpenUIMessages`) and bind `$param` client filters safely through `parseReactiveOpenUISurface` -> `reactive-params.ts` with fail-closed runtime action-slot validation.
   - For streaming chat (`@svadmin/ai-elements`), feed unclosed custom code fences (`mermaid`, `surface`, `chart`, `table`) through `extractStreamingFenceSkeletons` to render zero-jitter semantic skeletons until fence closure.
6. **File Size & Governance Gates**:
   - Keep every `.ts` and `.svelte` module under 800 lines (target < 650 lines by extracting pure TypeScript helpers).
   - Verify edits with `svadmin_design_lint` (or `bunx @svadmin/create design-lint`), `bun run typecheck`, and `bun run test`.
