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
- **True `.xlsx` Export & Sticky Scroll**: Use `serializeTableExportXlsx` / `<AutoTable exportFormat="xlsx" />` and viewport-bottom sticky horizontal scrollbars for wide operational tables.
- **Hierarchical Row Merging**: Pass `autoRowSpan={["region", "department"]}` on `<AutoTable>` so consecutive equal values merge vertically without bleeding across parent group boundaries.
- **Batch Paste, Drag-Sort & Blur-Commit**: `<RichSelect mode="multiple" dragToSort saveOnBlur>` splits clipboard text in O(1), reorders selected tags via drag-and-drop, and commits pending search input on blur.
- **Timezone & Fixed-Time Range Determinism**: Pass explicit IANA `timeZone` + `fixedTime` + `clearRangeOnReselect` to `<DateRangeInput showTime />` so inverted date clicks preserve pinned start/end `HH:mm:ss` boundaries.
- **Form Warning-Only & Preflight Checks**: Combine `warningOnly: true` rules, `validateOnly: true` preflight calls, and `scrollToFirstError={{ focus: true, offsetTop: 64 }}`.

## 4. Streaming OpenUI v1, Security Guardrails & Multi-Session Copilot
- OpenUI Lang v1 supports `$var = literal` state shorthand, `OnSelect` cross-widget filtering, `@Each(rows, "item", expr)`, `@First`/`@Last`, continuation-safe multi-line ternaries, and custom `@Func` formatters (`defineOpenUIFunction`).
- Enforce runtime security and accuracy via `enforceRuntimeActionSlotAllowlist`, `sanitizeOpenUIUrl` / `sanitizeOpenUIMarkdownUrls`, `auditOpenUIDataIntegrity`, and `runBoundedOpenUIAutofix`.
- Sync agent state deltas atomically via `applyAgUiStateDelta` (RFC 6902) or `A2UIBridge` (A2UI `v1.0`), and split MCP Apps payloads via `splitMcpAppsToolPayload`.
- Horizon-13/14 additions: `root = Widget(...)` programs, `@Each(rows, "item", Widget(...))`, zero-eval expression AST with 9 validation rules + `context` hydration, `<svadmin-openui-surface>` (`registerOpenUISurfaceCustomElement`), stateful `in_place` callbacks (Lark/DingTalk/WeCom/Slack/Teams), Email HTML compiler, and `createOpenUIQualityTelemetry`.
- AI workbench additions: editable branching `Bubble` (`< 1/N >`) + `createConversationBranchTree`, `stabilizeStreamingMathAndTables`, bidirectional `Sources activeKey`, `ArtifactWorkspace`, `adaptVendorChatStream` (5 vendor SSE protocols), `InferenceMetricsBar`.
- Charts: use `resolveProgressiveDataPalette` (`--color-data-1..20`) instead of fixed 8-color arrays; `<= 10` series use odd high-contrast steps.
