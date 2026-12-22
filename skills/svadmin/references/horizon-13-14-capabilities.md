# Horizon-13 & Horizon-14 Capability Reference

Load this reference when using the newest `@svadmin/ui`, `@svadmin/surface`, `@svadmin/ai-elements`, or `@svadmin/charts` APIs.

## 1. UI & Pro B2B (`@svadmin/ui`)

| Capability | Component / Helper | Key Props & Idioms |
| --- | --- | --- |
| Cursor / nested popup anchoring | `Trigger` | `alignPoint` anchors at pointer coordinates; nested popup guard keeps child overlays from dismissing parents; keep `margin: 0` on anchored `[popover]`. |
| Image crop pipeline | `ImageCropModal`, `FileUpload` | Pass `crop` + `cropAspectRatio` on `FileUpload`; return the cropped `File` from `beforeUpload`; revoke preview object URLs. |
| Editable / reorderable tags | `TagsInput` | `editableTags`, `draggableTags`, `maxTags`, `delimiters`, `allowDuplicate`. |
| Deferred label hydration | `RichSelect`, `TreeSelect` | `fallbackLabels` for synchronous first paint; `resolveMissingLabels` for async label lookup of off-page selected ids. |
| Dense numeric input | `NumberInput` | `mode="embed"` inline steppers for toolbars; `mode="button"` side +/- buttons; use `precision` + safe parser. |
| Schema / table-action forms | `ModalForm`, `DrawerForm` | `fields` declarative schema + `tableActionRef` for row action scoping; prefer `DrawerForm` for context-preserving edits. |
| Array editing inside AutoForm | `FormEditableTableField` | Declare AutoForm field `{ type: "editable-table", columns, minRows, maxRows }`. |
| Saved table views | `TableSavedViewsBar` | `views`, `activeViewId`, `onSaveView`, `persistenceKey`; version snapshots. |
| Dual summary footer | `TableDualSummaryFooter` | `serverSummaryRow` is authoritative for server-paginated summaries alongside page subtotals. |
| Inline details editing | `DescriptionList` | `editable`, `onSave`, `editingKey` bindable; commit through DataProvider mutations. |
| Matrix paste grid | `EditableTable` | `matrixPaste`, range selection, TSV clipboard paste, batched row commits + `validateCell`. |
| Tamper-proof overlay | `Watermark` | `tamperProof` re-asserts styles via MutationObserver; `pointer-events: none`. |
| Async guarded tour | `Tour` | Await `beforeStepChange` to load/prefetch before measuring target; `persistenceKey` for resume. |
| External theme migration | `convertExternalDsmThemeToConfig` | Convert external token maps at build/setup time into `ThemeConfig` seeds. |
| Semantic slot contract | `classNames` / `styles` | Unified 77/77 semantic slot contract with `data-svadmin-component` and `data-slot`; never use brittle deep `:global()` selectors. |

## 2. Generative UI / OpenUI 1.0 & 1.1 (`@svadmin/surface`)

- **Arbitrary root programs**: `root = Widget(...)` is valid for any whitelisted catalog widget, not only `Surface(...)`.
- **Dynamic subtrees**: use `@Each(rows, "item", Widget(...))` to expand repeated widgets with lexical item scope instead of unrolling statements.
- **Safe expressions**: recursive zero-eval boolean/arithmetic AST + 9 declarative form validation rules + `context` hydration; never pass model text to `eval` / `new Function`.
- **Web Component embedding**: `<svadmin-openui-surface>` registered once via `registerOpenUISurfaceCustomElement()` with attributes/events for host frameworks.
- **Stateful channel callbacks**: `in_place` interaction callbacks for Lark, DingTalk, WeCom, Slack, and Teams adapters; persist callback state by `stateKey` for idempotent retries.
- **Email HTML compiler**: compile validated programs to table/inline-CSS email HTML with scripts stripped and URLs bounded.
- **A2UI protocol bridge**: bridge OpenUI specs/events to A2UI v1.0 messages with action allowlisting.
- **Quality telemetry**: instrument parse failures, repair loops, fallbacks, and action outcomes via `createOpenUIQualityTelemetry`.

## 3. AI Workbench (`@svadmin/ai-elements`) & Progressive Charts (`@svadmin/charts`)

- **Branching editable bubbles**: `Bubble` supports `editable` user messages and `< 1/N >` branch traversal; pair with `BubbleSystem`, `BubbleDivider`, and `createConversationBranchTree` (append-only variants).
- **Streaming markdown stability**: call `stabilizeStreamingMathAndTables(content, { streaming })` before rendering partial math/tables.
- **Bidirectional citations**: `Sources` exposes `activeKey` so inline citations and the source drawer highlight in sync from one source of truth.
- **Artifact workspace**: `ArtifactWorkspace` provides versions, preview tabs, download, and pointer-based rollback (`activeArtifactId` / `activeVersion` bindable).
- **Vendor stream normalization**: `adaptVendorChatStream` normalizes 5 vendor SSE chat protocols into one delta/tool/done stream; pass an `AbortSignal`.
- **Inference telemetry**: `InferenceMetricsBar` renders latency, tokens/sec, cache, model id, and locale-formatted cost.
- **Progressive data palette**: `resolveProgressiveDataPalette(seriesCount, options)` from `@svadmin/charts` returns `--color-data-1..20` tokens. `<= 10` series use odd high-contrast steps (`1,3,...,19`); `11..20` expand across the full ramp; `> 20` cycle cleanly. Supports live CSS overrides, dark-mode auto-detection (`class="dark"`, `data-theme="dark"`, `data-color-scheme="dark"`), `buildDataPaletteCssVariables`, and SSR-safe `observeDataPaletteThemeChanges`.
