# SVAdmin Engineering Invariants, Pitfalls & Verification Gates

## 1. Styling & OKLCH Semantic Tokens
- Import Tailwind v4 styles once at the application root: `@import "tailwindcss";` followed by `@import "@svadmin/ui/tailwind.css";`.
- Never hardcode hex palette utilities when semantic CSS variables (`var(--background)`, `var(--card)`, `var(--foreground)`, `var(--primary)`, `var(--border)`) exist.
- Customize internal DOM sub-elements via `classNames` and `styles` semantic slot resolvers (`resolveSemanticAnatomy`) rather than brittle `:global()` descendant selectors.
- Inject `buildZeroFoucThemeScript()` in SSR `<head>` to eliminate light/dark hydration flash.

## 2. Svelte 5 Runes & Pure-Node SSR Rules
- Author components strictly with Svelte 5 Runes (`$props()`, `$state()`, `$derived`, `$derived.by`, `Snippet`) — never legacy `export let` or `<slot>`.
- Guard all browser globals (`typeof window !== "undefined"`, `typeof document !== "undefined"`, `typeof ResizeObserver !== "undefined"`, `typeof ShadowRoot !== "undefined"`) so pure-Node zero-DOM `render()` passes cleanly.
- Keep every non-test `.ts` and `.svelte` module at or under **800 lines**.

## 3. Enterprise Data Table, Select & ProForm Patterns
- **True `.xlsx` Export**: Use `serializeTableExportXlsx` / `buildStyledMultiSheetXlsxBytes` (or `<AutoTable exportFormat="xlsx" />`) for multi-sheet workbooks with frozen headers, merged cells, number formats, and live summary formulas.
- **Hierarchical Row Merging**: Pass `autoRowSpan={["region", "department"]}` on `<AutoTable>` so consecutive equal values merge vertically without bleeding across parent group boundaries.
- **Batch Paste Tokenization**: `<RichSelect mode="multiple">` and `<ComboboxField multiple>` automatically split multi-line/comma/tab clipboard text against existing options in O(1); customize delimiters via `tokenSeparators`.
- **Timezone Determinism**: Pass explicit IANA `timeZone` (e.g. `"Asia/Singapore"`, `"America/New_York"`) to `<DatePicker>` / `<DateRangePanel>` and use `zonedDateTimeToUtcIso` / `utcIsoToZonedDateTime` + `createBusinessDateRangePresets({ fiscalYearStartMonth })`.
- **Scoped vs Global Form Dependencies**: Inside `<ProFormList>`, `<ProFormDependency name="qty">` observes the current row by default; pass `ignoreFormListField` to observe top-level root form fields.

## 4. Streaming OpenUI & Multi-Session Copilot
- Install the live generative UI bridge via `installLiveOpenUISurfaceBridge({ policy, dataProvider })` or mount `<LiveOpenUISurfaceBridge>` directly.
- OpenUI Lang supports pure client `@` computed calls (`@Count`, `@Sum`, `@Avg`, `@Min`, `@Max`, `@Round`, `@Filter`, `@Sort`, `@Pluck`), dot-path column plucking (`orders.items.amount`), policy-governed `Query(...)` / `Mutation(...)`, sequential `Action([...])`, and 1-click `.svelte` eject (`compileOpenUIProgramToSvelte`).
- Debug streaming chunks, autofix diffs, `$params` state, and mocked mutations visually with `<OpenUIDevtools>` from `@svadmin/surface/svelte`.
- Project OpenUI surfaces to A2UI `v0.9` or Matrix `com.xigu.app.card` v1 cards via `projectOpenUIToA2UIMessages` and `projectOpenUIToMatrixAppCard`.
